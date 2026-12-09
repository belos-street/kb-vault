import type { Block } from '../data/types.ts'

export const lesson51: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**多 Agent 拓扑**。前四章的图都是「一个模型 + 一组工具」，节点与边已经够用；这一篇不引入新 API，只回答一个问题——**谁来决定下一步**。业务载体换成项目 04 数据分析助手：主管拆任务，专家查数，可视化节点出图，最后统一收口。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '多 Agent 是拓扑选择，不是 API',
    text: 'LangGraph 没有 `MultiAgent` 类。你写的仍然是 `addNode` 与 `addEdge`，变的是节点里装的是「专家」、边上流动的是「任务」。所以选型不是选库，而是选「控制权放在谁手里、上下文切多细、失败面放大几倍」。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-04 && bun install` 已执行',
      '`bun run demo` 10 个 PASS；本篇重点看第 1 个（单任务走专家）、第 2 个（多任务进子图）与第 3 个（私有 state 隔离）',
      '`graph-anatomy` 实验台能删掉回流边，用来看「单 Agent 的最小拓扑」',
      '时间预算：正文约 40 分钟，demo 与 5 道练习约 50 分钟'
    ]
  },
  { kind: 'h2', text: '先看六种设计模式' },
  {
    kind: 'p',
    text: '多 Agent 不是一种新的工作流模式，而是已有模式的组合。先把五种工作流与 Agent 循环映射到 LangGraph 的写法上，再决定要不要拆 Agent。'
  },
  {
    kind: 'table',
    head: ['模式', '图写法', '我们哪篇'],
    rows: [
      ['Prompt Chaining', '顺序边：前一步输出是后一步输入', '4.1'],
      ['Routing', '条件边 / `Command` 按分类分流', '4.3'],
      [
        'Parallelization',
        '一个节点多条出边，或 `Send[]` 动态扇出',
        '4.4 / 5.2'
      ],
      ['Orchestrator-worker', '主管节点 + `Send` 分发 + reducer 汇总', '5.2'],
      [
        'Evaluator-optimizer',
        '生成 → 评估 → 未通过回到生成，必须有 `recursionLimit`',
        '7.1'
      ],
      ['Agent 循环', '模型决定是否调工具，工具结果回填', '1.4 / 2.1']
    ]
  },
  {
    kind: 'p',
    text: '这张表要读出三件事。第一是**动态性**：Chaining 与 Routing 的路径在编译期就固定了，`Send` 扇出与 evaluator 循环要到运行时才知道走几次。第二是**最小能力**：每种模式只依赖 LangGraph 的一两个机制，缺了那个机制，模式就退化成固定流水线。'
  },
  {
    kind: 'table',
    head: ['模式', '最少用到的能力', '缺了会怎样'],
    rows: [
      ['Prompt Chaining', '普通边', '前一步结果传不下去'],
      ['Routing', '条件边或 `Command`', '所有请求走同一条路'],
      ['Parallelization', '多条出边或 `Send[]`', '串行执行，延迟叠加'],
      ['Orchestrator-worker', '`Send` + reducer', '任务发得出去，结果收不回来'],
      [
        'Evaluator-optimizer',
        '条件边 + `recursionLimit`',
        '评分不过就无限重写'
      ],
      ['Agent 循环', '条件边 + 工具节点', '模型只能回答一次']
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '第三件事：什么时候不该用多 Agent',
    text: '三个红灯：单 Agent 加几个工具就能覆盖；上下文不需要隔离（所有专家都在读同一份对话）；团队没有 trace 与节点级排障能力。命中任意两条，多 Agent 只会把一次失败拆成三段难查的失败。'
  },
  { kind: 'h2', text: '三种拓扑：谁决定下一步' },
  {
    kind: 'p',
    text: '工程上常见的多 Agent 拓扑只有三种。它们的差别不在节点数量，而在「控制权在谁手里」与「上下文切多细」。'
  },
  {
    kind: 'table',
    head: ['拓扑', '谁决定下一步', '上下文', '主要代价', '适合'],
    rows: [
      [
        'Supervisor（hub-and-spoke）',
        '一个主管节点循环分派',
        '专家只拿到任务',
        '主管是单点，多一次模型调用',
        '专家可枚举、任务类型清晰'
      ],
      [
        'Hierarchical',
        '主管 → 子主管 → worker',
        '逐层收窄',
        '层数越多越难调',
        '任务域多，需要分团队'
      ],
      [
        'Peer-to-Peer（handoff）',
        '当前专家把控制权交给下一个',
        '共享对话或显式交接',
        '回路难收敛',
        '角色会互相转交：客服 → 技术 → 账单'
      ]
    ]
  },
  {
    kind: 'diagram',
    title: '三种拓扑并排看：控制权在哪，回路在哪',
    caption:
      '实线是分派，虚线是「专家做完回到主管」的回路；Hierarchical 的回路只发生在层内（图中省略），Peer-to-Peer 的转交本身就可能成环。项目 04 用第一种，并把并行专家收进子图。',
    width: 920,
    height: 340,
    groups: [
      {
        label: 'Supervisor（主管分派）',
        x: 10,
        y: 20,
        w: 290,
        h: 300,
        tone: 'accent'
      },
      {
        label: 'Hierarchical（分层主管）',
        x: 315,
        y: 20,
        w: 290,
        h: 300
      },
      {
        label: 'Peer-to-Peer（直接转交）',
        x: 620,
        y: 20,
        w: 290,
        h: 300
      }
    ],
    nodes: [
      {
        id: 'a1',
        label: 'supervisor',
        sub: '决定下一个',
        x: 95,
        y: 60,
        w: 120,
        h: 50,
        tone: 'accent'
      },
      {
        id: 'a2',
        label: 'sqlAgent',
        x: 35,
        y: 165,
        w: 110,
        h: 50,
        tone: 'blue'
      },
      {
        id: 'a3',
        label: 'analysisTeam',
        x: 165,
        y: 165,
        w: 110,
        h: 50,
        tone: 'violet'
      },
      {
        id: 'a4',
        label: 'synthesize',
        sub: '收口',
        x: 95,
        y: 255,
        w: 120,
        h: 48,
        tone: 'amber'
      },
      {
        id: 'b1',
        label: '主管',
        sub: '分域',
        x: 395,
        y: 60,
        w: 130,
        h: 50,
        tone: 'accent'
      },
      {
        id: 'b2',
        label: '子主管 A',
        x: 340,
        y: 160,
        w: 110,
        h: 48,
        tone: 'violet'
      },
      {
        id: 'b3',
        label: '子主管 B',
        x: 460,
        y: 160,
        w: 110,
        h: 48,
        tone: 'violet'
      },
      {
        id: 'b4',
        label: 'worker',
        x: 340,
        y: 245,
        w: 100,
        h: 46,
        tone: 'blue'
      },
      {
        id: 'b5',
        label: 'worker',
        x: 455,
        y: 245,
        w: 100,
        h: 46,
        tone: 'blue'
      },
      {
        id: 'c1',
        label: '客服',
        x: 640,
        y: 90,
        w: 100,
        h: 48,
        tone: 'blue'
      },
      {
        id: 'c2',
        label: '技术',
        x: 780,
        y: 90,
        w: 100,
        h: 48,
        tone: 'blue'
      },
      {
        id: 'c3',
        label: '账单',
        x: 710,
        y: 190,
        w: 100,
        h: 48,
        tone: 'violet'
      },
      {
        id: 'c4',
        label: 'END',
        x: 720,
        y: 270,
        w: 80,
        h: 42,
        mono: true,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'a1', to: 'a2', label: '1 个任务' },
      { from: 'a1', to: 'a3', label: '多个任务' },
      { from: 'a2', to: 'a1', dashed: true, bend: -50 },
      { from: 'a3', to: 'a1', dashed: true, bend: 50 },
      { from: 'a2', to: 'a4' },
      { from: 'a3', to: 'a4' },
      { from: 'b1', to: 'b2' },
      { from: 'b1', to: 'b3' },
      { from: 'b2', to: 'b4' },
      { from: 'b3', to: 'b5' },
      { from: 'c1', to: 'c2', label: 'handoff' },
      { from: 'c2', to: 'c3', label: 'handoff' },
      { from: 'c3', to: 'c4' }
    ]
  },
  {
    kind: 'p',
    text: '主管节点用 `Command` 同时写 State 与跳转；拓扑不是写死的，而是由任务数在运行时选出三条路径：0 个任务收口、1 个任务走专家、多个任务并行。'
  },
  {
    kind: 'code',
    title: 'src/graph.ts：主管分派',
    lang: 'ts',
    code: String.raw`function createSupervisor(model: ModelLike) {
  return async (state: AssistantStateValue) => {
    const response = await model.invoke([
      new SystemMessage(PLAN_PROMPT),
      new HumanMessage(state.question)
    ])
    const tasks = parsePlan(response.content)

    // 拓扑由运行时数据量决定：0 个任务直接收口，1 个走专家，多个走并行子图
    const goto =
      tasks.length === 0
        ? 'synthesize'
        : tasks.length === 1
          ? 'sqlAgent'
          : 'analysisTeam'

    return new Command({ update: { tasks, events: 'supervisor' }, goto })
  }
}

graph.addNode('supervisor', createSupervisor(model), {
  // ends 参与 compile 期可达性分析：只由 Command 跳转的目标必须列进来
  ends: ['sqlAgent', 'analysisTeam', 'synthesize']
})`,
    caption:
      '主管只做两件事：拆任务、选下一个节点。它不查数、不画图；把业务塞进主管，它就会变成第二个全能 Agent。`ends` 只做可达性分析，不校验运行时返回的节点名。'
  },
  {
    kind: 'p',
    text: '并行子图是「图当节点」：父图只看见 `analysisTeam` 一个节点，子图内部才有多专家。子图节点能读到哪些字段，由子图自己的 State 决定；`input` / `output` 决定父图能传进来什么、子图能交回什么。'
  },
  {
    kind: 'code',
    title: '子图当节点：只接 tasks，只交回 ordered',
    lang: 'ts',
    code: String.raw`const team = new StateGraph({
  state: TeamState,   // tasks / findings / ordered
  input: TeamInput,   // 只接 tasks
  output: TeamOutput  // 只交回 ordered
})
  .addNode('plan', async () => ({}))
  .addNode('analyst', analyst)
  .addNode('reduce', async (state) => ({
    ordered: [...state.findings].sort((a, b) => a.index - b.index)
  }))
  .addEdge(START, 'plan')
  .addConditionalEdges('plan', fanOut, ['analyst'])
  .addEdge('analyst', 'reduce')
  .addEdge('reduce', END)
  .compile()

graph.addNode('analysisTeam', team)`,
    caption:
      '不写 `output` 时，子图的全部 State 都会交回父图，父图会被动接收一堆内部字段；收窄后只交回 `ordered`，父子契约才清晰。'
  },
  { kind: 'h2', text: '上下文隔离：专家该看到什么' },
  {
    kind: 'p',
    text: '多 Agent 最容易犯的错，是把整段对话复制给每个专家。上下文越大，专家越容易被无关信息带偏，成本也按专家数翻倍。LangGraph 的隔离手段很直接：`Send` 的第二个参数就是专家的全部输入。'
  },
  {
    kind: 'code',
    title: '私有 state：专家只看任务',
    lang: 'ts',
    code: String.raw`.addConditionalEdges(
  'plan',
  (state) =>
    state.tasks.map((task, index) => new Send('analyst', { task, index })),
  ['analyst']
)`,
    caption:
      '`analyst` 读到的 State 只有 `task` 与 `index`；主 State 的 `question`、其他任务、父图轨迹都不可见。demo 第 3 条断言打印的就是这两个 key。'
  },
  {
    kind: 'table',
    head: ['上下文', '放哪', '谁能看见', '典型错误'],
    rows: [
      ['用户原始问题', '父 State', '主管、收口节点', '塞给每个专家，成本翻倍'],
      [
        '子任务与序号',
        '`Send` args',
        '单个 worker',
        'worker 回头读主 State，耦合'
      ],
      ['子任务结果', 'reducer 字段', '汇总节点', 'worker 互相读结果，顺序依赖'],
      ['跨会话偏好', 'Store（9.4）', '按需读取', '放进 State，线程越跑越大']
    ]
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '隔离不是越多越好',
    text: '专家确实需要背景时，把「必要背景」压成两三条字段随任务一起传，而不是把整段历史打开。判断标准：这个字段变了，当前任务要不要重跑？不需要就不传。'
  },
  { kind: 'h2', text: '选型：先问四个问题' },
  {
    kind: 'list',
    ordered: true,
    items: [
      '**上下文要不要隔离**：隔离才需要独立节点与私有 state，否则单图多节点就够。',
      '**子任务能不能并行**：能并行才值得拆 worker；串行拆只会多一次模型调用。',
      '**是否需要独立权限 / 模型 / 工具集**：专家要不同权限或不同模型时，拆分才有收益。',
      '**团队能不能调**：没有 trace、没有节点级日志，多 Agent 的故障定位成本会超过收益。'
    ]
  },
  {
    kind: 'table',
    head: ['现状', '首选', '不要做什么'],
    rows: [
      [
        '工具不超过 10 个、单轮能答',
        '单 Agent + 工具',
        '为了「架构好看」先拆三个 Agent'
      ],
      ['步骤固定、需要并行', '单图多节点 / `Send`', '引入主管再分派一次'],
      ['任务类型可枚举、要不同工具集', 'Supervisor', '让一个 Agent 挂全部工具'],
      ['任务域多、需要分团队维护', 'Hierarchical', '一层主管管十个专家']
    ]
  },
  { kind: 'demo', id: 'graph-anatomy' },
  {
    kind: 'p',
    text: '在实验台里「删掉 `tools → agent` 回流边」：环断掉后，图退化成一条顺序流水线，`tools` 之后没有下一跳。多 Agent 的第一步也是这件事——先把节点与边画清，再决定控制权交给谁；不同的是，主管会用自己的出口替换掉那条固定回流边。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 1 个 PASS：单任务时 `events=supervisor → sqlAgent → visualize → synthesize`',
      '第 2 个 PASS：多任务时主管把 3 个任务交给 `analysisTeam`，worker 调用 3 次',
      '第 3 个 PASS：worker 打印的 key 只有 `index,task`，看不到 `question`',
      '能对任一拓扑画出节点与边，并说出它靠哪几个能力实现（边 / `Send` / reducer / 子图 / 中断）',
      '能给出一个「不该用多 Agent」的反例，并说明单 Agent 怎么改',
      '能解释 Supervisor 与 Router 的区别：一个循环分派，一个一次性分流'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一张六模式对照表、一张三拓扑取舍表、一个「主管 + 专家 + 并行子图」的可运行骨架，以及一条选型纪律：先用单 Agent 跑到痛，再拆拓扑。下一篇 5.2 钻进主管背后那件事——任务怎么拆、上下文怎么传、结果怎么合。'
  },
  {
    kind: 'exercise',
    title: '5.1 练习：把拓扑画对',
    items: [
      {
        id: 's5-1-e1',
        level: '基础',
        question:
          '把「0 个任务」的分支删掉（让空计划也走 `sqlAgent`），跑一次不需要查数的问题，观察多走了哪些节点；再把分支补回。',
        hint: '空计划时 `tasks` 为空数组，`sqlAgent` 返回空 update，但 `visualize` 与 `synthesize` 仍会执行。',
        answer:
          '删掉分支后 `events` 为 supervisor → sqlAgent → visualize → synthesize；补回后只有 supervisor → synthesize。',
        solution:
          '这条分支的价值是省掉无意义的专家与出图调用。`ends` 里补 `synthesize` 是为了显式声明；本例中它还有静态边可达，所以不写也不会报 `UnreachableNodeError`。'
      },
      {
        id: 's5-1-e2',
        level: '改造',
        question:
          '把 `sqlAgent` 改成独立子图：子图 State 只有 `task` 与 `result`，父图的 `question` 不应出现在子图里。写一条断言证明它看不到。',
        hint: '父图先加一个 `task` 字段（主管写入）；子图 `input` 只声明 `task`；节点里打印 `Object.keys(state)` 与 `state.question`。',
        answer:
          '子图节点拿到的是子图 State 的字段（`task`、`result`），`state.question` 为 `undefined`；断言 `state.question === undefined`，不要断言 key 只有 `task`。',
        solution:
          '可见字段由子图自己的 State 声明决定，不是 `input` 收窄；`input` 负责过滤父图传进来的字段，避免同名冲突或数组型 reducer 触发校验错误。'
      },
      {
        id: 's5-1-e3',
        level: '排障',
        question:
          '主管永远只分派给 `sqlAgent`，即使模型给出了 3 个任务。列出三种原因与排查顺序。',
        hint: '从计划解析、路由条件、`ends` 声明三个方向查。',
        answer:
          '计划解析把数组截成 1 条；`goto` 条件写反；`analysisTeam` 没注册或没写进 `ends`。',
        solution:
          '先打印 `parsePlan` 的返回值，再看 `goto` 的取值，最后检查 `addNode` 与 `ends`；顺序从数据到路由。'
      },
      {
        id: 's5-1-e4',
        level: '设计',
        question:
          '给「客服 Agent + 知识库」设计拓扑：哪些场景用 Supervisor，哪些用 handoff，并画出节点与边。',
        hint: '按「是否需要不同权限 / 是否要跨轮转交」两个维度分。',
        answer:
          '退款审批与检索查询用 Supervisor：主管分派，专家各自只读自己的数据；售前转售后这类会话转交用 handoff，并限制最大转交次数。',
        solution:
          '别把 handoff 做成全连接；每条 handoff 边都要有次数上限与退出条件，否则两个专家会互相踢皮球。'
      },
      {
        id: 's5-1-e5',
        level: '设计',
        question:
          '选一个你现在用单 Agent 的场景，写出「不该拆」的三条理由，并给出单 Agent 的改进方案。',
        hint: '从上下文是否需隔离、子任务是否并行、团队能否调三个维度写。',
        answer:
          '例如 FAQ 客服：上下文是同一段对话；查询串行即可；拆开只会多一次分派调用。改进方案是工具分组 + 路由提示词 + 工具结果裁剪。',
        solution:
          '拆分的收益必须能量化：延迟、成本、可维护性至少一项变好；只是「看起来更架构」不算收益。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        '多 Agent 有哪些拓扑？',
        'Supervisor 主管循环分派、Hierarchical 主管下再分层、Peer-to-Peer 专家直接 handoff；都是节点与边，区别是谁决定下一步。'
      ],
      [
        '多 Agent 的上下文怎么隔离？',
        '`Send` 的 args 作为私有 state 只对目标节点可见；子图用 input / output 收窄，父图字段不会漏进子图。'
      ],
      [
        '什么时候不该用多 Agent？',
        '单 Agent 加工具够用、上下文不需要隔离、团队没有节点级排障能力；命中两条就先用单 Agent。'
      ],
      [
        '多 Agent 的失败面为什么更大？',
        '每次分派多一次模型调用与一次序列化边界，N 个专家就是 N 个超时、重试与权限点；定位还要跨节点。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：Supervisor 和 Router 有什么区别？',
    text: 'Router 是一次性分流：分类完就把控制权交出去，不再回来。Supervisor 是循环：分派 → 收结果 → 再决定下一个节点，直到自己判断可以收口。所以 Supervisor 必须写退出条件，Router 不需要。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangGraph Multi-agent',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/multi-agent',
        note: '多 Agent 拓扑与实现方式'
      },
      {
        label: 'LangGraph Subgraphs',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-subgraphs',
        note: '子图当节点与状态对接'
      },
      {
        label: 'LangGraph Command',
        href: 'https://reference.langchain.com/javascript/langchain-langgraph/index/Command',
        note: 'update / goto / ends'
      },
      {
        label: 'Anthropic: Building Effective Agents',
        href: 'https://www.anthropic.com/engineering/building-effective-agents',
        note: '五种工作流模式与 Agent 的边界'
      }
    ]
  }
]
