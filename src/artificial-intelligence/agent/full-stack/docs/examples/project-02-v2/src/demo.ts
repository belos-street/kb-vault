import { BaseChatModel } from '@langchain/core/language_models/chat_models'
import type { BindToolsInput } from '@langchain/core/language_models/chat_models'
import {
  AIMessage,
  HumanMessage,
  ToolMessage,
  type BaseMessage
} from '@langchain/core/messages'
import type { ChatResult } from '@langchain/core/outputs'
import type { Runnable } from '@langchain/core/runnables'
import {
  Command,
  GraphRecursionError,
  START,
  StateGraph,
  StateSchema
} from '@langchain/langgraph'
import { z } from 'zod'
import { MAX_STEPS, createCustomerGraph } from './graph.ts'

/** 可编排的假模型：按顺序返回 AIMessage，用完后再重复 fallback */
class ScriptedChatModel extends BaseChatModel {
  responses: AIMessage[]
  fallback?: () => AIMessage

  constructor(responses: AIMessage[], fallback?: () => AIMessage) {
    super({})
    this.responses = responses
    this.fallback = fallback
  }

  _llmType() {
    return 'scripted'
  }

  override bindTools(_tools: BindToolsInput[]): Runnable {
    return this
  }

  async _generate(_messages: BaseMessage[]): Promise<ChatResult> {
    const response =
      this.responses.shift() ??
      this.fallback?.() ??
      new AIMessage({ content: 'done' })
    return {
      generations: [
        {
          text: typeof response.content === 'string' ? response.content : '',
          message: response
        }
      ]
    }
  }
}

interface Check {
  name: string
  pass: boolean
  detail: string
}

const checks: Check[] = []
const adminContext = {
  userId: 'u_1024',
  role: 'admin' as const,
  tenantId: 't_acme'
}

function interruptCount(result: unknown) {
  const value = (result as Record<string, unknown>)['__interrupt__']
  return Array.isArray(value) ? value.length : 0
}

function toolCall(input: {
  id: string
  name: string
  args: Record<string, unknown>
}) {
  return new AIMessage({
    content: '',
    tool_calls: [{ ...input, type: 'tool_call' }]
  })
}

// 1) FAQ：agent → tools → agent，events 由 reducer 追加
const faqModel = new ScriptedChatModel([
  toolCall({
    id: 'call_faq',
    name: 'search_faq',
    args: { question: '退款多久到账？' }
  }),
  new AIMessage({ content: '退款 3-5 个工作日到账。' })
])
const faqGraph = createCustomerGraph({ model: faqModel })
const faqResult = await faqGraph.invoke(
  { messages: [new HumanMessage('退款多久到账？')] },
  {
    configurable: { thread_id: 'faq' },
    context: adminContext
  }
)
const faqToolMessage = faqResult.messages.find((message) =>
  ToolMessage.isInstance(message)
)
checks.push({
  name: '图按节点跑通 FAQ 工具循环',
  pass:
    faqResult.events.join(',') === 'agent,tools,agent' &&
    faqResult.steps === 2 &&
    ToolMessage.isInstance(faqToolMessage) &&
    faqToolMessage.content.toString().includes('3-5 个工作日'),
  detail: 'events=' + faqResult.events.join(' → ')
})

// 2) 退款：第一次 invoke 在 approval 暂停，approve 后恢复并执行工具
const approveModel = new ScriptedChatModel([
  toolCall({
    id: 'call_refund',
    name: 'refund',
    args: { orderId: 'ORD-1024', reason: 'late' }
  }),
  new AIMessage({ content: '退款已提交。' })
])
const approveGraph = createCustomerGraph({ model: approveModel })
const approveConfig = {
  configurable: { thread_id: 'refund-approve' },
  context: adminContext
}
const paused = await approveGraph.invoke(
  { messages: [new HumanMessage('退掉 ORD-1024')] },
  approveConfig
)
const approved = await approveGraph.invoke(
  new Command({ resume: { type: 'approve' } }),
  approveConfig
)
checks.push({
  name: '退款触发 interrupt，approve 后继续',
  pass:
    interruptCount(paused) === 1 &&
    approved.approved &&
    approved.steps === 2 &&
    approved.messages.at(-1)?.content === '退款已提交。',
  detail: interruptCount(paused) === 1 ? '已暂停并恢复' : '没有触发中断'
})

// 3) 拒绝：同一轮有多个 tool_call 时，全部闭合，且不执行任何工具
const rejectModel = new ScriptedChatModel([
  new AIMessage({
    content: '',
    tool_calls: [
      {
        id: 'call_faq_reject',
        name: 'search_faq',
        args: { question: '退款政策是什么？' },
        type: 'tool_call'
      },
      {
        id: 'call_refund_reject',
        name: 'refund',
        args: { orderId: 'ORD-2048', reason: 'damaged' },
        type: 'tool_call'
      }
    ]
  })
])
const rejectGraph = createCustomerGraph({ model: rejectModel })
const rejectConfig = {
  configurable: { thread_id: 'refund-reject' },
  context: adminContext
}
await rejectGraph.invoke(
  { messages: [new HumanMessage('退掉 ORD-2048')] },
  rejectConfig
)
const rejected = await rejectGraph.invoke(
  new Command({ resume: { type: 'reject' } }),
  rejectConfig
)
const rejectedTools = rejected.messages.filter((message) =>
  ToolMessage.isInstance(message)
)
const rejectedIds = new Set(
  rejectedTools.map((message) => message.tool_call_id)
)
checks.push({
  name: 'reject 后闭合全部 tool_call',
  pass:
    !rejected.approved &&
    !rejected.events.includes('tools') &&
    rejectedTools.length === 2 &&
    rejectedIds.has('call_faq_reject') &&
    rejectedIds.has('call_refund_reject') &&
    rejectedTools.some((message) =>
      message.content.toString().includes('拒绝')
    ),
  detail: 'events=' + rejected.events.join(' → ') + '，ToolMessage 2 条'
})

// 4) 模型反复要工具：业务计数器截断，转人工
let loopCalls = 0
const loopModel = new ScriptedChatModel([], () => {
  loopCalls += 1
  return toolCall({
    id: 'call_loop_' + loopCalls,
    name: 'search_faq',
    args: { question: '再查一次 #' + loopCalls }
  })
})
const loopGraph = createCustomerGraph({ model: loopModel })
const loopConfig = {
  configurable: { thread_id: 'loop' },
  context: adminContext
}
const loopResult = await loopGraph.invoke(
  { messages: [new HumanMessage('一直查')] },
  loopConfig
)
const loopToolIds = new Set(
  loopResult.messages
    .filter((message) => ToolMessage.isInstance(message))
    .map((message) => message.tool_call_id)
)
const loopCallIds = loopResult.messages.flatMap((message) =>
  AIMessage.isInstance(message)
    ? (message.tool_calls ?? []).map((call) => call.id ?? call.name)
    : []
)
checks.push({
  name: '业务上限截断工具循环',
  pass:
    loopResult.steps === MAX_STEPS &&
    loopResult.events.includes('fallback') &&
    loopResult.messages.at(-1)?.content ===
      '工具调用次数已达上限，已转人工处理。' &&
    loopCallIds.length > 0 &&
    loopCallIds.every((id) => loopToolIds.has(id)),
  detail: 'steps=' + loopResult.steps + '，未抛 GraphRecursionError'
})

// 8) 同一 thread 的下一轮：计数器重置，不被上次 fallback 影响
loopModel.responses.push(new AIMessage({ content: '人工已接手，请稍候。' }))
const afterTransfer = await loopGraph.invoke(
  { messages: [new HumanMessage('转人工了吗？')] },
  loopConfig
)
checks.push({
  name: '同一 thread 的下一轮请求计数器重置',
  pass:
    afterTransfer.steps === 1 &&
    afterTransfer.messages.at(-1)?.content === '人工已接手，请稍候。' &&
    !afterTransfer.events.slice(-1).includes('fallback'),
  detail: 'steps=' + afterTransfer.steps + '，最后一条是正常回答'
})

// 5) 裸环：recursionLimit 兜底抛 GraphRecursionError
const LoopState = new StateSchema({
  count: z.number().default(0)
})
const bareLoop = new StateGraph(LoopState)
  .addNode('again', async (state) => ({ count: state.count + 1 }))
  .addEdge(START, 'again')
  .addConditionalEdges('again', () => 'again')
  .compile()

let recursionError = false
try {
  await bareLoop.invoke({ count: 0 }, { recursionLimit: 3 })
} catch (error) {
  recursionError = error instanceof GraphRecursionError
}
checks.push({
  name: '裸环命中 recursionLimit',
  pass: recursionError,
  detail: recursionError ? '抛 GraphRecursionError' : '没有抛出预期错误'
})

// 6) 正常业务：两轮工具后模型给出回答，不应被业务计数器误判
const twoRoundModel = new ScriptedChatModel([
  toolCall({
    id: 'call_round_1',
    name: 'search_faq',
    args: { question: '退款多久到账？' }
  }),
  toolCall({
    id: 'call_round_2',
    name: 'search_faq',
    args: { question: '发票规则是什么？' }
  }),
  new AIMessage({ content: '两轮 FAQ 已查完。' })
])
const twoRoundGraph = createCustomerGraph({ model: twoRoundModel })
const twoRoundResult = await twoRoundGraph.invoke(
  { messages: [new HumanMessage('先查退款，再查发票')] },
  {
    configurable: { thread_id: 'two-round' },
    context: adminContext
  }
)
checks.push({
  name: '两轮工具后的正常回答不被守卫截断',
  pass:
    twoRoundResult.steps === MAX_STEPS &&
    twoRoundResult.events.join(',') === 'agent,tools,agent,tools,agent' &&
    !twoRoundResult.events.includes('fallback') &&
    twoRoundResult.messages.at(-1)?.content === '两轮 FAQ 已查完。',
  detail: 'events=' + twoRoundResult.events.join(' → ')
})

// 7) 非 admin 退款：工具权限错误必须冒泡，入口才能映射 403
const viewerContext = {
  userId: 'u_2048',
  role: 'agent' as const,
  tenantId: 't_acme'
}
const deniedModel = new ScriptedChatModel([
  toolCall({
    id: 'call_refund_denied',
    name: 'refund',
    args: { orderId: 'ORD-3000', reason: 'late' }
  })
])
const deniedGraph = createCustomerGraph({ model: deniedModel })
const deniedConfig = {
  configurable: { thread_id: 'refund-denied' },
  context: viewerContext
}
await deniedGraph.invoke(
  { messages: [new HumanMessage('退掉 ORD-3000')] },
  deniedConfig
)
let permissionDenied = false
try {
  await deniedGraph.invoke(
    new Command({ resume: { type: 'approve' } }),
    deniedConfig
  )
} catch (error) {
  permissionDenied =
    error instanceof Error && error.message.includes('permission_denied')
}
checks.push({
  name: '非 admin 退款被权限拦截',
  pass: permissionDenied,
  detail: permissionDenied ? 'permission_denied 冒泡' : '错误被吞掉了'
})

for (const check of checks) {
  console.log(
    (check.pass ? 'PASS' : 'FAIL') + '  ' + check.name + '  ' + check.detail
  )
}

if (checks.some((check) => !check.pass)) {
  process.exit(1)
}

console.log('all project 02 v2 checks passed')
