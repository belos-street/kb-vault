import { ReducedValue, StateSchema } from '@langchain/langgraph'
import { z } from 'zod'

/** 子任务契约：主管拆出来的每个任务都必须能独立执行 */
export const TaskSchema = z.object({
  id: z.string(),
  metric: z.enum(['gmv', 'orders', 'refund_rate']),
  question: z.string()
})

export type Task = z.infer<typeof TaskSchema>

/** 子 Agent 的产出：带 index，汇总节点才能还原任务顺序 */
export const FindingSchema = z.object({
  taskId: z.string(),
  index: z.number().int(),
  ok: z.boolean(),
  metric: z.string(),
  summary: z.string(),
  values: z.record(z.string(), z.number())
})

export type Finding = z.infer<typeof FindingSchema>

export const AssistantState = new StateSchema({
  question: z.string().default(''),
  // 主管的拆解结果：last-value，被覆盖
  tasks: z.array(TaskSchema).default(() => []),
  // 收口顺序：last-value，由汇总节点写入
  ordered: z.array(FindingSchema).default(() => []),
  chart: z.string().default(''),
  answer: z.string().default(''),
  // 父图轨迹：ReducedValue，节点每次返回一个字符串
  events: new ReducedValue(
    z.array(z.string()).default(() => []),
    {
      inputSchema: z.string(),
      reducer: (current, next) => [...current, next]
    }
  )
})

export type AssistantStateValue = typeof AssistantState.State

/**
 * 子图的 State。与父图同名 key 会按名字对接，所以父图只需要声明 tasks / ordered。
 * findings 是并行 worker 的汇总通道，必须有 reducer。
 */
export const TeamState = new StateSchema({
  tasks: z.array(TaskSchema).default(() => []),
  findings: new ReducedValue(
    z.array(FindingSchema).default(() => []),
    {
      inputSchema: FindingSchema,
      reducer: (current, next) => [...current, next]
    }
  ),
  ordered: z.array(FindingSchema).default(() => [])
})

/** 子图只接收 tasks，父图的 question / events 不会漏进来 */
export const TeamInput = new StateSchema({
  tasks: z.array(TaskSchema)
})

/** 子图只把 ordered 交回父图，内部 findings 不外泄 */
export const TeamOutput = new StateSchema({
  ordered: z.array(FindingSchema)
})
