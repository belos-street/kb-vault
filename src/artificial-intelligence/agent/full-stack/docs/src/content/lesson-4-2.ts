import type { Block } from '../data/types.ts'

export const lesson42: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**State 与 reducer**。4.1 的图已经能跑，但节点之间只有 `messages` 和 `steps` 两个字段。这一篇把 State 扩成五个字段，讲清「节点返回什么、框架怎么合并、哪些字段必须有 reducer」，图结构与路由一条都不改。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: 'State 是数据总线，不是全局变量',
    text: '节点之间不直接调用，也不共享闭包变量。每个节点拿到当前 State 的快照，返回一份「部分更新」；框架按字段的 channel 规则把更新合并回 State，再调度下一个节点。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-02-v2 && bun install` 已执行',
      '`bun run demo` 8 个 PASS；本篇重点看第 1 个（events 累积）与 `state-reducer` 实验台',
      '没有 Key 也能跑 demo；`bun run chat` 才需要 `OPENAI_API_KEY`',
      '时间预算：正文约 41 分钟，demo 与 4 道练习约 49 分钟（手算示例压缩抵消部分增量）'
    ]
  },
  { kind: 'h2', text: '五个字段与四种合并语义' },
  {
    kind: 'code',
    title: 'src/state.ts',
    lang: 'ts',
    code: String.raw`import { MessagesValue, ReducedValue, StateSchema } from '@langchain/langgraph'
import { z } from 'zod'

export const CustomerContext = z.object({
  userId: z.string(),
  role: z.enum(['agent', 'admin']),
  tenantId: z.string()
})

export const CustomerState = new StateSchema({
  // 追加：节点返回单条或数组都会接到历史后面
  messages: MessagesValue,
  // 覆盖：新值直接替换旧值
  intent: z.enum(['faq', 'order', 'refund', 'other']).optional(),
  // 覆盖：审批结果只有一个
  approved: z.boolean().default(false),
  // 覆盖：节点自己 +1
  steps: z.number().int().default(0),
  // 追加：节点每次返回一个字符串，reducer 负责拼数组
  events: new ReducedValue(z.array(z.string()).default(() => []), {
    inputSchema: z.string(),
    reducer: (current, next) => [...current, next]
  })
})`,
    caption:
      '`MessagesValue` 是预置的 messages channel；`ReducedValue` 用来声明「存储类型与单次更新类型不同」的字段；`CustomerContext` 在构图时通过 `new StateGraph({ state, context })` 声明，供工具读 `runtime.context`。'
  },
  {
    kind: 'table',
    head: ['字段', '合并语义', '为什么这样选'],
    rows: [
      [
        '`messages`',
        'append（MessagesValue 内置）',
        '对话历史只能追加；覆盖会丢上下文，也会让 tool_call 与 ToolMessage 对不上'
      ],
      ['`intent`', 'last-value', '一次请求只有一个意图，新值覆盖旧值'],
      ['`approved`', 'last-value', '审批结果只有一个布尔值'],
      ['`steps`', 'last-value', '单节点自己递增，不需要 reducer'],
      [
        '`events`',
        'append（ReducedValue）',
        '每个节点都想留下轨迹，多个更新必须能归并'
      ]
    ]
  },
  {
    kind: 'diagram',
    title: '节点只产出部分更新，reducer 负责合并',
    caption:
      '节点不写 State 本体；它返回的 update 先经过 channel，再由下一个节点读取。',
    width: 920,
    height: 260,
    nodes: [
      {
        id: 'nodeA',
        label: 'agent 节点',
        sub: '读 State',
        x: 20,
        y: 100,
        w: 150,
        h: 60,
        tone: 'accent'
      },
      {
        id: 'partial',
        label: 'partial update',
        sub: '{ messages, events, steps }',
        x: 210,
        y: 96,
        w: 170,
        h: 68,
        mono: true,
        tone: 'amber'
      },
      {
        id: 'reducer',
        label: 'channel / reducer',
        sub: 'append 或覆盖',
        x: 420,
        y: 100,
        w: 150,
        h: 60,
        mono: true,
        tone: 'violet'
      },
      {
        id: 'state',
        label: 'State',
        sub: '合并后的快照',
        x: 610,
        y: 100,
        w: 140,
        h: 60,
        tone: 'violet'
      },
      {
        id: 'nodeB',
        label: 'tools 节点',
        sub: '读新快照',
        x: 790,
        y: 100,
        w: 110,
        h: 60,
        tone: 'blue'
      }
    ],
    edges: [
      { from: 'nodeA', to: 'partial', label: 'return' },
      { from: 'partial', to: 'reducer' },
      { from: 'reducer', to: 'state', label: 'merge' },
      { from: 'state', to: 'nodeB', label: 'read' }
    ]
  },
  { kind: 'h2', text: '入口与出口：input / output schema' },
  {
    kind: 'p',
    text: 'State 是内部数据总线，不代表调用方可以读写全部字段。`StateGraph` 的 `input` / `output` 把「入口收什么、出口回什么」变成契约。'
  },
  {
    kind: 'code',
    title: 'input / output 契约（片段，未接入 v2 主图）',
    lang: 'ts',
    code: String.raw`const GraphInput = new StateSchema({ messages: MessagesValue })
const GraphOutput = new StateSchema({
  messages: MessagesValue,
  approved: z.boolean()
})

const graph = new StateGraph({
  state: CustomerState,
  input: GraphInput,
  output: GraphOutput
})`,
    caption:
      '入口只收 `messages`，`intent` / `steps` / `events` 留在内部；出口只回 `messages + approved`。v2 的 demo 从 invoke 结果读 `events` / `steps`，启用 output 过滤会把它们滤掉，所以这里只给契约写法，接入前先改 demo 断言。'
  },
  {
    kind: 'table',
    head: ['输入', '实际行为（1.7.3 实测）'],
    rows: [
      ['未声明字段', '静默丢弃，不报错；字段保持默认值'],
      [
        '已声明字段类型不符',
        '抛普通 `Error`：`Validation failed for field "..."`，没有专用错误类'
      ],
      [
        '`messages` 传字符串',
        '`MessagesValue` 把它强转成一条 `HumanMessage`，不报错'
      ]
    ]
  },
  { kind: 'h2', text: 'reducer：旧值和新值怎么合并' },
  {
    kind: 'p',
    text: 'reducer 的签名只有两个参数：`current` 是 State 里已存的值，`next` 是本次节点返回的更新。返回值就是新的字段值。没有声明 reducer 的字段是 last-value 语义：新值直接覆盖。'
  },
  {
    kind: 'code',
    title: 'events 的 reducer',
    lang: 'ts',
    code: String.raw`events: new ReducedValue(z.array(z.string()).default(() => []), {
  // 存储类型是 string[]，单次更新类型是 string
  inputSchema: z.string(),
  reducer: (current, next) => [...current, next]
})

// 节点返回
return { events: 'agent' }`,
    caption:
      '节点不需要知道数组怎么拼，它只返回「这一次发生了什么」；归并规则集中在 schema 里。'
  },
  {
    kind: 'example',
    title: '手算两次归并',
    problem:
      '初始 State：`events = []`、`steps = 0`、`messages` 只有 1 条 HumanMessage。agent 节点返回 `{ events: "agent", steps: 1, messages: [ai] }`；tools 节点返回 `{ events: "tools", steps: 1, messages: [tool] }`。',
    steps: [
      '`events`：`[]` 与 `agent` 归并 → `["agent"]`；再与 `tools` 归并 → `["agent", "tools"]`。',
      '`steps` 是 last-value：两次都写 `1`，结果仍是 `1`；`messages` 是 append：1 条 → 2 条 → 3 条，节点返回单条也会被包成数组追加。'
    ],
    answer:
      '同一份 update，不同字段的合并结果完全不同。排障时先看字段有没有 reducer，再看节点返回的是不是「部分状态」。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: 'last-value 不等于「后写赢」',
    text: '两个节点在同一个 superstep 并行写同一个 last-value 字段，框架无法决定顺序，会抛 `InvalidUpdateError`。要让并行写入成立，字段必须有 reducer；`steps` 想被多个节点更新，也要改成 ReducedValue。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '例外写入：`Overwrite`',
    text: 'append 字段要整体清空时，不要改 reducer，也不要让节点返回整份 State；用 `Overwrite` 做一次绕过。它是例外，不是第三种合并语义。'
  },
  {
    kind: 'code',
    title: '清空 events 的一次性写入',
    lang: 'ts',
    code: String.raw`import { Overwrite } from '@langchain/langgraph'

// 节点返回：整体替换，不经过 ReducedValue 的 reducer
return { events: new Overwrite([]) }`,
    caption:
      '清空 `messages` 用 `new Overwrite([])` 或 `REMOVE_ALL_MESSAGES`；常规路径仍然走 reducer。'
  },
  { kind: 'demo', id: 'state-reducer' },
  {
    kind: 'p',
    text: '实验台里把 `messages` 切成 replace，再走两轮：第二轮模型就看不到第一轮的订单号。`steps` 保持 last-value 时点「并行写 A+B」，会看到 `InvalidUpdateError`。前者对应 2.4 的上下文丢失，后者是 4.2 新增的并行写冲突。'
  },
  { kind: 'h2', text: '节点契约：返回部分状态，不碰别人' },
  {
    kind: 'table',
    head: ['规则', '正确做法', '违反后的现象'],
    rows: [
      [
        '只返回自己改的字段',
        '`return { messages: [response] }`',
        '覆盖掉其他节点刚写的字段'
      ],
      [
        '不原地修改 State',
        '构造新数组 / 新对象',
        '旧快照被污染，重放与恢复不可靠'
      ],
      [
        '单一职责',
        'agent 只调模型，tools 只执行工具',
        '失败无法独立重试，节点越来越大'
      ],
      ['幂等', '同一输入重复执行结果一致', '恢复时副作用重复（4.4 展开）'],
      ['可测试', '`(state) => update` 纯函数', '只能靠跑整张图验证']
    ]
  },
  {
    kind: 'code',
    title: '错误与正确写法',
    lang: 'ts',
    code: String.raw`// 错误：原地改 State，再整体返回
const badAgent = async (state: typeof CustomerState.State) => {
  state.messages.push(new AIMessage('...'))
  return state
}

// 正确：只返回本次新增的消息
const goodAgent = async (state: typeof CustomerState.State) => {
  const response = await model.invoke(state.messages)
  return { messages: [response], steps: state.steps + 1, events: 'agent' }
}`,
    caption:
      '返回整份 State 会把没改的字段也写回去，多个节点并行时互相覆盖；返回部分更新才能让 channel 正确归并。请求级参数（user / role / tenant / 连接）放 `context`，不进 State：否则 checkpoint 膨胀，还会跨会话泄漏。'
  },
  {
    kind: 'code',
    title: 'agent 与 tools 节点（项目 02 v2）',
    lang: 'ts',
    code: String.raw`.addNode('agent', async (state) => {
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
})`,
    caption:
      '`events` 在两个节点里都只返回一个字符串；数组拼接由 reducer 完成，节点不需要知道当前长度。'
  },
  { kind: 'h2', text: '消息裁剪：State 存原始消息，节点内再裁' },
  {
    kind: 'p',
    text: 'State 里保留完整历史，但模型上下文不能无限长。正确位置是在 agent 节点内、调用模型之前裁剪；不要把裁好的 prompt 写回 State，否则下一个节点就只能看到裁剪后的版本。'
  },
  {
    kind: 'code',
    title: '在 agent 节点内 trim（片段）',
    lang: 'ts',
    code: String.raw`import { trimMessages } from 'langchain'

const history = await trimMessages(state.messages, {
  maxTokens: 1200,
  strategy: 'last',
  tokenCounter: (messages) => messages.length * 40,
  startOn: 'human',
  endOn: ['human', 'tool']
})

const response = await model.invoke([
  new SystemMessage(SYSTEM_PROMPT),
  ...history
])`,
    caption:
      '`tokenCounter` 这里只是示例粗估，生产要换真实 tokenizer。`endOn` 决定结尾边界：工具循环的最后一条常是 ToolMessage，只写 `human` 会把末尾的 AI(tool_calls) 与 Tool 整段一起删掉，风险是过度删除，而不是留下未回填的 tool_calls。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: 'State 存原始数据，Prompt 在节点内拼',
    text: '同一份 messages 可以被不同节点格式化成不同 Prompt；把格式化后的字符串写进 State，会让 Schema 与 Prompt 绑死，也无法复用。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 1 个 PASS 的 `events=agent → tools → agent`，说明 reducer 在累积',
      '同一 FAQ 请求跑完后 `steps` 为 2，`messages` 至少有 human / ai(tool_calls) / tool / ai 四类消息',
      '把 `messages` 改成 replace 后，第二轮模型看不到第一轮订单号（demo 可直接观察）',
      '`steps` 保持 last-value 时点「并行写 A+B」，能解释为什么会 `InvalidUpdateError`；改成 sum 后可合并成功',
      '能说出 input schema 的三条实测行为：丢弃未声明字段、类型错误文案、`messages` 强转',
      '能用 `Overwrite` 清空 `events`，并解释它不改变 reducer 的默认语义'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一份五字段的 `CustomerState`、一张字段与合并语义对照表、一套节点契约清单，以及「State 存原始数据、节点内裁剪」的写法。下一篇 4.3 在同样的 State 上增加 approval 与 fallback 两条路由，讲清循环怎么防失控。'
  },
  {
    kind: 'exercise',
    title: '4.2 练习：把状态管住',
    items: [
      {
        id: 's4-2-e1',
        level: '基础',
        question:
          '给 State 加一个 `intent` 字段，在 agent 节点里根据最后一条用户消息写死一个值（faq / refund / other），跑一次并打印 State。',
        hint: 'intent 用 last-value 即可；不要引入分类模型，先写关键词规则。',
        answer: 'State 里会多出 intent；同一个字段再次被写入时直接覆盖。',
        solution:
          '在 agent 节点返回 `{ intent: "refund" }`；用 `graph.invoke` 的返回值打印 `result.intent`。'
      },
      {
        id: 's4-2-e2',
        level: '改造',
        question:
          '把 `events` 从字符串数组改成 `{ node: string; at: number }[]`，并保持追加语义。',
        hint: '存储类型改对象数组，`inputSchema` 改成对象 schema；节点返回单条对象。',
        answer:
          'reducer 变成 `(current, next) => [...current, next]`，只是元素类型变了。',
        solution:
          '注意 `ReducedValue` 的第一个参数是存储 schema，第二个参数的 `inputSchema` 是单次更新 schema；两者可以不同。'
      },
      {
        id: 's4-2-e3',
        level: '排障',
        question:
          '同事说 `events` 永远只有最后一个节点名。列出两种原因与验证方法。',
        hint: '先看 schema 有没有 reducer，再看节点是不是返回整份 State。',
        answer:
          '字段没声明 reducer（last-value 覆盖）；或节点返回了上一版 State，把旧数组带回去。',
        solution:
          '打印 schema 定义与节点返回值；如果只有最后一个值，先补 `ReducedValue`，再把节点改成只返回 `{ events: "..." }`。'
      },
      {
        id: 's4-2-e4',
        level: '设计',
        question:
          '为「多轮客服 + 退款审批 + 可恢复」设计 State：列出字段、类型、reducer 与生命周期。',
        hint: '从对话、意图、审批、计数、轨迹五类字段写；区分请求内与跨请求。',
        answer:
          'messages（append）、intent（覆盖）、approved（覆盖）、steps（覆盖或 reducer）、events（append）；thread 级状态交给 checkpointer。',
        solution:
          '不要把「当前页面」「临时 prompt」放进 State；能推导的字段不存。跨 thread 的用户偏好属于长期记忆，放 Store，不进这张图的 State。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'State 与 reducer 的原理是什么？',
        'State 是带 channel 的数据总线；reducer 定义旧值与节点更新如何合并，没有 reducer 就是 last-value 覆盖。'
      ],
      [
        '节点为什么返回部分状态，而不是整份 State？',
        '让 channel 精确归并；返回整份会覆盖其他节点刚写的字段，并行时直接冲突。'
      ],
      [
        '什么时候必须给字段加 reducer？',
        '多个节点可能在同一 superstep 写同一字段，或需要追加 / 求和等非覆盖语义时。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：messages 为什么不能 simple array？',
    text: '普通数组没有归并规则：两个节点并行追加会互相覆盖，恢复时也无法区分「新消息」与「全量快照」。`MessagesValue` 提供追加语义与消息特化逻辑，是 LangGraph 里对话状态的默认选择。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangGraph State / Graph API',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-graph-api',
        note: 'StateSchema、reducer 与节点返回值'
      },
      {
        label: 'LangGraph Persistence',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/persistence',
        note: 'State 快照与 thread'
      },
      {
        label: 'LangChain Short-term Memory',
        href: 'https://docs.langchain.com/oss/javascript/langchain/short-term-memory',
        note: '消息裁剪与上下文预算'
      },
      {
        label: 'Thinking in LangGraph',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/thinking-in-langgraph',
        note: '状态设计原则'
      }
    ]
  }
]
