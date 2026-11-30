import { Command } from '@langchain/langgraph'
import { ChatOpenAI } from '@langchain/openai'
import { Hono } from 'hono'
import { z } from 'zod'
import { createCustomerGraph } from './graph.ts'
import { apiKeyAuth, type AppVariables } from './auth.ts'

const ChatInput = z.object({
  threadId: z.string().min(1),
  message: z.string().min(1).optional(),
  decision: z.enum(['approve', 'reject']).optional()
})

const graph = createCustomerGraph({
  model: new ChatOpenAI({ model: process.env.PRIMARY_MODEL ?? 'gpt-4o-mini' })
})

const app = new Hono<{ Variables: AppVariables }>()
app.use('/api/*', apiKeyAuth())

app.post('/api/chat', async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = ChatInput.safeParse(body)
  if (!parsed.success || (!parsed.data.message && !parsed.data.decision)) {
    return c.json({ code: 'invalid_input' }, 400)
  }

  const config = {
    configurable: { thread_id: parsed.data.threadId },
    context: {
      userId: c.get('userId'),
      role: c.get('role'),
      tenantId: c.get('tenantId')
    }
  }

  try {
    const result = parsed.data.decision
      ? await graph.invoke(
          new Command({ resume: { type: parsed.data.decision } }),
          config
        )
      : await graph.invoke(
          {
            messages: [{ role: 'user', content: parsed.data.message ?? '' }]
          },
          config
        )

    const interrupts = (result as Record<string, unknown>)['__interrupt__']
    if (Array.isArray(interrupts) && interrupts.length > 0) {
      return c.json({ status: 'pending_approval', interrupts }, 202)
    }

    return c.json({
      status: 'done',
      reply: result.messages.at(-1)?.content,
      events: result.events,
      steps: result.steps
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    const code = detail.includes('permission_denied')
      ? 'permission_denied'
      : 'internal_error'
    return c.json({ code }, code === 'permission_denied' ? 403 : 500)
  }
})

if (import.meta.main) {
  const port = Number(process.env.PORT ?? '8787')
  Bun.serve({ port, fetch: app.fetch })
  console.log('listening on http://127.0.0.1:' + port)
}
