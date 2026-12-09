import type { Block } from '../data/types.ts'

export const lesson53: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**容错**。5.2 的并行子图一次会发出 N 个任务，每个任务都可能超时、被限流或永久失败。这一篇把「失败时图还能不能交付」补齐：`retryPolicy`、`timeout`、`errorHandler`、Fallback 模型链，以及怎么用 trace 定位到具体节点。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '重试、超时、降级是三件事',
    text: '重试解决「这一次不行，下一次可能行」；超时解决「这一次可能永远不行」；降级解决「重试也没用，但业务还得有结果」。三者顺序固定：超时 / 异常 → 重试 → errorHandler → 抛出。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-04 && bun install` 已执行',
      '`bun run demo` 10 个 PASS；本篇重点看第 6 个（重试）、第 7 个（降级）、第 8 个（超时）与第 9 个（Fallback）',
      '`trace-tree` 实验台能打开「只看错误 span」，观察失败 span 的传播',
      '时间预算：正文约 42 分钟，demo 与 5 道练习约 48 分钟'
    ]
  },
  { kind: 'h2', text: '三层节点防线 + 一层模型兜底' },
  {
    kind: 'p',
    text: '前三层都在节点级：重试、超时、降级。第四层在模型实例级：主模型整体不可用时切备用模型。两层分工不同，不能互相替代。'
  },
  {
    kind: 'table',
    head: ['机制', '配在哪', '管什么', '触发后'],
    rows: [
      [
        '`retryPolicy`',
        '`addNode` 第三参 / `setNodeDefaults`',
        '瞬时错误重试几次、退避多久',
        '重跑整个节点'
      ],
      [
        '`timeout`',
        '`addNode` 第三参 / `Send` 选项',
        '单次尝试最多跑多久',
        '抛 `NodeTimeoutError`'
      ],
      [
        '`errorHandler`',
        '`addNode` 第三参 / `setNodeDefaults`',
        '重试耗尽后怎么收场',
        '写降级结果或 `Command` 跳补偿分支'
      ],
      [
        'Fallback 模型链',
        '模型实例（`withFallbacks`）',
        '主模型不可用时谁来答',
        '切备用模型重跑这次调用'
      ]
    ]
  },
  { kind: 'h2', text: 'retryPolicy：字段与默认值' },
  {
    kind: 'p',
    text: 'JS 版的 `RetryPolicy` 有七个字段，全部可省略。省略时用默认值；默认值不是「不重试」，而是「重试三次、指数退避、带抖动」。'
  },
  {
    kind: 'table',
    head: ['字段', '默认值', '作用'],
    rows: [
      ['`maxAttempts`', '3', '总尝试次数，不是重试次数'],
      ['`initialInterval`', '500', '第一次退避的毫秒数'],
      ['`backoffFactor`', '2', '每次退避乘以这个倍率'],
      ['`maxInterval`', '128000', '退避上限（毫秒）'],
      ['`jitter`', 'true', '在退避上叠加随机量，避免重试风暴'],
      ['`retryOn`', '内置判定', '返回 false 的错误不重试'],
      ['`logWarning`', 'true', '重试时是否打印 warning']
    ]
  },
  {
    kind: 'code',
    title: 'src/graph.ts：analyst 的重试配置',
    lang: 'ts',
    code: String.raw`.addNode('analyst', analyst, {
  retryPolicy: {
    maxAttempts: 3,
    initialInterval: 1,
    backoffFactor: 1,
    jitter: false,
    logWarning: false
  },
  errorHandler: degrade
})`,
    caption:
      'demo 为了断言稳定，把退避压到 1ms 并关掉抖动；生产保留默认的 500ms 起步与抖动，否则所有任务会在同一毫秒重试，把下游再打挂一次。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '实测：maxAttempts 是总次数',
    text: '`maxAttempts: 3` 表示最多 3 次尝试：首次 + 2 次重试。demo 里 t2 前两次抛瞬时错误、第三次成功，计数正好是 3；永久失败的 t3 也是 3 次后交给 `errorHandler`。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '默认 retryOn 不重试这些错误',
    text: '内置判定会跳过 400 / 401 / 402 / 403 / 404 / 405 / 406 / 407 / 409、`AbortError`、`insufficient_quota`；429 不在跳过列表里，所以限流会被重试。参数错、权限错、余额不足都应该直接暴露，重试只是浪费配额。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '重试的前提是幂等',
    text: '节点会被整体重跑：模型调用、工具写入、日志都会再来一次。退款、发邮件、扣库存这类副作用必须带幂等键，或者移到重试范围之外；否则一次 503 会变成两笔退款。'
  },
  { kind: 'h2', text: 'timeout：两种超时' },
  {
    kind: 'table',
    head: ['字段', '管什么', '适合'],
    rows: [
      ['`runTimeout`', '单次尝试的总时长上限', '外部 API、数据库查询'],
      ['`idleTimeout`', '多久没有进展就判超时', '流式输出、长任务心跳'],
      [
        '`refreshOn`',
        '哪些信号刷新 `idleTimeout`',
        '默认 `auto`；只认心跳时用 `heartbeat`'
      ]
    ]
  },
  {
    kind: 'code',
    title: 'src/resilience.ts：20ms 超时实验',
    lang: 'ts',
    code: String.raw`.addNode(
  'slow',
  async () => {
    await new Promise((resolve) => setTimeout(resolve, 60))
    return { value: 'late' }
  },
  { timeout: { runTimeout: 20 } }
)`,
    caption:
      '节点睡 60ms、上限 20ms，调用直接抛 `NodeTimeoutError`；错误里带 `node`、`kind`、`timeout`，不用猜是哪个节点超时。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '超时是协作式取消',
    text: '到点后运行时中止 `AbortSignal` 并丢弃该节点的写入，但不会强杀正在执行的同步代码。节点里做阻塞计算时，超时只能保证「结果不算数」，不能保证「立刻停」。'
  },
  { kind: 'h2', text: 'errorHandler：重试耗尽后的最后一跳' },
  {
    kind: 'p',
    text: '`errorHandler` 只在重试彻底失败后执行一次。它拿到的是失败任务的输入与一个 `NodeError`，可以返回 State 更新，也可以返回 `Command` 跳到补偿分支。'
  },
  {
    kind: 'code',
    title: '降级：给失败任务补一条结果',
    lang: 'ts',
    code: String.raw`function createDegradeHandler(stats: AnalystStats) {
  return (input: unknown, error: NodeError) => {
    const { task, index } = input as AnalystInput
    stats.degraded.push({ taskId: task.id, node: error.node })
    return {
      findings: {
        taskId: task.id,
        index,
        ok: false,
        metric: task.metric,
        summary: '查询失败，已降级：' + error.error.message,
        values: {}
      }
    }
  }
}`,
    caption:
      '`input` 是这条失败任务的私有 state（`task` / `index`），不是主 State；返回值仍要走 `findings` 的 reducer。降级结果带 `index`，汇总排序才不会缺位。'
  },
  {
    kind: 'code',
    title: '补偿：跳到另一个分支（片段）',
    lang: 'ts',
    code: String.raw`const handler = (state: State, error: NodeError) => {
  return new Command({
    update: { status: 'refund_failed', lastError: error.error.message },
    goto: 'compensate'
  })
}`,
    caption:
      '`Command({ goto })` 适合「失败后必须回滚或走另一条业务线」的场景（saga / 补偿）；纯降级只返回 State 更新即可。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: 'errorHandler 不是万能兜底',
    text: '它只覆盖配置了它的节点，且不处理 `GraphInterrupt` 这类控制流信号。整图的兜底仍然是入口层的 `try/catch` 与 `recursionLimit`；两者分工：节点内降级，图外兜底。'
  },
  {
    kind: 'diagram',
    title: '一次失败的执行顺序',
    caption:
      '超时与异常先进入重试；重试耗尽才轮得到 errorHandler；handler 自己也失败时，错误才冒泡到入口。',
    width: 920,
    height: 300,
    nodes: [
      {
        id: 'run',
        label: '节点执行',
        sub: '第 1 次',
        x: 20,
        y: 120,
        w: 116,
        h: 56,
        tone: 'accent'
      },
      {
        id: 'fail1',
        label: '超时 / 异常',
        sub: 'attempt 1',
        x: 176,
        y: 120,
        w: 128,
        h: 56,
        tone: 'amber'
      },
      {
        id: 'retry',
        label: '退避重试',
        sub: 'attempt 2-3',
        x: 344,
        y: 120,
        w: 128,
        h: 56,
        tone: 'violet'
      },
      {
        id: 'exhaust',
        label: '重试耗尽',
        sub: 'maxAttempts',
        x: 512,
        y: 120,
        w: 128,
        h: 56,
        tone: 'amber'
      },
      {
        id: 'handler',
        label: 'errorHandler',
        sub: 'NodeError',
        x: 680,
        y: 120,
        w: 130,
        h: 56,
        tone: 'blue'
      },
      {
        id: 'degrade',
        label: '降级写入',
        sub: '图继续跑',
        x: 680,
        y: 30,
        w: 130,
        h: 52,
        tone: 'blue'
      },
      {
        id: 'throw',
        label: '抛给入口',
        sub: 'try/catch',
        x: 680,
        y: 214,
        w: 130,
        h: 52,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'run', to: 'fail1' },
      { from: 'fail1', to: 'retry', label: '可重试' },
      { from: 'retry', to: 'exhaust', dashed: true },
      { from: 'exhaust', to: 'handler' },
      { from: 'handler', to: 'degrade' },
      { from: 'handler', to: 'throw', dashed: true }
    ]
  },
  { kind: 'h2', text: 'Fallback 模型链' },
  {
    kind: 'p',
    text: '重试解决不了「主模型整体不可用」。Fallback 链把备用模型挂在主模型后面：主模型抛错时自动切到下一个，调用方拿到的仍是一个正常的返回值。'
  },
  {
    kind: 'code',
    title: '主模型 429 时切备用',
    lang: 'ts',
    code: String.raw`const primary = new AlwaysFailModel(429, 'rate limited')
const backup = new ScriptedChatModel([
  plan([task]),
  '备用模型给出的回答。'
])
const chain = primary.withFallbacks([backup])

const graph = createAssistantGraph({ model: chain })`,
    caption:
      '`withFallbacks` 是 Runnable 级别的兜底：主管规划与收口两次调用都会先试主模型。demo 第 9 条断言 primary 与 backup 各被调用 2 次。'
  },
  {
    kind: 'table',
    head: ['策略', '解决什么', '不要用错'],
    rows: [
      ['重试', '瞬时抖动、限流', '参数错误、权限错误重试没有意义'],
      [
        'Fallback 链',
        '单模型不可用、区域故障',
        '备用模型不要同区域同厂商，否则一起挂'
      ],
      [
        '降级',
        '任务失败但业务可继续',
        '降级结果要标 `ok: false`，别伪装成真实数据'
      ],
      ['熔断', '下游持续失败', '熔断期间直接降级，不要每个请求都探一次'],
      ['限流', '并发打爆下游', '限流放在图外或工具层，不要让每个节点各自打满']
    ]
  },
  { kind: 'h2', text: '限流：把并发关在图外' },
  {
    kind: 'p',
    text: '`Send` 一次发 20 个任务，不等于 20 个请求同时打到下游；真正的并发由模型客户端与工具决定。最省事的位置是工具层加一个信号量，所有 worker 共用。'
  },
  {
    kind: 'code',
    title: '工具层信号量（片段）',
    lang: 'ts',
    code: String.raw`function createLimiter(limit: number) {
  let active = 0
  const waiting: (() => void)[] = []
  return async function run<T>(task: () => Promise<T>): Promise<T> {
    // 唤醒后要复检：从 push 到恢复之间，别的调用可能又把名额占满
    while (active >= limit) {
      await new Promise<void>((resolve) => waiting.push(resolve))
    }
    active += 1    try {
      return await task()
    } finally {
      active -= 1
      waiting.shift()?.()
    }
  }
}

const withSlot = createLimiter(4)`,
    caption:
      '并发上限按下游配额定，不按任务数定。信号量放在工具层，重试也走同一条队列，才能真正压住峰值。'
  },
  { kind: 'h2', text: '排障：先定位节点，再看错误类型' },
  {
    kind: 'table',
    head: ['症状', '先看什么', '常见原因'],
    rows: [
      [
        '图跑到一半停住',
        '`streamMode: "updates"` 的最后一个节点',
        '节点在等外部响应（未配 `runTimeout`），或 interrupt 还没恢复'
      ],
      [
        '偶发 429',
        '`retryPolicy` 是否生效、退避是否太小',
        '并发过高、重试风暴'
      ],
      [
        '单任务超时',
        '`NodeTimeoutError.node` 与 `kind`',
        '`runTimeout` 太小、工具内部没设超时'
      ],
      [
        '结果少一条',
        '`errorHandler` 是否写入降级',
        'handler 返回了空对象，reducer 没收到'
      ],
      ['副作用重复', '该节点是否被重试', '非幂等写入放进重试范围']
    ]
  },
  {
    kind: 'code',
    title: '用 updates 看节点级进度',
    lang: 'ts',
    code: String.raw`for await (const chunk of await graph.stream(
  { question },
  { streamMode: 'updates' }
)) {
  console.log(Object.keys(chunk as object).join('+'))
}`,
    caption:
      '输出是 `supervisor` / `analysisTeam` / `visualize` / `synthesize`。子图内部节点默认不透出，要加 `subgraphs: true`；`debug` 模式噪音大，只在本地排障时开。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '跨进程排障看 trace，不看 console',
    text: '节点级日志之外，接 LangSmith（2.6 / 10.1）才能看到「哪个节点、第几次尝试、耗时多少、错误类型」。多 Agent 的调用树一深，`console.log` 根本拼不出因果链。'
  },
  { kind: 'demo', id: 'trace-tree' },
  {
    kind: 'p',
    text: '在实验台里打开「只看错误 span」，再打开「让 getOrder 工具失败」：失败的 tool span 会把错误向上冒泡到根 span。多 Agent 的排障路径一样——先找到红的那一层，再判断是重试、降级还是换模型；不要从最外层开始猜。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 6 个 PASS：t2 在 `retryPolicy` 下第 3 次成功',
      '第 7 个 PASS：t3 永久失败，重试耗尽后 `errorHandler` 写入降级结果，整图仍完成',
      '第 8 个 PASS：慢节点抛 `NodeTimeoutError`，错误里能读到 `node=slow`、`kind=run`',
      '第 9 个 PASS：主模型 429 时备用模型接管，两次调用都成功切换',
      '第 10 个 PASS：`updates` 按 supervisor → analysisTeam → visualize → synthesize 输出',
      '能说出执行顺序：超时 / 异常 → 重试 → errorHandler → 抛出',
      '能解释 `maxAttempts` 是总次数，以及默认 `retryOn` 为什么不重试 401 / 403'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走三层节点防线（重试管瞬时、超时管失控、降级管收场）与一层模型兜底（Fallback 链）；再带走一张症状到节点的排障表。阶段五到这里收口：拓扑、分解、容错三件事齐了，项目 04 能在部分失败时仍然交付一份带降级标记的分析结果。下一篇进入阶段六，把 50 行检索换成生产检索栈。'
  },
  {
    kind: 'exercise',
    title: '5.3 练习：让失败可控',
    items: [
      {
        id: 's5-3-e1',
        level: '基础',
        question:
          '把 `analyst` 的 `maxAttempts` 改成 2，确认永久失败的任务只尝试 2 次就进入降级。',
        hint: '计数仍然在 `stats.attempts`；降级结果的 `ok` 应为 false。',
        answer:
          '尝试 2 次后触发 `errorHandler`，`degraded` 里出现该 taskId，图正常结束。',
        solution:
          '改完先跑 demo 第 7 条，断言里的 3 要同步改成 2；不要把 `maxAttempts` 理解成「重试次数」。'
      },
      {
        id: 's5-3-e2',
        level: '改造',
        question:
          '给 `analyst` 加 `timeout: { runTimeout: 5 }`，让带 30ms 延迟的任务超时；说明它和重试如何叠加。',
        hint: '每次尝试都重新计时；超时属于可重试错误。',
        answer:
          '每次尝试 5ms 就超时，尝试 3 次（2 次重试）后仍失败，最终走 `errorHandler` 降级。',
        solution:
          '超时后节点的写入会被丢弃；不要在超时节点里做不可回滚的副作用。'
      },
      {
        id: 's5-3-e3',
        level: '排障',
        question:
          '线上偶发「退款成功但用户收到失败提示」，给出三种可能原因与排查顺序。',
        hint: '从重试、幂等、错误冒泡三个方向查。',
        answer:
          '退款工具被重试导致重复提交；工具成功但后续节点失败；降级分支把成功结果覆盖成失败。',
        solution:
          '先看 trace 里工具被调用几次，再看该节点是否配置了 `retryPolicy`，最后检查 errorHandler 是否误写。'
      },
      {
        id: 's5-3-e4',
        level: '设计',
        question:
          '为数据分析助手设计一套限流方案：模型调用、SQL 查询、可视化各有限额，要求失败可观测。',
        hint: '从「限在哪、超了怎么办、怎么观测」三列写。',
        answer:
          '模型层信号量 4、SQL 连接池 2、可视化串行；超限排队并设等待上限；每次排队与拒绝都打点，接入 trace。',
        solution:
          '不要在每个节点里各写一个计数器；共用限流器才能压住总并发。等待上限要小于上游超时，否则排队本身会变成超时。'
      },
      {
        id: 's5-3-e5',
        level: '设计',
        question:
          '设计一个 Fallback 链：主模型 429 / 超时 / 区域故障三种情况分别怎么处理，什么情况下不再 fallback。',
        hint: '区分「可恢复」「不可恢复」「成本敏感」三类。',
        answer:
          '429 与超时切备用模型并降低并发；区域故障切另一区域；参数错误、内容审核拒绝不 fallback；备用模型也失败则降级话术。',
        solution:
          'Fallback 链要有长度上限（通常 2 个模型）；每次 fallback 记录原因，否则成本会悄悄翻倍。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'LLM 调用失败怎么兜底？',
        '节点级 `retryPolicy` 重试瞬时错误，`timeout` 截断失控调用，`errorHandler` 写降级结果，模型层用 Fallback 链切换。'
      ],
      [
        '怎么定位哪个 Agent 出错？',
        '`streamMode: "updates"` 看节点进度，`NodeError.node` 与 `NodeTimeoutError.node` 给出节点名，跨进程用 trace 看调用树。'
      ],
      [
        '`maxAttempts` 是重试次数吗？',
        '不是，是总尝试次数。`maxAttempts: 3` = 首次 + 2 次重试。'
      ],
      [
        '为什么 401 不该重试？',
        '参数、权限、余额类错误重试不会变好，只会消耗配额并延迟错误暴露；默认 `retryOn` 已经跳过这些状态码。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：重试和 Fallback 能同时用吗？',
    text: '能，但要分层：节点级重试负责同一模型内的瞬时抖动，Fallback 负责模型整体不可用。顺序上是「先重试当前模型，再切备用模型」；如果先 fallback，一次抖动就会永久切走，成本与质量都不可控。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangGraph Retry Policy',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-graph-api#node-retries',
        note: 'RetryPolicy 字段与默认值'
      },
      {
        label: 'LangGraph Node Timeouts',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-graph-api#node-timeouts',
        note: 'runTimeout / idleTimeout'
      },
      {
        label: 'LangChain Fallbacks',
        href: 'https://docs.langchain.com/oss/javascript/langchain/models#fallbacks',
        note: 'withFallbacks 模型链'
      },
      {
        label: 'LangGraph Streaming',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/streaming',
        note: 'updates / subgraphs 与排障'
      }
    ]
  }
]
