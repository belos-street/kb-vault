import type { Block } from '../data/types.ts'

export const lesson41: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**图编排**。业务仍然是项目 02 的客服系统，工具仍然是 `search_faq` 与 `refund`，只把 `createAgent` 内部的循环搬到 `StateGraph` 里：节点、边、State 都由代码显式写出来。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '先定位：LangGraph 接管的是执行层',
    text: 'LangChain 负责「写 Agent」：模型封装、工具语义、结构化输出仍在 `createAgent` 那一层；LangGraph 负责「跑 Agent」：节点怎么排、下一步去哪、状态存在哪、中断后怎么续跑。阶段四四篇按结构 → 状态 → 路由 → 恢复推进，本篇只管结构。'
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '先明确：图不是「更高级」，是「更显式」',
    text: '`createAgent` 本身就是 LangGraph 上的一层封装，适合标准工具循环。画图不是为了炫技，而是当你需要固定审批顺序、精确控制每一步、断点恢复时，把控制流从框架内部拿出来。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '图的四要素',
    text: 'State 是所有节点共享的数据总线；Node 是只做一件事的函数；Edge 决定下一步去哪；Graph 负责按边调度，`compile()` 之后才能 `invoke`。四个概念在下面的最小例子里都会出现。'
  },
  { kind: 'h2', text: '图怎么跑：superstep 三阶段' },
  {
    kind: 'p',
    text: '一次 `invoke` 由一连串 superstep 组成，每个 superstep 分三段：计划、执行、提交。并行、reducer、checkpoint 的位置都由这三段决定。'
  },
  {
    kind: 'diagram',
    title: '一个 superstep 的三个阶段',
    caption:
      '计划按当前 State 选节点；执行阶段所有节点读同一份快照；提交阶段统一按 reducer 合并，生成下一轮输入。',
    width: 920,
    height: 300,
    groups: [{ label: '第 N 个 superstep', x: 12, y: 20, w: 700, h: 210 }],
    nodes: [
      {
        id: 'plan',
        label: '计划',
        sub: '按 State 选节点',
        x: 36,
        y: 96,
        w: 150,
        h: 58,
        tone: 'accent'
      },
      {
        id: 'a',
        label: 'agent',
        sub: '读本轮快照',
        x: 240,
        y: 48,
        w: 150,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'b',
        label: 'audit',
        sub: '读本轮快照',
        x: 240,
        y: 142,
        w: 150,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'commit',
        label: '提交',
        sub: '按 reducer 合并',
        x: 460,
        y: 96,
        w: 180,
        h: 58,
        tone: 'violet'
      },
      {
        id: 'next',
        label: '下一轮 superstep',
        sub: '新快照',
        x: 760,
        y: 100,
        w: 140,
        h: 50,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'plan', to: 'a' },
      { from: 'plan', to: 'b' },
      { from: 'a', to: 'commit' },
      { from: 'b', to: 'commit' },
      { from: 'commit', to: 'next', label: '生成输入' }
    ]
  },
  {
    kind: 'p',
    text: '关键推论：同一个 superstep 里的节点互相看不到对方的写入。`agent` 与 `audit` 并行时，`audit` 读不到 `agent` 本轮写的字段，只能读到上一轮的值；两个节点写同一个 last-value 字段会抛 `InvalidUpdateError`（4.2 展开）。'
  },
  { kind: 'h2', text: '为什么需要显式控制流' },
  {
    kind: 'p',
    text: '先看 `createAgent` 的能力边界。它不是不能做审批和恢复——2.5 已经用中间件做过 HITL——而是这些控制点都挂在框架的扩展位上，你无法直接写「这一步之后必须去那里」。'
  },
  {
    kind: 'table',
    head: ['需求', 'createAgent', 'StateGraph'],
    rows: [
      ['标准工具循环', '开箱即用，最省代码', '要自己写 agent / tools / 路由'],
      [
        '固定审批顺序',
        '靠 middleware 拦截工具，顺序受限',
        '节点与边写死，先审批再执行由代码保证'
      ],
      [
        '断点恢复',
        '有 checkpointer，但暂停点由中间件决定',
        '`interrupt` 可以放在任意节点'
      ],
      [
        '多阶段流水线',
        '不适合：循环只有模型 → 工具',
        '适合：分类 → 检索 → 生成 → 审核 → 回复'
      ],
      ['调试路径', '看 Trace 里的 span', '`streamMode: updates` 直接看节点增量']
    ]
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '选型一句话',
    text: '单 Agent、标准工具调用、没有固定顺序要求：先用 `createAgent`。控制流需要代码说了算、需要自定义暂停点、需要多阶段编排：再画图。'
  },
  {
    kind: 'diagram',
    title: 'createAgent 是预置图，StateGraph 把它展开',
    caption:
      '左边你只拿到一个 invoke；右边节点与边都在你的代码里，删掉一条边行为立刻不同。',
    width: 920,
    height: 360,
    groups: [
      { label: 'createAgent：循环在框架内部', x: 12, y: 20, w: 390, h: 310 },
      {
        label: 'StateGraph：循环在你的代码里',
        x: 420,
        y: 20,
        w: 488,
        h: 310,
        tone: 'blue'
      }
    ],
    nodes: [
      {
        id: 'invoke',
        label: 'agent.invoke',
        sub: '你只调用一次',
        x: 40,
        y: 60,
        w: 150,
        h: 50,
        mono: true,
        tone: 'amber'
      },
      {
        id: 'harness',
        label: 'Harness 循环',
        sub: '模型 / 工具 / 退出条件',
        x: 40,
        y: 160,
        w: 320,
        h: 90,
        tone: 'accent'
      },
      {
        id: 'answer',
        label: '最终回答',
        sub: '中间过程不可插入',
        x: 220,
        y: 60,
        w: 140,
        h: 50
      },
      {
        id: 'start',
        label: 'START',
        x: 440,
        y: 140,
        w: 76,
        h: 46,
        mono: true,
        tone: 'muted'
      },
      {
        id: 'agent',
        label: 'agent',
        sub: '调模型',
        x: 550,
        y: 55,
        w: 120,
        h: 52,
        tone: 'accent'
      },
      {
        id: 'route',
        label: 'route',
        sub: '读 tool_calls',
        x: 550,
        y: 175,
        w: 120,
        h: 58,
        mono: true,
        tone: 'amber'
      },
      {
        id: 'tools',
        label: 'tools',
        sub: 'ToolNode',
        x: 720,
        y: 55,
        w: 120,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'end',
        label: 'END',
        x: 720,
        y: 180,
        w: 120,
        h: 52,
        mono: true,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'invoke', to: 'harness' },
      { from: 'harness', to: 'answer' },
      { from: 'start', to: 'agent' },
      { from: 'agent', to: 'route' },
      { from: 'route', to: 'tools', label: '有 tool_calls' },
      { from: 'route', to: 'end', label: '没有' },
      {
        from: 'tools',
        to: 'agent',
        label: '回流',
        dashed: true,
        bend: 70
      }
    ]
  },
  { kind: 'h2', text: '最小图：两个节点加一条条件边' },
  {
    kind: 'p',
    text: '先把 State 收窄到两个字段：`messages` 存对话，`steps` 记轮次。`MessagesValue` 自带追加 reducer，节点返回单条或数组都会追加；`steps` 是 last-value，节点自己加一。'
  },
  {
    kind: 'code',
    title: 'src/state.ts（4.1 最小版）',
    lang: 'ts',
    code: String.raw`import { MessagesValue, StateSchema } from '@langchain/langgraph'
import { z } from 'zod'

export const CustomerContext = z.object({
  userId: z.string(),
  role: z.enum(['agent', 'admin']),
  tenantId: z.string()
})

export const CustomerState = new StateSchema({
  messages: MessagesValue,
  steps: z.number().int().default(0)
})`,
    caption:
      '4.2 会在这个骨架上加 events / approved；context schema 从第一天就声明，工具里的 role 校验才有类型。'
  },
  {
    kind: 'code',
    title: 'src/graph.ts（最小图）',
    lang: 'ts',
    code: String.raw`import { AIMessage, SystemMessage } from '@langchain/core/messages'
import {
  END,
  MemorySaver,
  START,
  StateGraph,
  type LangGraphRunnableConfig
} from '@langchain/langgraph'
import { ToolNode } from '@langchain/langgraph/prebuilt'
import { ChatOpenAI } from '@langchain/openai'
import { CustomerContext, CustomerState } from './state.ts'
import { tools } from './tools.ts'

const model = new ChatOpenAI({ model: 'gpt-4o-mini' }).bindTools(tools)
const toolNode = new ToolNode(tools, { handleToolErrors: false })

function routeAfterAgent(state: typeof CustomerState.State) {
  const last = state.messages.at(-1)
  const calls = AIMessage.isInstance(last) ? last.tool_calls ?? [] : []
  return calls.length > 0 ? 'tools' : END
}

const graph = new StateGraph({
  state: CustomerState,
  context: CustomerContext
})
  .addNode('agent', async (state) => {
    const response = await model.invoke([
      new SystemMessage('你是客服助手。需要查 FAQ 或提交退款时调用工具。'),
      ...state.messages
    ])
    return { messages: [response], steps: state.steps + 1 }
  })
  .addNode('tools', async (state, runtime) => {
    const config = { context: runtime.context } as LangGraphRunnableConfig
    const result = await toolNode.invoke(state, config)
    return { messages: result.messages }
  })
  .addEdge(START, 'agent')
  .addConditionalEdges('agent', routeAfterAgent, ['tools', END])
  .addEdge('tools', 'agent')
  .compile({ checkpointer: new MemorySaver() })`,
    caption:
      '`agent` 只负责调模型，`tools` 只负责执行工具，路由函数只读 State。把 `tools → agent` 这条边删掉，图在 tools 之后就没有下一跳了。纯线性流程可以用 `addSequence` 省掉逐条 `addEdge`；这里保留显式边，是为了让每一跳都可见。'
  },
  {
    kind: 'table',
    head: ['四要素', '代码里的位置', '职责'],
    rows: [
      [
        'State',
        '`new StateSchema({ messages, steps })`',
        '节点之间唯一的数据通道'
      ],
      [
        'Node',
        '`addNode("agent", fn)` / `addNode("tools", fn)`',
        '只读 State，返回部分更新'
      ],
      ['Edge', '`addEdge` / `addConditionalEdges`', '固定跳转与条件跳转'],
      [
        'Graph',
        '`new StateGraph(...).compile()`',
        '按边调度，compile 后才能 invoke'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '为什么 `tools` 节点要包一层',
    text: '`ToolNode` 直接当节点也能跑，但它 `invoke` 的配置类型里没有 graph 的 `context`。示例包一层，把 `runtime.context` 传进去，退款工具的 `admin` 校验才不会失效。另外 `handleToolErrors: false` 让权限错误冒泡，入口才能映射 403；这是 2.3「fail closed」在图里的落点。`createAgent` 内部也是「模型节点 + `ToolNode`」，这里显式挂它，是为了自己控制执行时机与错误策略。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `full-stack/` 下执行 `cd docs/examples/project-02-v2 && bun install`（或已在 `docs/` 下 `cd examples/project-02-v2`）',
      '`bun run demo` 8 个 PASS；本篇先看第 1 个：`events=agent → tools → agent`',
      '第 8 个 PASS：非 admin 退款时 `permission_denied` 冒泡（4.1 的 `handleToolErrors: false`）',
      '`bun run chat ticket-1001` 需要 `OPENAI_API_KEY`；没有 Key 时只跑 demo',
      '示例依赖 `langchain@1.6.x` / `@langchain/langgraph@1.7.x` / `zod@4.x`',
      '时间预算：正文约 38 分钟，demo 与 5 道练习约 52 分钟（职责对照表压缩为清单抵消部分增量）'
    ]
  },
  { kind: 'h2', text: '和 createAgent 的 diff：你接手了哪几件事' },
  {
    kind: 'list',
    items: [
      '**循环与退出**：`agent.invoke` 的内部循环变成 `agent → tools → agent` 的显式边；退出条件从「模型不再发 tool_calls」变成路由函数读最后一条消息。',
      '**消息与工具**：框架维护 `State.messages`、自动执行 `ToolNode`；现在节点返回 `messages`、自己挂 `ToolNode`，并决定何时执行。',
      '**状态与审批**：`checkpointer + thread_id` 仍然需要，且每个节点边界落快照；审批从中间件变成 4.3 的 approval 分支、4.4 的 `interrupt`。'
    ]
  },
  {
    kind: 'p',
    text: '框架没有消失，只是从「替你决定」变成「按你画的图执行」。模型仍然决定要不要调工具，但「工具结果回来后必须回 agent」「没有 tool_calls 才能结束」这两件事，现在是你的边在保证。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '本篇只讲 Graph API',
    text: 'LangGraph 还有 Functional API（`entrypoint` / `task`），适合已有过程式代码最小改造；从零画流程仍然用 Graph API。'
  },
  { kind: 'demo', id: 'graph-anatomy' },
  {
    kind: 'note',
    tone: 'tip',
    title: '图的价值在「可删除」',
    text: '试着删掉 `tools → agent` 这条边：图不会自动帮你补回循环，而是在 tools 之后停住。能删、能改、能单测，才是显式控制流的意义。'
  },
  { kind: 'h2', text: '项目 02 v2 的目录' },
  {
    kind: 'code',
    title: '02-customer-service-v2/src',
    lang: 'text',
    code: String.raw`src/
├── state.ts      # CustomerState：messages / intent / approved / steps / events
├── tools.ts      # search_faq / refund
├── graph.ts      # agent / tools / approval / fallback + 条件边
├── demo.ts       # 8 条断言，假模型，不需要 Key
├── chat.ts       # CLI：普通对话 + 退款审批
├── server.ts     # Hono：/api/chat
└── auth.ts       # API Key 最小鉴权（复用 v1）`,
    caption:
      '与 v1 相比，`agent.ts` 换成 `graph.ts`；`tools.ts` 与 `auth.ts` 基本不动。图化不是重写业务，是重写调度。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '项目 02 v2 的边界',
    text: '本篇只完成「图化骨架 + 工具循环」。`approval` 分支与 `fallback` 在 4.3 接上，`interrupt` 在 4.4 接上；`server.ts` 只保留最小接线，复用 v1 的 API Key 鉴权，traceId、30s 超时与 usage 统计仍以 v1 为准。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 1 个 PASS 打印 `events=agent → tools → agent`',
      '图版 FAQ 回答包含 `3-5 个工作日`，说明 `search_faq` 的结果被回填给模型',
      '在 demo 里删掉 `tools → agent` 回流边后，路径停在 `tools`，不再进入第二轮 agent',
      '能用自己的话解释 superstep 三阶段，并说明并行节点为什么读不到同轮写入',
      '能说出图四要素分别落在 `state.ts` / `graph.ts` 的哪几行'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一个可运行的图版客服 v2 骨架、一张 superstep 三阶段图、一份 createAgent 与 StateGraph 的职责对照清单。下一篇 4.2 把 State 从两个字段扩到五个字段，讲清 reducer 与节点契约。'
  },
  {
    kind: 'exercise',
    title: '4.1 练习：把循环画出来',
    items: [
      {
        id: 's4-1-e1',
        level: '基础',
        question:
          '把 `routeAfterAgent` 改成始终返回 `END`，跑一次 FAQ 问题，观察结果缺了什么。',
        hint: '只改路由函数，不动节点和工具；看最后一条 AI 消息的 content 与 tool_calls。',
        answer:
          '模型发出 tool_calls 后图直接结束：没有 ToolMessage，也没有最终正文，最后一条是 content 为空的 AIMessage。',
        solution:
          '恢复 `return calls.length > 0 ? "tools" : END`，再跑一次对比。这个练习证明「边决定行为」，不是模型决定。'
      },
      {
        id: 's4-1-e2',
        level: '改造',
        question:
          '给图加一个 `audit` 节点：每次 `tools` 执行后先经过 `audit`，再回 `agent`。',
        hint: '把 `tools → agent` 改成 `tools → audit → agent`；audit 先 `console.log` 留痕，不改 State。',
        answer:
          '图从 `agent → tools → agent` 变成 `agent → tools → audit → agent`，多一个可观测点。',
        solution:
          'audit 节点先 `console.log`，再返回 `{}`；4.2 给 State 加 `events` 与 reducer 后，再把轨迹落成字段。'
      },
      {
        id: 's4-1-e3',
        level: '排障',
        question:
          '图跑起来后只执行了 `agent`，`tools` 从未出现。按顺序列出三种可能原因。',
        hint: '从路由判断、消息结构、工具绑定三个方向查。',
        answer:
          '路由函数没读到 tool_calls；模型没有绑定工具；工具名与模型返回的 name 不匹配。',
        solution:
          '先打印最后一条 AIMessage 的 `tool_calls`；再确认 `bindTools(tools)`；最后对齐工具 `name` 与路由判断。'
      },
      {
        id: 's4-1-e4',
        level: '设计',
        question:
          '给客服系统设计一张图：FAQ、订单查询、退款审批、转人工四条路径，要求能说明每条边的条件。',
        hint: '先画节点，再写路由表，最后写每条边的断言；不要先写代码。',
        answer:
          'START → classify → faq/order/refund/human 四个分支；refund → approval → tools/END；所有分支最终回 reply 或 END。',
        solution:
          '路由表至少包含：无 tool_calls → END；refund → approval；steps 超限 → fallback；未知意图 → human。下一讲用 State 承载这些判断。'
      },
      {
        id: 's4-1-e5',
        level: '改造',
        question:
          '把编译后的图打印出来：先用 `drawMermaid()` 看拓扑，再用 `drawMermaidPng()` 落地一张 png；然后删掉 `tools → agent` 边再画一次，指出差异。',
        hint: '`const drawable = await graph.getGraphAsync()`；png 走 mermaid.ink，需要联网，离线只用 `drawMermaid()`。',
        answer:
          '第一张图能看到 agent 与 tools 之间的回流边；删掉后 tools 成为终点，图里不再有回到 agent 的边。',
        solution:
          '把两次 `drawMermaid()` 的输出对比一下，比读代码更快定位少画或多画的边；这也是每次改图后的第一道自检。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'LangGraph 与 createAgent 怎么选？',
        '标准工具循环优先 createAgent；需要固定顺序、自定义暂停点、多阶段编排时用 StateGraph。'
      ],
      [
        'createAgent 和 StateGraph 是什么关系？',
        'createAgent 是 LangGraph 上的预置 harness；图是同一运行时的显式写法。'
      ],
      [
        '一条边就能改变行为，怎么保证路由可测？',
        '路由是纯函数：给定 State 返回节点名，用表驱动测试覆盖每种条件。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：图是不是一定比 Agent 好？',
    text: '不是。图带来显式控制，也带来更多代码与维护成本。控制流简单时，图只是把框架已经写好的循环抄一遍；只有在控制点成为需求时，图才划算。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangGraph Graph API',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-graph-api',
        note: 'StateGraph、节点、边与 compile'
      },
      {
        label: 'LangGraph Overview',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/overview',
        note: '运行时定位与核心概念'
      },
      {
        label: 'LangChain Agents',
        href: 'https://docs.langchain.com/oss/javascript/langchain/agents',
        note: 'createAgent 的边界与配置'
      },
      {
        label: 'Thinking in LangGraph',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/thinking-in-langgraph',
        note: '什么时候该画图'
      }
    ]
  }
]
