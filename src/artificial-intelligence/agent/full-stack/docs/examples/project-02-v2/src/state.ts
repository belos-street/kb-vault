import { MessagesValue, ReducedValue, StateSchema } from '@langchain/langgraph'
import { z } from 'zod'

export const CustomerContext = z.object({
  userId: z.string(),
  role: z.enum(['agent', 'admin']),
  tenantId: z.string()
})

export const CustomerState = new StateSchema({
  // 对话历史：MessagesValue 自带 append reducer，节点返回单条或数组都会追加
  messages: MessagesValue,
  // 意图：last-value，节点返回新值就覆盖
  intent: z.enum(['faq', 'order', 'refund', 'other']).optional(),
  // 审批结果：last-value
  approved: z.boolean().default(false),
  // 已执行的 agent 轮次：last-value，节点自己 +1
  steps: z.number().int().default(0),
  // 节点轨迹：ReducedValue，节点每次返回一个字符串，reducer 负责追加
  events: new ReducedValue(
    z.array(z.string()).default(() => []),
    {
      inputSchema: z.string(),
      reducer: (current, next) => [...current, next]
    }
  )
})

export type CustomerStateValue = typeof CustomerState.State
