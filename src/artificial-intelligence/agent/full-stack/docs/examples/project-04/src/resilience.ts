import { END, START, StateGraph, StateSchema } from '@langchain/langgraph'
import { z } from 'zod'

const SlowState = new StateSchema({
  value: z.string().default('')
})

/**
 * 超时实验：节点睡 60ms，runTimeout 设 20ms。
 * 超时不会杀掉正在执行的代码（协作式取消），但写入会被丢弃并抛 NodeTimeoutError。
 */
export function createSlowGraph(runTimeout: number) {
  return new StateGraph({ state: SlowState })
    .addNode(
      'slow',
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 60))
        return { value: 'late' }
      },
      { timeout: { runTimeout } }
    )
    .addEdge(START, 'slow')
    .addEdge('slow', END)
    .compile()
}
