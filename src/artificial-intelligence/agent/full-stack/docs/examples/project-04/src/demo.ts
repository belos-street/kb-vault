import {
  END,
  InvalidUpdateError,
  NodeTimeoutError,
  START,
  Send,
  StateGraph,
  StateSchema
} from '@langchain/langgraph'
import { z } from 'zod'
import { createAssistantGraph, createStats } from './graph.ts'
import { AlwaysFailModel, ScriptedChatModel } from './models.ts'
import { createSlowGraph } from './resilience.ts'

interface Check {
  name: string
  pass: boolean
  detail: string
}

const checks: Check[] = []

function check(name: string, pass: boolean, detail: string) {
  checks.push({ name, pass, detail })
}

function plan(tasks: { id: string; metric: string; question: string }[]) {
  return JSON.stringify({ tasks })
}

const threeTasks = [
  { id: 't1', metric: 'gmv', question: '本月 GMV' },
  { id: 't2', metric: 'orders', question: '本月订单数' },
  { id: 't3', metric: 'refund_rate', question: '本月退款率' }
]

function taskIds(ordered: { taskId: string }[]) {
  return ordered.map((item) => item.taskId).join(',')
}

// 1) 单任务：主管只派一个专家，不启子图
const singleModel = new ScriptedChatModel([
  plan([threeTasks[0]!]),
  '本月 GMV 合计 3360 万元，华东贡献最高。'
])
const single = createAssistantGraph({ model: singleModel })
const singleResult = await single.invoke({ question: '本月 GMV 是多少？' })
check(
  '单任务走专家节点，不进并行子图',
  singleResult.events.join(',') ===
    'supervisor,sqlAgent,visualize,synthesize' &&
    singleResult.ordered.length === 1 &&
    singleResult.answer.includes('GMV'),
  'events=' + singleResult.events.join(' → ')
)

// 2) 多任务：主管把 3 个任务交给并行子图
const multiStats = createStats()
const multiModel = new ScriptedChatModel([
  plan(threeTasks),
  '三个指标都已查到，GMV 华东最高，退款率华南最低。'
])
const multi = createAssistantGraph({ model: multiModel, stats: multiStats })
const multiResult = await multi.invoke({
  question: '把本月三个核心指标都查一下'
})
check(
  '多任务由子图并行执行并汇总',
  multiResult.events.join(',') === 'supervisor,visualize,synthesize' &&
    multiResult.ordered.length === 3 &&
    Object.keys(multiStats.attempts).length === 3,
  'events=' +
    multiResult.events.join(' → ') +
    '，worker 调用 ' +
    Object.values(multiStats.attempts).reduce((sum, item) => sum + item, 0) +
    ' 次'
)

// 3) 上下文隔离：worker 只拿到 Send 带过去的私有字段
check(
  '子 Agent 只看到私有 state',
  multiStats.privateInputs.length === 3 &&
    multiStats.privateInputs.every((keys) => keys === 'index,task'),
  'worker 看到的 key=' + multiStats.privateInputs.join(' | ')
)

// 4) 完成顺序被打乱，汇总顺序仍然稳定
async function runWithDelays(delays: Record<string, number>) {
  const stats = createStats()
  const graph = createAssistantGraph({
    model: new ScriptedChatModel([plan(threeTasks), '已完成。']),
    stats,
    failures: { delays }
  })
  const result = await graph.invoke({ question: '三个指标' })
  return taskIds(result.ordered)
}

const orderA = await runWithDelays({ t1: 30, t2: 0, t3: 10 })
const orderB = await runWithDelays({ t1: 0, t2: 25, t3: 5 })
check(
  '完成顺序不影响汇总顺序',
  orderA === 't1,t2,t3' && orderB === 't1,t2,t3',
  'A=' + orderA + '，B=' + orderB
)

// 5) 多个 Send worker 写同一个 last-value 字段会抛 InvalidUpdateError
const ConflictState = new StateSchema({
  tasks: z.array(z.string()).default(() => []),
  answer: z.string().default('')
})
const conflict = new StateGraph({ state: ConflictState })
  .addNode('worker', async (input: { task: string }) => ({
    answer: input.task
  }))
  .addConditionalEdges(
    START,
    (state) => state.tasks.map((task) => new Send('worker', { task })),
    ['worker']
  )
  .addEdge('worker', END)
  .compile()

let conflictError: unknown
try {
  await conflict.invoke({ tasks: ['a', 'b'] })
} catch (error) {
  conflictError = error
}
check(
  '并行写 last-value 字段被拒绝',
  conflictError instanceof InvalidUpdateError,
  conflictError instanceof Error
    ? conflictError.name + '：' + conflictError.message.slice(0, 48)
    : '没有抛错'
)

// 6) 瞬时错误：retryPolicy 重试后成功
const retryStats = createStats()
const retryGraph = createAssistantGraph({
  model: new ScriptedChatModel([plan(threeTasks), '重试后成功。']),
  stats: retryStats,
  failures: { transient: { t2: 2 } }
})
const retryResult = await retryGraph.invoke({ question: '三个指标' })
check(
  '瞬时错误按 retryPolicy 重试',
  retryStats.attempts.t2 === 3 &&
    retryResult.ordered.every((item) => item.ok) &&
    retryResult.ordered.length === 3,
  't2 尝试 ' + retryStats.attempts.t2 + ' 次后成功'
)

// 7) 永久失败：重试耗尽后 errorHandler 降级，图仍然完成
const degradeStats = createStats()
const degradeGraph = createAssistantGraph({
  model: new ScriptedChatModel([plan(threeTasks), '退款率查询失败，已降级。']),
  stats: degradeStats,
  failures: { permanent: ['t3'] }
})
const degradeResult = await degradeGraph.invoke({ question: '三个指标' })
const degradedFinding = degradeResult.ordered.find(
  (item) => item.taskId === 't3'
)
check(
  '重试耗尽后降级而不是整图失败',
  degradeStats.attempts.t3 === 3 &&
    degradedFinding?.ok === false &&
    degradeStats.degraded[0]?.node === 'analyst' &&
    degradeResult.chart.includes('refund_rate（降级）'),
  't3 尝试 ' +
    degradeStats.attempts.t3 +
    ' 次，降级节点=' +
    degradeStats.degraded[0]?.node
)

// 8) 节点超时：runTimeout 到点抛 NodeTimeoutError
let timeoutError: unknown
try {
  await createSlowGraph(20).invoke({})
} catch (error) {
  timeoutError = error
}
check(
  '节点超时抛 NodeTimeoutError',
  timeoutError instanceof NodeTimeoutError &&
    timeoutError.node === 'slow' &&
    timeoutError.kind === 'run',
  timeoutError instanceof NodeTimeoutError
    ? `${timeoutError.node} / ${timeoutError.kind} / ${timeoutError.timeout}ms`
    : '没有抛超时'
)

// 9) Fallback 链：主模型 429，备用模型接管
const primary = new AlwaysFailModel(429, 'rate limited')
const backup = new ScriptedChatModel([
  plan([threeTasks[0]!]),
  '备用模型给出的回答。'
])
const chain = primary.withFallbacks([backup])
const fallbackResult = await createAssistantGraph({ model: chain }).invoke({
  question: '本月 GMV'
})
check(
  '主模型 429 时走备用模型',
  fallbackResult.answer === '备用模型给出的回答。' &&
    primary.calls === 2 &&
    backup.calls === 2,
  'primary=' + primary.calls + ' 次，backup=' + backup.calls + ' 次'
)

// 10) 排障：streamMode updates 能看到节点级进度
const traceGraph = createAssistantGraph({
  model: new ScriptedChatModel([plan(threeTasks), '完成。'])
})
const trace: string[] = []
for await (const chunk of await traceGraph.stream(
  { question: '三个指标' },
  { streamMode: 'updates' }
)) {
  trace.push(Object.keys(chunk as object).join('+'))
}
check(
  'streamMode updates 能定位到节点',
  trace.join(',') === 'supervisor,analysisTeam,visualize,synthesize',
  '节点顺序=' + trace.join(' → ')
)

for (const item of checks) {
  console.log(
    (item.pass ? 'PASS' : 'FAIL') + '  ' + item.name + '  ' + item.detail
  )
}

if (checks.some((item) => !item.pass)) {
  process.exit(1)
}

console.log('all project 04 checks passed')
