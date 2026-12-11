import type { DemoId } from '../data/types.ts'
import { ApiLifecycleDemo } from './api-lifecycle.tsx'
import { CheckpointResumeDemo } from './checkpoint-resume.tsx'
import { ChunkLabDemo } from './chunk-lab.tsx'
import { ContextWindowDemo } from './context-window.tsx'
import { FrameworkRewriteDemo } from './framework-rewrite.tsx'
import { GraphAnatomyDemo } from './graph-anatomy.tsx'
import { GraphRouterDemo } from './graph-router.tsx'
import { HybridFusionDemo } from './hybrid-fusion.tsx'
import { IndexTuningDemo } from './index-tuning.tsx'
import { MemoryLifecycleDemo } from './memory-lifecycle.tsx'
import { MessageRolesDemo } from './message-roles.tsx'
import { MessageTraceDemo } from './message-trace.tsx'
import { MiddlewarePipelineDemo } from './middleware-pipeline.tsx'
import { ModelPickerDemo } from './model-picker.tsx'
import { OutputContractDemo } from './output-contract.tsx'
import { TraceTreeDemo } from './trace-tree.tsx'
import { PromptLabDemo } from './prompt-lab.tsx'
import { RagEvalDemo } from './rag-eval.tsx'
import { ReactLoopDemo } from './react-loop.tsx'
import { RetrievalPipelineDemo } from './retrieval-pipeline.tsx'
import { SseStreamDemo } from './sse-stream.tsx'
import { StateReducerDemo } from './state-reducer.tsx'
import { StructureSplitDemo } from './structure-split.tsx'
import { TokenCostDemo } from './token-cost.tsx'
import { ToolContractDemo } from './tool-contract.tsx'

export function Demo({ id }: { id: DemoId }) {
  switch (id) {
    case 'token-cost':
      return <TokenCostDemo />
    case 'context-window':
      return <ContextWindowDemo />
    case 'model-picker':
      return <ModelPickerDemo />
    case 'sse-stream':
      return <SseStreamDemo />
    case 'prompt-lab':
      return <PromptLabDemo />
    case 'react-loop':
      return <ReactLoopDemo />
    case 'message-trace':
      return <MessageTraceDemo />
    case 'tool-contract':
      return <ToolContractDemo />
    case 'output-contract':
      return <OutputContractDemo />
    case 'chunk-lab':
      return <ChunkLabDemo />
    case 'structure-split':
      return <StructureSplitDemo />
    case 'retrieval-pipeline':
      return <RetrievalPipelineDemo />
    case 'rag-eval':
      return <RagEvalDemo />
    case 'middleware-pipeline':
      return <MiddlewarePipelineDemo />
    case 'framework-rewrite':
      return <FrameworkRewriteDemo />
    case 'message-roles':
      return <MessageRolesDemo />
    case 'memory-lifecycle':
      return <MemoryLifecycleDemo />
    case 'trace-tree':
      return <TraceTreeDemo />
    case 'api-lifecycle':
      return <ApiLifecycleDemo />
    case 'graph-anatomy':
      return <GraphAnatomyDemo />
    case 'state-reducer':
      return <StateReducerDemo />
    case 'graph-router':
      return <GraphRouterDemo />
    case 'checkpoint-resume':
      return <CheckpointResumeDemo />
    case 'index-tuning':
      return <IndexTuningDemo />
    case 'hybrid-fusion':
      return <HybridFusionDemo />
  }
}
