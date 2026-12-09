import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import {
  Command,
  END,
  START,
  Send,
  StateGraph,
  type BaseCheckpointSaver,
  type NodeError
} from '@langchain/langgraph'
import { z } from 'zod'
import type { ModelLike } from './models.ts'
import {
  AssistantState,
  TaskSchema,
  TeamInput,
  TeamOutput,
  TeamState,
  type AssistantStateValue,
  type Finding,
  type Task
} from './state.ts'
import { buildChart, runMetric } from './tools.ts'

const PLAN_PROMPT = [
  '你是数据分析团队的主管。',
  '把用户问题拆成 1-3 个可独立执行的指标查询任务，只输出 JSON。',
  '可用指标：gmv / orders / refund_rate。',
  '格式：{"tasks":[{"id":"t1","metric":"gmv","question":"查什么"}]}。',
  '不需要查数据时输出 {"tasks":[]}。'
].join(' ')

const PlanSchema = z.object({
  tasks: z.array(TaskSchema).max(3)
})

/** 失败注入：只用于演示，生产里由真实数据源与网络决定 */
export interface FailurePlan {
  /** taskId → 前 N 次调用抛瞬时错误 */
  transient?: Record<string, number>
  /** 每次都失败的 taskId */
  permanent?: string[]
  /** taskId → 模拟耗时（毫秒），用来打乱完成顺序 */
  delays?: Record<string, number>
}

export interface AnalystStats {
  attempts: Record<string, number>
  privateInputs: string[]
  degraded: { taskId: string; node: string }[]
}

export function createStats(): AnalystStats {
  return { attempts: {}, privateInputs: [], degraded: [] }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** 模型输出可能带解释文字或代码围栏，只取第一个 JSON 对象 */
function parsePlan(content: unknown): Task[] {
  const text = typeof content === 'string' ? content : JSON.stringify(content)
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) {
    throw new Error(`主管没有返回 JSON 计划：${text}`)
  }
  return PlanSchema.parse(JSON.parse(text.slice(start, end + 1))).tasks
}

function createSupervisor(model: ModelLike) {
  return async (state: AssistantStateValue) => {
    const response = await model.invoke([
      new SystemMessage(PLAN_PROMPT),
      new HumanMessage(state.question)
    ])
    const tasks = parsePlan(response.content)

    // 拓扑由运行时数据量决定：0 个任务直接收口，1 个走专家，多个走并行子图
    const goto =
      tasks.length === 0
        ? 'synthesize'
        : tasks.length === 1
          ? 'sqlAgent'
          : 'analysisTeam'

    return new Command({
      update: { tasks, events: 'supervisor' },
      goto
    })
  }
}

/** 单任务专家：不开子图，直接查一次 */
const sqlAgent = async (state: AssistantStateValue) => {
  const task = state.tasks[0]
  if (!task) return { events: 'sqlAgent' as const }
  return {
    ordered: [runMetric(task, 0)],
    events: 'sqlAgent' as const
  }
}

interface AnalystInput {
  task: Task
  index: number
}

function createAnalystNode(failures: FailurePlan, stats: AnalystStats) {
  return async (input: AnalystInput) => {
    // Send 的 args 就是私有 state：这里只有 task 与 index
    stats.privateInputs.push(Object.keys(input).sort().join(','))
    const attempt = (stats.attempts[input.task.id] ?? 0) + 1
    stats.attempts[input.task.id] = attempt

    const delay = failures.delays?.[input.task.id] ?? 0
    if (delay > 0) await sleep(delay)

    if (failures.permanent?.includes(input.task.id)) {
      throw new Error(`数据源不可用：${input.task.metric}`)
    }
    if (attempt <= (failures.transient?.[input.task.id] ?? 0)) {
      throw new Error(`数据源抖动：${input.task.metric}`)
    }

    return { findings: runMetric(input.task, input.index) }
  }
}

/**
 * 重试耗尽后的降级：errorHandler 拿到的是失败任务的输入（Send 的私有 state）
 * 与 NodeError（含失败节点名），返回值仍要经过 findings 的 reducer 汇总。
 */
function createDegradeHandler(stats: AnalystStats) {
  return (input: unknown, error: NodeError) => {
    const { task, index } = input as AnalystInput
    stats.degraded.push({ taskId: task.id, node: error.node })
    const finding: Finding = {
      taskId: task.id,
      index,
      ok: false,
      metric: task.metric,
      summary: `查询失败，已降级：${error.error.message}`,
      values: {}
    }
    return { findings: finding }
  }
}

function createAnalysisTeam(options: {
  failures: FailurePlan
  stats: AnalystStats
}) {
  return (
    new StateGraph({
      state: TeamState,
      input: TeamInput,
      output: TeamOutput
    })
      .addNode('plan', async () => ({}))
      .addNode('analyst', createAnalystNode(options.failures, options.stats), {
        // 瞬时错误重试 3 次；退避固定 1ms、关掉抖动，demo 才能稳定断言
        retryPolicy: {
          maxAttempts: 3,
          initialInterval: 1,
          backoffFactor: 1,
          jitter: false,
          logWarning: false
        },
        errorHandler: createDegradeHandler(options.stats)
      })
      .addNode('reduce', async (state) => {
        // 完成顺序不等于任务顺序：按 index 排序，结果才可复现
        const ordered = [...state.findings].sort((a, b) => a.index - b.index)
        return { ordered }
      })
      .addEdge(START, 'plan')
      // Send 只负责分发；任务数由 tasks 长度决定，路由函数里不做重活
      .addConditionalEdges(
        'plan',
        (state) =>
          state.tasks.map(
            (task, index) => new Send('analyst', { task, index })
          ),
        ['analyst']
      )
      .addEdge('analyst', 'reduce')
      .addEdge('reduce', END)
      .compile()
  )
}

const buildChartNode = async (state: AssistantStateValue) => ({
  chart: buildChart(state.ordered),
  events: 'visualize' as const
})

function createSynthesizeNode(model: ModelLike) {
  return async (state: AssistantStateValue) => {
    const lines = state.ordered.map((item, index) => {
      const text = item.ok ? item.summary : `（降级）${item.summary}`
      return `${index + 1}. ${text}`
    })
    const response = await model.invoke([
      new SystemMessage('你是数据分析助手，只根据给定数据回答，不要编造。'),
      new HumanMessage(
        `问题：${state.question}\n数据：\n${lines.join('\n')}\n图表：${state.chart}`
      )
    ])
    return {
      answer: String(response.content),
      events: 'synthesize' as const
    }
  }
}

export function createAssistantGraph(options: {
  model: ModelLike
  checkpointer?: BaseCheckpointSaver
  failures?: FailurePlan
  stats?: AnalystStats
}) {
  const failures = options.failures ?? {}
  const stats = options.stats ?? createStats()
  const team = createAnalysisTeam({ failures, stats })

  return new StateGraph({ state: AssistantState })
    .addNode('supervisor', createSupervisor(options.model), {
      // Command 的候选目标必须声明，compile 期才能做可达性校验
      ends: ['sqlAgent', 'analysisTeam', 'synthesize']
    })
    .addNode('sqlAgent', sqlAgent)
    .addNode('analysisTeam', team)
    .addNode('visualize', buildChartNode)
    .addNode('synthesize', createSynthesizeNode(options.model))
    .addEdge(START, 'supervisor')
    .addEdge('sqlAgent', 'visualize')
    .addEdge('analysisTeam', 'visualize')
    .addEdge('visualize', 'synthesize')
    .addEdge('synthesize', END)
    .compile({ checkpointer: options.checkpointer })
}
