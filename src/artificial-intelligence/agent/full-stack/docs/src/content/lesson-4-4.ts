import type { Block } from '../data/types.ts'

export const lesson44: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**可恢复**。4.3 的图已经能把退款路由到 `approval`，但审批节点只是停在那里。这一篇把 `approval` 换成真正的 `interrupt`：状态落 checkpoint、进程可以退出、人工决定后用同一个 `thread_id` 恢复。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: 'Checkpoint 与 interrupt 是两件事',
    text: 'Checkpointer 在每个节点边界保存 State 快照；`interrupt()` 在节点内部暂停并保存现场。恢复时，同一个 `thread_id` 会从最近的 checkpoint 继续，并重跑包含 `interrupt()` 的那个节点——所以 `interrupt()` 之前的代码必须无副作用。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-02-v2 && bun install` 已执行',
      '`bun run demo` 8 个 PASS；本篇重点看第 2 个（approve 恢复）与第 3 个（reject 闭合全部 tool_call）',
      '`bun run chat ticket-1001` 需要 `OPENAI_API_KEY`；没有 Key 只跑 demo',
      '时间预算：正文约 40 分钟，demo 与 5 道练习约 50 分钟（子图/并列表压缩抵消）'
    ]
  },
  { kind: 'h2', text: '三个硬前提与一条时间线' },
  {
    kind: 'list',
    ordered: true,
    items: [
      '**compile 时挂 checkpointer**：`compile({ checkpointer })`，没有它就没有地方存暂停现场。',
      '**invoke 时传同一个 thread_id**：恢复靠 `configurable.thread_id` 找到那条线程。',
      '**interrupt 的 payload 可 JSON 序列化**：它要展示给审批 UI，也可能跨进程传输。'
    ]
  },
  {
    kind: 'diagram',
    title: '一次退款审批的 checkpoint 时间线',
    caption:
      '暂停不是失败：第一次 invoke 在 approval 节点中断，状态已经落盘；人工决定后用同一个 thread_id 恢复。',
    width: 920,
    height: 330,
    groups: [
      { label: '第一次 invoke（进程 A）', x: 10, y: 24, w: 880, h: 110 },
      {
        label: '人工审批（可跨进程 / 跨天）',
        x: 10,
        y: 168,
        w: 880,
        h: 130,
        tone: 'amber'
      }
    ],
    nodes: [
      {
        id: 'start',
        label: 'START',
        x: 30,
        y: 60,
        w: 76,
        h: 46,
        mono: true,
        tone: 'muted'
      },
      {
        id: 'agent',
        label: 'agent',
        sub: 'refund tool_call',
        x: 140,
        y: 56,
        w: 130,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'approval',
        label: 'approval',
        sub: 'interrupt 暂停',
        x: 310,
        y: 52,
        w: 140,
        h: 62,
        tone: 'violet'
      },
      {
        id: 'pause',
        label: 'checkpoint 落盘',
        sub: '进程可退出',
        x: 500,
        y: 56,
        w: 150,
        h: 54,
        tone: 'amber'
      },
      {
        id: 'human',
        label: '人工决定',
        sub: 'approve / reject',
        x: 310,
        y: 205,
        w: 140,
        h: 58,
        tone: 'amber'
      },
      {
        id: 'tools',
        label: 'tools',
        sub: '执行 refund',
        x: 500,
        y: 205,
        w: 130,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'final',
        label: 'agent',
        sub: '生成最终回答',
        x: 670,
        y: 205,
        w: 120,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'end',
        label: 'END',
        x: 810,
        y: 205,
        w: 70,
        h: 54,
        mono: true,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'start', to: 'agent' },
      { from: 'agent', to: 'approval' },
      { from: 'approval', to: 'pause', label: 'interrupt', dashed: true },
      { from: 'pause', to: 'human', label: '人工处理', dashed: true },
      { from: 'human', to: 'tools', label: 'resume' },
      { from: 'tools', to: 'final' },
      { from: 'final', to: 'end' }
    ]
  },
  { kind: 'h2', text: '什么时候写 checkpoint：durability' },
  {
    kind: 'p',
    text: '`durability` 决定 checkpoint 的写入时机；它不影响 `interrupt` 是否落盘——中断一定会写，变的是中间步骤。'
  },
  {
    kind: 'table',
    head: ['取值', '写入时机', '代价', '适用'],
    rows: [
      [
        '`sync`',
        '每个 superstep 开始前同步写',
        '延迟最高，最安全',
        '审批、资金类流程'
      ],
      ['`async`（默认）', '下一步执行时异步写', '平衡', '常规生产'],
      [
        '`exit`',
        '只在图退出或中断时写',
        '最快，进程崩溃会丢最后一段',
        '批处理、可重跑任务'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '`exit` 会降低回溯粒度',
    text: '实测同一张三节点图：`exit` 只有 1 条历史检查点，`async` 有 5 条。要做 Time Travel 或逐步回放，用 `async` / `sync`，不要用 `exit`。'
  },
  { kind: 'h2', text: '把 approval 换成 interrupt' },
  {
    kind: 'code',
    title: 'src/graph.ts：approval 节点',
    lang: 'ts',
    code: String.raw`.addNode('approval', async (state) => {
  // interrupt 之前的代码在恢复时会重新执行，这里只读 state，没有副作用
  const calls = lastToolCalls(state)
  const call = calls.find((item) => item.name === 'refund')
  const decision = interrupt({
    type: 'refund_approval',
    orderId: call?.args?.orderId,
    reason: call?.args?.reason
  }) as { type: 'approve' | 'reject' }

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
})`,
    caption:
      '`interrupt` 的返回值就是人工提交的 resume 数据；拒绝时必须为每个挂起 tool_call 补 ToolMessage，只补 refund 会留下悬空调用，下一轮请求会被模型 API 拒绝。'
  },
  {
    kind: 'code',
    title: 'approval 的出口边',
    lang: 'ts',
    code: String.raw`import { END } from '@langchain/langgraph'

function routeAfterApproval(state: typeof CustomerState.State) {
  // approve → 执行工具；reject → 已补完 ToolMessage，直接结束
  return state.approved ? 'tools' : END
}

graph.addConditionalEdges('approval', routeAfterApproval, ['tools', END])`,
    caption:
      '只写节点不写边，approve / reject 都走不到下一站。reject 分支已经在节点里闭合 tool_call，所以路由只需要判断 approved。'
  },
  {
    kind: 'code',
    title: '第一次 invoke 与恢复',
    lang: 'ts',
    code: String.raw`const config = {
  configurable: { thread_id: 'ticket-1001' },
  context: { userId: 'u_1024', role: 'admin', tenantId: 't_acme' }
}

// 第一次：跑到 approval 暂停
const paused = await graph.invoke(
  { messages: [new HumanMessage('退掉 ORD-1024')] },
  config
)
const interrupts = (paused as Record<string, unknown>)['__interrupt__']
console.log(interrupts)

// 人工审批后：同一个 thread_id 恢复
const approved = await graph.invoke(
  new Command({ resume: { type: 'approve' } }),
  config
)
console.log(approved.messages.at(-1)?.content)`,
    caption:
      '`__interrupt__` 是本次 invoke 的暂停信息；恢复必须用同一个 `thread_id`，否则找不到暂停现场。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '不要 try/catch 包住 interrupt',
    text: '`interrupt()` 靠抛 `GraphInterrupt` 实现暂停。外层 catch 会把它吞掉，图就永远停不下来。必须在节点里捕获异常时，要把 `GraphInterrupt` 原样抛出。'
  },
  { kind: 'h2', text: '恢复语义：节点从头重跑' },
  {
    kind: 'p',
    text: '恢复时，包含 `interrupt` 的节点会整体重新执行，`interrupt()` 之前的代码再跑一遍。这不是 bug，是运行时为了保证节点输入一致的设计。由此推出两条纪律。'
  },
  {
    kind: 'code',
    title: '错误：副作用放在 interrupt 之前',
    lang: 'ts',
    code: String.raw`const approval = async (state) => {
  await sendEmail('refund-request', state.orderId) // 恢复时会再发一次
  const decision = interrupt({ type: 'refund_approval' })
  return { approved: decision.type === 'approve' }
}`,
    caption:
      '第一次执行发一次邮件，恢复时节点重跑又发一次。用户会收到两封同样的邮件。'
  },
  {
    kind: 'code',
    title: '正确：副作用放在 interrupt 之后，或做幂等',
    lang: 'ts',
    code: String.raw`const approval = async (state) => {
  const decision = interrupt({ type: 'refund_approval' })
  if (decision.type !== 'approve') return { approved: false }
  // 只有恢复后才会执行到这里
  await sendEmail('refund-request', state.orderId)
  return { approved: true }
}`,
    caption:
      '更稳的做法是给副作用加幂等键（orderId + action），即使重跑也只生效一次。'
  },
  {
    kind: 'table',
    head: ['方案', 'API', '适合'],
    rows: [
      [
        '中间件 HITL（2.5）',
        '`humanInTheLoopMiddleware({ interruptOn })`',
        '标准工具审批，声明式配置'
      ],
      [
        '原生 interrupt（本篇）',
        '`interrupt()` + `Command({ resume })`',
        '自定义审批 UI、业务级暂停点（草稿确认、人工复核）'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '用 createAgent 就先用中间件',
    text: '两种方案最终都落到 Checkpointer + thread_id。已经在用 `createAgent` 时，优先用 `humanInTheLoopMiddleware`；只有自己画图，才需要裸 `interrupt()`。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '调试用静态断点，业务用 interrupt',
    text: '`interruptBefore` / `interruptAfter` 在节点执行前/后暂停，适合调试与演示。它不返回业务 payload：返回体里的 `__interrupt__` 是空数组 `[]`；恢复用 `invoke(null, config)`，业务暂停必须用 `interrupt()`。'
  },
  {
    kind: 'code',
    title: '静态断点：在 approval 前暂停',
    lang: 'ts',
    code: String.raw`const debugGraph = builder.compile({
  checkpointer,
  interruptBefore: ['approval']
})

await debugGraph.invoke(null, config) // 从断点继续`,
    caption:
      '`builder` 指主图的构建器：与生产图共用节点定义，只是换编译参数。静态断点不需要 `Command`；传入 `null` 表示沿用当前 thread 的状态继续跑。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '看历史与回到某一步',
    text: '`getStateHistory(config)` 返回异步迭代器，每条快照带 `config` 与 `next`；`updateState(config, values, asNode)` 会创建新分支并返回新 config——后续必须用新 config，旧 config 仍指向原检查点。传 `asNode`（如 `"approval"`）表示从该节点出口继续；不传会从节点入口重跑，可能再次 `interrupt`。Replay 会重新执行检查点之后的 LLM 与工具，不是只读缓存。'
  },
  { kind: 'demo', id: 'checkpoint-resume' },
  {
    kind: 'p',
    text: '实验台里发起退款，会在入口 checkpoint 之后新增两个：agent 之后、approval 暂停。点 approve，approval 节点执行次数变成 2（第一次中断、第二次恢复），refund 只执行一次；点 reject，不会出现 tools 节点，而是为每个挂起 tool_call 补一条 error ToolMessage。点「换 thread 恢复」会提示：thread_id 对不上，找不到暂停现场。'
  },
  { kind: 'h2', text: '子图与并行：了解边界即可' },
  {
    kind: 'p',
    text: '子图是把一张编译好的图当成父图的一个节点，用来做模块化；并行是同一 superstep 里多个节点同时执行。两者都不改变本篇的 State / 路由 / 恢复语义，先知道什么时候用、代价是什么。子图用 `addNode` 接入，同名 state key 自动对接；静态并行靠一个节点多条出边，动态并行靠条件边返回 `Send[]`，并行写同一字段必须有 reducer。'
  },
  {
    kind: 'code',
    title: '子图当节点（片段）',
    lang: 'ts',
    code: String.raw`const subgraph = subBuilder.compile()

const parent = new StateGraph(ParentState)
  .addNode('researchTeam', subgraph)
  .addEdge(START, 'researchTeam')
  .addEdge('researchTeam', END)
  .compile({ checkpointer: parentSaver })`,
    caption:
      '子图默认 per-invocation：继承父 checkpointer，本次运行内可暂停恢复；需要跨 thread 记忆时，在子图自己的 `subBuilder.compile({ checkpointer: true })` 里显式开启。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '本篇不展开的部分',
    text: '多 Agent 拓扑、任务分解、`Send` 的完整用法放在阶段五；跨进程持久化与 Checkpoint 共库放在 9.3。这里只需要知道：子图与并行不会改变「节点边界存快照」这件事。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 2 个 PASS：第一次 invoke 返回 `__interrupt__`，approve 后继续',
      '第 3 个 PASS：reject 后 `events` 不含 `tools`，同一轮所有挂起 `tool_call` 都有 error ToolMessage',
      '`bun run chat ticket-1001` 能在退款时停下来问 `approve refund? (y/n)`，同 thread 恢复',
      '换一个 `thread_id` 恢复时找不到暂停现场，能解释原因',
      '能说出 `sync` / `async` / `exit` 的写入时机，并解释 `exit` 为什么不适合 Time Travel',
      '能用 `interruptBefore` 在 approval 前暂停，并用 `invoke(null, config)` 继续'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一个可暂停、可恢复的退款审批图，一张 checkpoint 时间线，一张 durability 档位表，以及「interrupt 前无副作用、Time Travel 不是只读回放」两条纪律。项目 02 v2 到这里收口：图化、State、路由、恢复四件事都齐了。下一篇进入阶段五，讨论单图不够用时怎么上多 Agent。'
  },
  {
    kind: 'exercise',
    title: '4.4 练习：把暂停与恢复跑对',
    items: [
      {
        id: 's4-4-e1',
        level: '基础',
        question:
          '触发一次退款，打印 `__interrupt__`，确认 payload 里有 orderId 与 reason。',
        hint: 'payload 来自 approval 节点里的 `interrupt({...})`；不要只打印布尔值。',
        answer:
          '暂停信息应包含 `type: "refund_approval"` 与订单号，前端审批 UI 才有东西可展示。',
        solution:
          '如果 payload 为空，检查 `lastToolCalls` 是否读到了 refund 的 tool_call；也可能路由没进 approval。'
      },
      {
        id: 's4-4-e2',
        level: '改造',
        question:
          '在 CLI 里记录 approval 节点的执行次数，证明 interrupt 前的代码会重跑。',
        hint: '在 interrupt 前打一行日志或累加计数器；第一次 invoke 与恢复各看一次。',
        answer:
          '第一次 invoke 计数 1，恢复后计数 2；但 refund 工具只执行一次。',
        solution:
          '计数器只能放模块级变量：interrupt 抛错前节点没有返回更新，State 计数器不会增加，测不出重跑。'
      },
      {
        id: 's4-4-e3',
        level: '排障',
        question: '恢复时提示没有待恢复的中断。列出三种原因与排查顺序。',
        hint: '从 thread_id、checkpointer、进程生命周期三个方向查。',
        answer:
          'thread_id 不一致；compile 没挂 checkpointer；用了 MemorySaver 但进程重启。',
        solution:
          '先打印两次 invoke 的 config；再确认 compile 参数；最后确认 Saver 是否持久化。'
      },
      {
        id: 's4-4-e4',
        level: '设计',
        question:
          '设计一个跨进程审批方案：审批人第二天在另一个服务点通过，要求可审计、可过期。',
        hint: '从存储、恢复、幂等、过期、审计五个维度写。',
        answer:
          'PostgresSaver 存 checkpoint；审批表记录 thread_id / action / 状态；恢复用 Command；副作用加幂等键；超时任务关闭线程；审计日志带 trace_id。',
        solution:
          '不要把审批状态只放在内存或前端；thread_id 必须与业务单号绑定；过期后恢复要返回明确的业务错误，而不是静默新建线程。'
      },
      {
        id: 's4-4-e5',
        level: '改造',
        question:
          '用 `getStateHistory` 找到 approval 暂停前的检查点，用 `updateState` 把 `approved` 改成 false，再从新 config 继续跑；解释为什么必须用返回的新 config。',
        hint: '`for await` 消费历史；调用 `updateState(target, { approved: false }, "approval")`，再对比返回的 checkpoint_id 与原快照。',
        answer:
          '传 `asNode: "approval"` 后新分支的 `next` 为空，图按 `approved=false` 直接收口；不传 `asNode` 会从 approval 入口重跑并再次暂停。旧 config 仍指向原检查点，必须用返回的新 config。',
        solution:
          '中断图的历史里，「approval 暂停前」就是那条 `next=["approval"]` 的快照，没有更干净的独立快照；Replay 会重跑后续节点，副作用要幂等。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'HITL 怎么实现？',
        'Checkpointer 保存暂停现场；`interrupt()` 暂停并暴露 payload；`Command({ resume })` 用同一个 thread_id 恢复。'
      ],
      [
        '断点恢复的原理是什么？',
        '每个节点边界写 State 快照；恢复时按 thread_id 找到最近 checkpoint，从该节点继续，节点会从头重跑。'
      ],
      [
        '为什么 interrupt 前不能放副作用？',
        '恢复时节点整体重跑，interrupt 之前的代码会再次执行；副作用必须幂等或移到 interrupt 之后。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：MemorySaver 能上生产吗？',
    text: '不能用于跨进程审批。进程重启、多实例、滚动发布都会丢现场；生产要换 PostgresSaver 等持久化实现，并配套建表、TTL、清理与权限。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangGraph Interrupts',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/interrupts',
        note: 'interrupt 与 Command resume'
      },
      {
        label: 'LangGraph Persistence',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/persistence',
        note: 'Checkpointer、thread_id 与快照'
      },
      {
        label: 'LangGraph Subgraphs',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-subgraphs',
        note: '子图与 checkpointer 模式'
      },
      {
        label: 'LangChain HITL Middleware',
        href: 'https://docs.langchain.com/oss/javascript/langchain/middleware/built-in#human-in-the-loop',
        note: 'createAgent 层的审批配置'
      }
    ]
  }
]
