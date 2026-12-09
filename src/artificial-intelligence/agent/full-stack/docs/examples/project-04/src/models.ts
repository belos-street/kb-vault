import { BaseChatModel } from '@langchain/core/language_models/chat_models'
import { AIMessage, type BaseMessage } from '@langchain/core/messages'
import type { ChatResult } from '@langchain/core/outputs'

/** 图里用到的模型能力：只要求 invoke 返回带 content 的对象 */
export interface ModelLike {
  invoke(input: BaseMessage[]): Promise<{ content: unknown }>
}

/** 按顺序返回预设内容，用完重复最后一条；不需要 API Key */
export class ScriptedChatModel extends BaseChatModel {
  responses: string[]
  fallbackReply: string
  calls = 0

  constructor(responses: string[], fallbackReply = '已收到。') {
    super({})
    this.responses = responses
    this.fallbackReply = fallbackReply
  }

  _llmType() {
    return 'scripted'
  }

  async _generate(_messages: BaseMessage[]): Promise<ChatResult> {
    this.calls += 1
    const content = this.responses.shift() ?? this.fallbackReply
    const message = new AIMessage({ content })
    return { generations: [{ text: content, message }] }
  }
}

/** 固定失败的主模型，用来演示 Fallback 链与 429 */
export class AlwaysFailModel extends BaseChatModel {
  status: number
  reason: string
  calls = 0

  constructor(status: number, reason: string) {
    super({})
    this.status = status
    this.reason = reason
  }

  _llmType() {
    return 'broken'
  }

  async _generate(): Promise<ChatResult> {
    this.calls += 1
    const error = new Error(this.reason) as Error & { status: number }
    error.status = this.status
    throw error
  }
}
