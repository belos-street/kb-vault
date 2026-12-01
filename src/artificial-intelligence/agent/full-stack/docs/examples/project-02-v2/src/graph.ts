import type { BaseChatModel } from '@langchain/core/language_models/chat_models'
import { AIMessage, SystemMessage, ToolMessage } from '@langchain/core/messages'
import {
  END,
  MemorySaver,
  START,
  StateGraph,
  interrupt,
  type BaseCheckpointSaver,
  type LangGraphRunnableConfig
} from '@langchain/langgraph'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import {
  CustomerContext,
  CustomerState,
  type CustomerStateValue
} from './state.ts'
import { tools } from './tools.ts'

const SYSTEM_PROMPT =
  '你是客服助手。先查 FAQ，再决定是否调用退款；退款必须先经人工审批。'

/** 业务上限：第 3 轮后仍想调工具就转人工；正常回答不受影响 */
export const MAX_STEPS = 3

type ApprovalDecision = { type: 'approve' | 'reject' }

function lastToolCalls(state: CustomerStateValue) {
  const last = state.messages.at(-1)
  return AIMessage.isInstance(last) ? (last.tool_calls ?? []) : []
}

function routeAfterAgent(state: CustomerStateValue) {
  const calls = lastToolCalls(state)

  // 自然退出优先：正常回答不能因为轮次到了被误判成失控
  if (calls.length === 0) return END
  // 只有「还想继续调工具」时才用业务计数器刹车
  if (state.steps >= MAX_STEPS) return 'fallback'
  if (calls.some((call) => call.name === 'refund')) return 'approval'
  return 'tools'
}

function routeAfterApproval(state: CustomerStateValue) {
  return state.approved ? 'tools' : END
}

export function createCustomerGraph(input: {
  model: BaseChatModel
  checkpointer?: BaseCheckpointSaver
}) {
  const model = input.model.bindTools?.(tools) ?? input.model
  // 权限错误必须冒泡到入口映射 403，而不是被 ToolNode 吞成 ToolMessage
  const toolNode = new ToolNode(tools, { handleToolErrors: false })

  const graph = new StateGraph({
    state: CustomerState,
    context: CustomerContext
  })
    // 每次新请求从 START 进来时重置计数器；Command({ resume }) 从 approval 恢复，不会经过这里
    .addNode('prepare', async () => ({ steps: 0 }))
    .addNode('agent', async (state) => {
      const response = await model.invoke([
        new SystemMessage(SYSTEM_PROMPT),
        ...state.messages
      ])
      return {
        messages: [response],
        steps: state.steps + 1,
        events: 'agent'
      }
    })
    .addNode('tools', async (state, runtime) => {
      const config = { context: runtime.context } as LangGraphRunnableConfig
      const result = await toolNode.invoke(state, config)
      return {
        messages: result.messages,
        events: 'tools'
      }
    })
    .addNode('approval', async (state) => {
      // interrupt 之前的代码在恢复时会重新执行，这里只读 state，没有副作用
      const calls = lastToolCalls(state)
      const call = calls.find((item) => item.name === 'refund')
      const decision = interrupt({
        type: 'refund_approval',
        orderId: call?.args?.orderId,
        reason: call?.args?.reason
      }) as ApprovalDecision

      if (decision.type === 'approve') {
        return { approved: true, events: 'approval' }
      }

      // 拒绝时闭合这一轮所有挂起的 tool_call，不能只补 refund
      return {
        approved: false,
        events: 'approval',
        messages: calls.map(
          (item) =>
            new ToolMessage({
              tool_call_id: item.id ?? item.name,
              content:
                item.name === 'refund'
                  ? '退款申请已被拒绝'
                  : '审批未通过，工具未执行',
              status: 'error'
            })
        )
      }
    })
    .addNode('fallback', async (state) => {
      // 当前轮所有挂起的 tool_call 都要有对应的 ToolMessage，否则下一条请求会带着未闭合的调用
      const calls = lastToolCalls(state)
      return {
        messages: [
          ...calls.map(
            (item) =>
              new ToolMessage({
                tool_call_id: item.id ?? item.name,
                content: '工具调用次数已达上限，未执行',
                status: 'error'
              })
          ),
          new AIMessage({ content: '工具调用次数已达上限，已转人工处理。' })
        ],
        events: 'fallback'
      }
    })
    .addEdge(START, 'prepare')
    .addEdge('prepare', 'agent')
    .addConditionalEdges('agent', routeAfterAgent, [
      'tools',
      'approval',
      'fallback',
      END
    ])
    .addConditionalEdges('approval', routeAfterApproval, ['tools', END])
    .addEdge('tools', 'agent')
    .addEdge('fallback', END)
    .compile({ checkpointer: input.checkpointer ?? new MemorySaver() })

  return graph
}
