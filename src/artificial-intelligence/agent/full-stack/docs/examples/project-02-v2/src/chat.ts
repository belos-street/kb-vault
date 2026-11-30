import { Command } from '@langchain/langgraph'
import { ChatOpenAI } from '@langchain/openai'
import { createInterface } from 'node:readline/promises'
import { createCustomerGraph } from './graph.ts'

const graph = createCustomerGraph({
  model: new ChatOpenAI({ model: process.env.PRIMARY_MODEL ?? 'gpt-4o-mini' })
})

const threadId = process.argv[2] ?? 'ticket-1001'
const context = {
  userId: 'u_1024',
  role: 'admin' as const,
  tenantId: 't_acme'
}
const config = { configurable: { thread_id: threadId }, context }

const rl = createInterface({ input: process.stdin, output: process.stdout })

async function chat() {
  const text = await rl.question('you> ')
  if (text === 'exit') {
    rl.close()
    return
  }

  const result = await graph.invoke(
    { messages: [{ role: 'user', content: text }] },
    config
  )
  const interrupts = (result as Record<string, unknown>)['__interrupt__']

  if (Array.isArray(interrupts) && interrupts.length > 0) {
    const answer = await rl.question('approve refund? (y/n) ')
    const resumed = await graph.invoke(
      new Command({
        resume: { type: answer === 'y' ? 'approve' : 'reject' }
      }),
      config
    )
    console.log('bot>', resumed.messages.at(-1)?.content)
  } else {
    console.log('bot>', result.messages.at(-1)?.content)
  }

  await chat()
}

await chat()
