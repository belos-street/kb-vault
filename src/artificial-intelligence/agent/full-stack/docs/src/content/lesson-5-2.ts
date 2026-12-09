import type { Block } from '../data/types.ts'

export const lesson52: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**任务分解**。5.1 已经选定「主管 + 并行子图」，但主管只给出了任务清单。这一篇把「一次请求拆成 N 个子任务、同时跑完、再合并成一份结果」这件事讲透：`Send` 怎么扇出、私有 state 怎么传、reducer 怎么汇总、顺序与冲突怎么收。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: 'Send 只负责分发，不负责汇总',
    text: '条件边返回 `Send[]` 时，运行时按数组长度创建任务，同一 superstep 并行执行。每个 `Send` 把 args 交给目标节点，**不会**自动写回主 State；汇总必须靠 reducer 或一个 reduce 节点。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-04 && bun install` 已执行',
      '`bun run demo` 10 个 PASS；本篇重点看第 3 个（私有 state）、第 4 个（完成顺序）与第 5 个（last-value 冲突）',
      '`state-reducer` 实验台能切换字段的 append / replace，并点「并行写入」观察冲突',
      '时间预算：正文约 43 分钟，demo 与 5 道练习约 47 分钟'
    ]
  },
  { kind: 'h2', text: '五个机制，按执行顺序学' },
  {
    kind: 'list',
    ordered: true,
    items: [
      '**扇出**：条件边返回 `Send[]`，数组长度就是并行任务数，运行时才确定。',
      '**私有 state**：每个 `Send` 的 args 只对目标节点可见，主 State 不会被自动写入。',
      '**目标注册**：被 `Send` 指向的节点必须在 compile 前注册；条件边第三个参数是候选目标列表，参与可达性分析（漏写会报 `UnreachableNodeError`），也是渲染这条分支的依据。',
      '**汇总**：接收汇总的字段必须有 reducer；多个任务写同一个 last-value 字段会抛 `InvalidUpdateError`。',
      '**顺序**：结果顺序不等于完成顺序；要稳定顺序，就在 reduce 节点里按 index 排序。'
    ]
  },
  {
    kind: 'p',
    text: '任务 Schema 只放三样东西：唯一 `id`（幂等与去重）、可枚举的 `metric`（让工具不必再理解自然语言）、给工具与日志看的 `question`。不要把整段对话塞进任务字段——那既是上下文膨胀的开始，也是并行任务互相污染的入口。'
  },
  {
    kind: 'code',
    title: '扇出函数：只做分解，不做重活',
    lang: 'ts',
    code: String.raw`function fanOut(state: typeof TeamState.State) {
  return state.tasks.map(
    (task, index) => new Send('analyst', { task, index })
  )
}

graph.addConditionalEdges('plan', fanOut, ['analyst'])`,
    caption:
      '路由函数是转发器：读 `tasks`、拼 `Send`、返回数组。任务数由数据决定，路由本身不做模型调用，也不查库。'
  },
  {
    kind: 'diagram',
    title: '一次 map-reduce：plan → Send ×3 → reduce',
    caption:
      '三个 worker 在同一个 superstep 并行执行；reduce 要等全部任务结束才跑一次，它读到的是 reducer 汇总后的数组。',
    width: 920,
    height: 340,
    groups: [
      {
        label: '并行 superstep（顺序不保证）',
        x: 220,
        y: 26,
        w: 400,
        h: 292,
        tone: 'amber'
      }
    ],
    nodes: [
      {
        id: 'plan',
        label: 'plan',
        sub: '读 tasks',
        x: 40,
        y: 140,
        w: 120,
        h: 56,
        tone: 'accent'
      },
      {
        id: 'w1',
        label: 'analyst',
        sub: 't1：延迟 30ms',
        x: 250,
        y: 48,
        w: 150,
        h: 52,
        tone: 'violet'
      },
      {
        id: 'w2',
        label: 'analyst',
        sub: 't2：延迟 0ms',
        x: 250,
        y: 138,
        w: 150,
        h: 52,
        tone: 'violet'
      },
      {
        id: 'w3',
        label: 'analyst',
        sub: 't3：延迟 10ms',
        x: 250,
        y: 228,
        w: 150,
        h: 52,
        tone: 'violet'
      },
      {
        id: 'findings',
        label: 'findings',
        sub: 'reducer channel（非节点）',
        x: 444,
        y: 138,
        w: 154,
        h: 52,
        tone: 'amber',
        mono: true
      },
      {
        id: 'reduce',
        label: 'reduce',
        sub: '按 index 排序',
        x: 650,
        y: 138,
        w: 130,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'end',
        label: 'END',
        x: 820,
        y: 138,
        w: 70,
        h: 52,
        mono: true,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'plan', to: 'w1', label: 'Send(t1)' },
      { from: 'plan', to: 'w2', label: 'Send(t2)' },
      { from: 'plan', to: 'w3', label: 'Send(t3)' },
      { from: 'w1', to: 'findings' },
      { from: 'w2', to: 'findings' },
      { from: 'w3', to: 'findings' },
      { from: 'findings', to: 'reduce' },
      { from: 'reduce', to: 'end' }
    ]
  },
  { kind: 'h2', text: '主 State 与私有 state 的边界' },
  {
    kind: 'p',
    text: '`Send` 的 args 是一个独立输入对象，不是主 State 的切片。worker 读不到主 State 的其他字段；它返回的字段仍然要经过主 State 的 channel 才能落地。'
  },
  {
    kind: 'code',
    title: '私有输入与 reducer 汇总',
    lang: 'ts',
    code: String.raw`// Worker 的输入：只有 Send 带过去的字段
async function analyst(input: { task: Task; index: number }) {
  const attempt = (attempts[input.task.id] ?? 0) + 1
  if (attempt <= (failures[input.task.id] ?? 0)) {
    throw new Error('数据源抖动')
  }
  return { findings: runMetric(input.task, input.index) }
}

// 汇总通道：每个 worker 返回一条，reducer 负责追加
const TeamState = new StateSchema({
  tasks: z.array(TaskSchema).default(() => []),
  findings: new ReducedValue(z.array(FindingSchema).default(() => []), {
    inputSchema: FindingSchema,
    reducer: (current, next) => [...current, next]
  }),
  ordered: z.array(FindingSchema).default(() => [])
})`,
    caption:
      '`ReducedValue` 的 `inputSchema` 决定 worker 能返回什么：返回单条 Finding，reducer 追加；返回数组会直接触发校验错误。要一次写多条，把 `inputSchema` 声明成数组并在 reducer 里展开。'
  },
  {
    kind: 'table',
    head: ['维度', '主 State', '`Send` 私有 state'],
    rows: [
      ['谁能看见', '所有节点（按 schema 声明）', '只有目标节点'],
      [
        '写入方式',
        '节点返回字段，经 channel / reducer 落地',
        '不自动写回主 State'
      ],
      ['生命周期', '整条 thread，可持久化', '单次任务'],
      ['适合放什么', '任务清单、汇总结果、轨迹', '子任务、序号、必要背景'],
      [
        '放错的后果',
        '上下文膨胀、互相污染',
        'worker 读不到依赖，拿到 `undefined`'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '两个最常见的静默错误',
    text: '一是 worker 里读 `state.question`：类型上不报错时拿到的是 `undefined`，任务会带着空背景跑完。二是漏写 reducer：多个 worker 写同一字段，运行时才抛 `InvalidUpdateError`，单任务测试发现不了。'
  },
  { kind: 'h2', text: '汇总：reducer 还是 reduce 节点' },
  {
    kind: 'p',
    text: '两者不是替代关系。reducer 负责「收得住」，reduce 节点负责「收得整齐」。'
  },
  {
    kind: 'table',
    head: ['方案', '在哪', '解决什么', '不解决什么'],
    rows: [
      [
        'reducer',
        'State 字段定义',
        '并行写入不冲突；结果自动累积',
        '顺序、去重、二次计算'
      ],
      [
        'reduce 节点',
        '图里的一个节点',
        '排序、合并、算总数、裁决冲突',
        '并行写入本身（仍要 reducer 接住）'
      ],
      [
        '`Overwrite`',
        '节点返回值',
        '绕过 reducer 直接替换整段结果',
        '并行场景会冲突，只适合单写者'
      ]
    ]
  },
  {
    kind: 'code',
    title: 'reduce 节点：按任务序号排序',
    lang: 'ts',
    code: String.raw`.addNode('reduce', async (state) => {
  // 完成顺序不等于任务顺序：按 index 排序，结果才可复现
  const ordered = [...state.findings].sort((a, b) => a.index - b.index)
  return { ordered }
})`,
    caption:
      '`findings` 保留完成顺序，`ordered` 是稳定的交付顺序。下游只读 `ordered`，测试才能不受调度影响。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '实测：并行写 last-value 字段',
    text: '两个 worker 同时返回 `{ answer }` 时，运行时报 `InvalidUpdateError: Invalid update for channel "answer" with values [...]`。这是 compile 期发现不了的错误，只有真的并行跑一次才会暴露——所以并行图必须有一条「多任务」的断言。'
  },
  { kind: 'h2', text: '上下文传递：给什么、不给什么' },
  {
    kind: 'table',
    head: ['内容', '传不传', '理由'],
    rows: [
      ['子任务与序号', '必传', 'worker 要知道查什么、结果排第几'],
      ['两三条必要背景', '按需传', '压缩后的业务约束，避免 worker 反问'],
      ['完整对话历史', '不传', '成本按 worker 数翻倍，且引入无关上下文'],
      ['其他任务的结果', '不传', '会产生顺序依赖，破坏并行'],
      ['预算 / 超时', '随任务传', '单任务可设 per-task `timeout`，见 5.3']
    ]
  },
  {
    kind: 'code',
    title: '子图契约：只接 tasks，只交回 ordered',
    lang: 'ts',
    code: String.raw`new StateGraph({
  state: TeamState,
  input: new StateSchema({ tasks: z.array(TaskSchema) }),
  output: new StateSchema({ ordered: z.array(FindingSchema) })
})`,
    caption:
      '不收窄 `input`，父图的同名字段会被当成子图输入，数组型 reducer 字段还会直接触发校验错误；不收窄 `output`，子图的内部字段会全部交回父图。'
  },
  { kind: 'h2', text: '冲突处理：四种常见情况' },
  {
    kind: 'table',
    head: ['冲突', '表现', '处理'],
    rows: [
      [
        '同一任务被重复分派',
        '汇总里出现两条同 taskId',
        '任务带幂等键；reduce 按 taskId 去重并保留最新'
      ],
      [
        '部分任务失败',
        '缺一条结果，收口信息不全',
        'errorHandler 写降级结果（5.3），不要整图抛错'
      ],
      [
        '结果互相矛盾',
        '两个指标口径不一致',
        '保留来源字段，让收口节点裁决或标注「口径待确认」'
      ],
      [
        '任务数为 0',
        '扇出空数组，图停在 plan',
        '路由直接返回收口节点，不要返回空 `Send[]`'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '路由函数里不要做重活',
    text: '扇出函数只做「读 tasks → 拼 Send」。需要模型再拆一层、需要查库补参数，都放进上游节点；路由里调模型会让一次失败拖垮整批任务，也无法单独重试。'
  },
  { kind: 'demo', id: 'state-reducer' },
  {
    kind: 'p',
    text: '在实验台里把某个字段切成 `replace` / `overwrite`，再点「并行写入」：两次更新会互相覆盖，实验台直接报冲突。改回不冲突的选项（列表字段用 `append`，计数字段用 `sum`）后，同样的两次写入变成追加或累加——这正是 `findings` 能接住 N 个 worker 的原因。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 3 个 PASS：3 个 worker 打印的 key 都是 `index,task`',
      '第 4 个 PASS：两组不同延迟下，`ordered` 都是 `t1,t2,t3`',
      '第 5 个 PASS：两个 worker 写同一 last-value 字段，抛 `InvalidUpdateError`',
      '能说出 `Send` args 与主 State 的三条边界：可见性、写入方式、生命周期',
      '能解释为什么 `findings` 用 reducer、`ordered` 用 reduce 节点',
      '能给出「任务数为 0」与「部分失败」两条收口路径'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一个可复用的 map-reduce 骨架：扇出函数、私有 state、reducer 汇总、排序节点，以及一张上下文传递清单。下一篇 5.3 处理这套骨架最脆弱的部分——当某个 worker 超时、限流或永久失败时，图还能不能交付。'
  },
  {
    kind: 'exercise',
    title: '5.2 练习：把扇出与聚合跑对',
    items: [
      {
        id: 's5-2-e1',
        level: '基础',
        question:
          '把主管的计划上限从 3 条放宽到 5 条，确认 worker 调用 5 次、`ordered` 有 5 条。',
        hint: '两处都要改：`PLAN_PROMPT` 里的「1-3 个」与 `PlanSchema` 的 `max(3)`；只改输入数据会被 Zod 拦下。',
        answer:
          '两处上限都改成 5 后，5 条任务对应 5 次 worker 调用，reducer 汇总 5 条；只改输入会抛 `too_big` 校验错误。',
        solution:
          '`PlanSchema` 是主管输出的契约，不是数据本身；放宽上限时 prompt 与 schema 必须同步，否则模型按旧 prompt 产出、schema 按旧上限校验。'
      },
      {
        id: 's5-2-e2',
        level: '改造',
        question:
          '给 worker 加一个 per-task `timeout`，让某个慢任务单独超时，其他任务不受影响。',
        hint: '`new Send` 的第三个参数传 `{ timeout: { runTimeout: 20 } }`。',
        answer:
          '慢任务抛 `NodeTimeoutError`，其余任务正常返回；慢任务若配了 errorHandler 则走降级。',
        solution:
          'per-task timeout 只覆盖目标节点本身；节点内部再调用的工具超时要在工具层另设。'
      },
      {
        id: 's5-2-e3',
        level: '排障',
        question:
          'worker 里 `state.question` 是 `undefined`，但类型检查通过。解释原因并给出两种修法。',
        hint: '`Send` 的 args 就是 worker 的全部输入。',
        answer:
          'worker 拿到的是私有 state，不包含主 State 的 `question`。修法：把必要背景放进 `Send` args，或让 worker 通过显式参数接收。',
        solution:
          '不要用 `as any` 绕过；把 worker 的输入类型收窄成 `{ task, index }`，让类型系统提前拦住这类读取。'
      },
      {
        id: 's5-2-e4',
        level: '设计',
        question:
          '设计一次「20 个指标并行查询」的扇出：如何限制并发、如何保证顺序、如何处理重复 taskId？',
        hint: '从 `Send` 数量、并发控制、reduce 去重三个层面写。',
        answer:
          '按批扇出或在外层限流；worker 带 index；reduce 按 index 排序、按 taskId 去重；失败任务走降级占位。',
        solution:
          '一次 `Send` 20 个任务不等于 20 个并发连接；真实并发由模型与数据源决定，需要在工具层加信号量或队列。'
      },
      {
        id: 's5-2-e5',
        level: '排障',
        question:
          '并行图跑起来报 `InvalidUpdateError`，但单任务测试正常。给出定位步骤。',
        hint: '看报错里的 channel 名，再看哪些 worker 同时写了它。',
        answer:
          '报错会指出 channel 与多个值；找到写该字段的所有节点，给字段加 reducer 或改成各自私有的 key。',
        solution:
          '单任务时只有一个写入者，last-value 不会冲突；这类错误必须用「多任务」用例覆盖，属于并行图的最小回归集。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        '子 Agent 之间怎么传上下文？',
        '`Send` 的 args 作为私有 state 只传给目标节点；必要背景压缩后随任务传，完整对话不传。'
      ],
      [
        '多个子任务的结果怎么汇总？',
        '汇总字段必须有 reducer 接住并行写入；顺序与去重放在 reduce 节点，不在 reducer 里做。'
      ],
      [
        '`Send` 和普通并行边有什么区别？',
        '多条出边是编译期固定的并行；`Send[]` 的任务数由运行时数据决定。'
      ],
      [
        '为什么并行图容易出 `InvalidUpdateError`？',
        '多个任务写同一个 last-value 字段；单任务时只有一个写入者，所以测试发现不了。'
      ],
      [
        'ReAct 与 Plan-and-Execute 怎么选？',
        'ReAct 边走边想，适合步数少、反馈即时的任务；Plan-and-Execute 先出计划再执行，主管分派就是它的多 Agent 版本。计划质量决定上限，需要评估与重规划。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：`Send` 能替代子图吗？',
    text: '不能。`Send` 只做一次分发，没有内部状态与阶段；子图有完整的 State、边与收口节点，可以被父图当节点复用。任务需要多步协作用子图，一步查询用 `Send`。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangGraph Send',
        href: 'https://reference.langchain.com/javascript/langchain-langgraph/index/Send',
        note: 'Send 的签名与 per-task timeout'
      },
      {
        label: 'LangGraph Map-Reduce',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-graph-api#map-reduce-and-the-send-api',
        note: 'Send 扇出与汇总'
      },
      {
        label: 'LangGraph Subgraphs',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-subgraphs',
        note: '子图 input / output 契约'
      }
    ]
  }
]
