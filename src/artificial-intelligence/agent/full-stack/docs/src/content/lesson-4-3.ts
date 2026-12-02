import type { Block } from '../data/types.ts'

export const lesson43: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**路由与循环**。4.2 的 State 已经够用，节点也没变；这一篇把「下一步去哪」写清楚：两条路由写法、退款分支、业务计数器与 `recursionLimit`，让图既能循环，也不会跑飞。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '路由就是读 State 的纯函数',
    text: '路由函数不调模型、不写数据库、不修改 State。它只看当前 State，返回下一个节点名或 `END`。把路由写成纯函数，才能用一张表把每种条件测完。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-02-v2 && bun install` 已执行',
      '`bun run demo` 8 个 PASS；本篇重点看「业务上限截断」「同一 thread 计数器重置」与「两轮工具后正常回答」三条',
      '`graph-router` 实验台能关业务计数器、调 `recursionLimit`',
      '时间预算：正文约 41 分钟，demo 与 4 道练习约 49 分钟（两张表并存，净增约 6 分钟）'
    ]
  },
  { kind: 'h2', text: '两种路由：条件边与 Command' },
  {
    kind: 'p',
    text: 'LangGraph 提供两种写法。条件边把「读 State → 决定去哪」抽成独立函数；`Command` 把状态更新与跳转合并进节点返回值。两者不是新旧关系，而是职责不同。'
  },
  {
    kind: 'table',
    head: ['维度', 'addConditionalEdges', 'Command'],
    rows: [
      ['路由位置', '独立的 router 函数', '节点返回值里'],
      [
        '状态更新',
        '节点返回 update，router 只读',
        '`update` 与 `goto` 一起返回'
      ],
      [
        '出口声明',
        '第三参可省略',
        '`addNode(..., { ends })` 声明 `Command` 的可能目标'
      ],
      [
        '适合场景',
        '通用分支（有没有 tool_calls）',
        '决策本身就是节点业务（分类后直接分流）'
      ],
      ['可测试性', 'router 是纯函数，最容易单测', '要连节点一起测']
    ]
  },
  {
    kind: 'code',
    title: '写法 A：条件边（项目 02 v2）',
    lang: 'ts',
    code: String.raw`export const MAX_STEPS = 3

function lastToolCalls(state: CustomerStateValue) {
  const last = state.messages.at(-1)
  return AIMessage.isInstance(last) ? last.tool_calls ?? [] : []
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

graph.addConditionalEdges('agent', routeAfterAgent, [
  'tools',
  'approval',
  'fallback',
  END
])`,
    caption:
      '顺序就是语义：先判自然退出，再判上限，最后才分会退款与普通工具。反过来写，第 3 轮的正常回答会被 fallback 截断。'
  },
  {
    kind: 'code',
    title: '写法 B：Command（片段）',
    lang: 'ts',
    code: String.raw`import { Command, START } from '@langchain/langgraph'

const classify = async (state: typeof CustomerState.State) => {
  const intent = await classifyIntent(state.messages)
  return new Command({
    update: { intent },
    goto:
      intent === 'refund'
        ? 'approval'
        : intent === 'faq'
          ? 'tools'
          : END
  })
}

graph
  .addNode('classify', classify, {
    ends: ['approval', 'tools', END]
  })
  .addEdge(START, 'classify')`,
    caption:
      '`Command` 适合「分类结果一出来就要决定去哪」的节点。`ends` 参与 compile 期的静态可达性校验：某个目标只由 `Command` 跳转、又没列进 `ends` 时，compile 会抛 `UnreachableNodeError`；如果该节点还有别的边可达，则不报错。其余分支节点在此省略。'
  },
  {
    kind: 'diagram',
    title: '一张图看四条出口',
    caption:
      '路由先读最后一条消息的 tool_calls，再读 steps；tools 的回流边让图形成环，approval 与 fallback 是两条降级出口。START 与 agent 之间还有一个只做 `steps=0` 的 prepare 节点，图中省略。',
    width: 920,
    height: 360,
    nodes: [
      {
        id: 'start',
        label: 'START',
        x: 24,
        y: 155,
        w: 76,
        h: 46,
        mono: true,
        tone: 'muted'
      },
      {
        id: 'agent',
        label: 'agent',
        sub: '调模型',
        x: 130,
        y: 150,
        w: 120,
        h: 56,
        tone: 'accent'
      },
      {
        id: 'route',
        label: 'routeAfterAgent',
        sub: '读 State',
        x: 290,
        y: 145,
        w: 150,
        h: 66,
        mono: true,
        tone: 'amber'
      },
      {
        id: 'tools',
        label: 'tools',
        sub: '普通工具',
        x: 500,
        y: 45,
        w: 130,
        h: 56,
        tone: 'blue'
      },
      {
        id: 'approval',
        label: 'approval',
        sub: '退款审批',
        x: 500,
        y: 150,
        w: 130,
        h: 56,
        tone: 'violet'
      },
      {
        id: 'fallback',
        label: 'fallback',
        sub: '转人工',
        x: 500,
        y: 255,
        w: 130,
        h: 56,
        tone: 'muted'
      },
      {
        id: 'end',
        label: 'END',
        x: 700,
        y: 150,
        w: 100,
        h: 56,
        mono: true,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'start', to: 'agent' },
      { from: 'agent', to: 'route' },
      { from: 'route', to: 'tools', label: 'tool_calls' },
      { from: 'route', to: 'approval', label: 'refund' },
      { from: 'route', to: 'fallback', label: 'steps ≥ 3' },
      { from: 'route', to: 'end', label: '无 tool_calls' },
      {
        from: 'tools',
        to: 'agent',
        label: '回流',
        dashed: true,
        bend: 90
      }
    ]
  },
  {
    kind: 'p',
    text: '换个视角：`Command` 与条件边都是「路由写法」，而图里的边本身有六类。先把边的语义分清，再选写法。'
  },
  {
    kind: 'table',
    head: ['边的类型', '写法', '语义'],
    rows: [
      ['普通边', '`addEdge(a, b)`', 'a 完成后固定去 b'],
      [
        '条件边',
        '`addConditionalEdges(a, router, [...])`',
        'router 读 State，返回下一个节点'
      ],
      ['入口点', '`addEdge(START, a)`', '图从 a 开始，本质是 START 的普通边'],
      [
        '条件入口点',
        '`addConditionalEdges(START, router)`',
        '先路由，再决定首个节点'
      ],
      ['终止边', '`addEdge(a, END)`', 'a 完成后结束当前路径'],
      ['条件终止点', 'router 返回 `END`', '由路由决定继续还是结束']
    ]
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '边写清楚，图才读得懂',
    text: '同一个节点尽量只用一种路由机制，不要普通边与 `Command` 混用；指向 `END` 的边建议显式写出来，渲染与排障都更直观。需要按运行时数量动态扇出时用 `Send`，本篇不展开，见 4.4 的并行表与 5.2。'
  },
  { kind: 'h2', text: '循环的三层刹车' },
  {
    kind: 'p',
    text: '环是能力：ReAct、自我纠错、重试都靠它。但环必须有退出条件。工程上按三层设计，顺序不能反。'
  },
  {
    kind: 'table',
    head: ['层级', '手段', '放在哪', '触发后'],
    rows: [
      ['第一层', '自然终止条件', '路由读最后一条消息', '没有 tool_calls → END'],
      [
        '第二层',
        '业务计数器',
        'State.steps + 路由判断',
        '仍有 tool_calls 且超限 → fallback / human'
      ],
      [
        '第三层',
        '`recursionLimit`',
        'invoke 配置或运行时默认值',
        '抛 `GraphRecursionError`，捕获后降级'
      ]
    ]
  },
  {
    kind: 'code',
    title: '业务计数器与 fallback 节点',
    lang: 'ts',
    code: String.raw`// 省略 import：AIMessage / ToolMessage 来自 @langchain/core/messages
export const MAX_STEPS = 3

.addNode('prepare', async () => ({ steps: 0 }))
.addNode('agent', async (state) => {
  const response = await model.invoke(state.messages)
  return {
    messages: [response],
    steps: state.steps + 1,
    events: 'agent'
  }
})
.addNode('fallback', async (state) => {
  // 当前轮所有挂起的 tool_call 都要闭合，否则下一条请求会带着未回填的调用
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
])`,
    caption:
      '`steps` 是 last-value 字段，由 agent 节点自己加一。`prepare` 只在从 `START` 进入新请求时把 `steps` 归零；`Command({ resume })` 从 `approval` 恢复，不经过 `prepare`，所以同一轮不会重置。`fallback` 必须闭合当前轮全部 `tool_call`。'
  },
  {
    kind: 'code',
    title: '第三层：捕获 GraphRecursionError',
    lang: 'ts',
    code: String.raw`import { GraphRecursionError } from '@langchain/langgraph'

try {
  const result = await graph.invoke(input, {
    configurable: { thread_id: 'ticket-1001' },
    recursionLimit: 8
  })
  console.log(result.messages.at(-1)?.content)
} catch (error) {
  if (error instanceof GraphRecursionError) {
    // 降级：返回兜底话术、转人工、记一条告警
    console.error('图达到 recursionLimit，已降级')
  } else {
    throw error
  }
}`,
    caption:
      '`recursionLimit` 默认 25，按 superstep 计数。它只是保险丝，不应该承担正常退出逻辑。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '为什么不能只靠 recursionLimit',
    text: '它抛的是异常，不是业务结果；到达上限时用户已经等了很多轮、token 也烧掉了。业务计数器负责「正常地停」，`recursionLimit` 只负责「异常地停」。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '节点级容错不止 recursionLimit',
    text: '单个节点还可以在 `addNode` 第三参配 `retryPolicy`（`maxAttempts`、退避与抖动）、`timeout`、`errorHandler`；执行顺序是「超时 / 异常 → 重试 → errorHandler → 抛出」。全图默认值用 `setNodeDefaults` 统一设置。策略怎么选留给 5.3。'
  },
  { kind: 'demo', id: 'graph-router' },
  {
    kind: 'p',
    text: '在实验台里把「业务计数器」关掉、`recursionLimit` 调到 3，跑「反复调工具」：路径会在第 3 个 superstep 附近抛 `GraphRecursionError`。再把计数器打开，同一个场景会在第 3 轮走 `fallback`，这是正常退出。'
  },
  { kind: 'h2', text: '路由表要能单测' },
  {
    kind: 'p',
    text: '路由是整张图里最容易出错、也最容易测的部分。不要只靠跑整图；为每条出口写一个最小 State，直接断言返回的节点名。'
  },
  {
    kind: 'code',
    title: '表驱动测试（片段）',
    lang: 'ts',
    code: String.raw`import assert from 'node:assert/strict'

const cases = [
  { name: '无工具调用', state: stateOf([]), expected: END },
  { name: '普通工具', state: stateOf([toolCall('search_faq')]), expected: 'tools' },
  { name: '退款', state: stateOf([toolCall('refund')]), expected: 'approval' },
  { name: '超限', state: stateOf([toolCall('search_faq')], 3), expected: 'fallback' }
]

for (const item of cases) {
  assert.equal(routeAfterAgent(item.state), item.expected, item.name)
}`,
    caption:
      '`stateOf` 与 `toolCall` 是测试辅助函数；重点是每个分支一个用例，路由改动先跑这张表。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '路由函数里不要调模型',
    text: '路由应该快、纯、可预测。需要模型判断时，先放进一个 classify 节点，把结果写进 State，再由路由读 State；否则一次路由失败就会拖垮整张图。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '在 `graph-router` demo 里选「退款请求」，路径显示 `route → approval`（暂停与恢复在 4.4）',
      '`bun run demo`「业务上限截断工具循环」PASS：模型反复要工具时 `steps=3` 走 `fallback`，不抛异常',
      '`bun run demo`「同一 thread 的下一轮请求计数器重置」PASS：新请求 `steps=1`，不被上次 `fallback` 影响',
      '`bun run demo`「裸环命中 recursionLimit」PASS：`recursionLimit: 3` 下抛 `GraphRecursionError`',
      '「两轮工具后的正常回答不被守卫截断」PASS：`steps=3` 的最终回答仍走 `END`',
      '能对着路由表说出四条出口的条件与顺序'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一张四出口的路由图、一套三层刹车方案、一个可表驱动测试的路由函数。下一篇 4.4 把 `approval` 从「只路由」升级成真正的暂停与恢复：`interrupt` + Checkpointer + `Command({ resume })`。'
  },
  {
    kind: 'exercise',
    title: '4.3 练习：把路由测明白',
    items: [
      {
        id: 's4-3-e1',
        level: '基础',
        question:
          '给图补一条 `refund → approval` 的路由，在 `graph-router` 里选「退款请求」，确认路径是 `route → approval` 而不是 `tools`。',
        hint: '路由里先判断 `call.name === "refund"`，再判断普通 tool_calls；暂停与恢复留给 4.4。',
        answer:
          '退款请求进入 approval，路径停在审批节点；4.4 接上 interrupt 后，第一次 invoke 才会返回 `__interrupt__`。',
        solution:
          '如果顺序写反，refund 会先被 `tools` 分支吃掉；路由判断的顺序就是业务优先级。'
      },
      {
        id: 's4-3-e2',
        level: '改造',
        question:
          '把 `routeAfterAgent` 改写成 `Command` 写法，保留同样的四条出口。',
        hint: '在 agent 节点里返回 `new Command({ update, goto })`；`addNode` 加 `ends`。',
        answer:
          '行为不变，但路由与状态更新合并到节点返回值里，`ends` 必须列全。',
        solution:
          '写完先跑 4.1 的表驱动测试；`Command` 的 `goto` 返回值与条件边的节点名要完全一致。'
      },
      {
        id: 's4-3-e3',
        level: '排障',
        question: '图一直循环，`steps` 却始终是 0。列出三种可能原因与修复。',
        hint: '从节点返回值、其他节点的重置、字段 schema 三个方向查。',
        answer:
          'agent 没返回 steps；另一个节点在后续把 steps 重置为 0；steps 没在 StateSchema 里声明，更新被丢弃。',
        solution:
          '先打印 agent 的返回值；再搜一遍所有写 steps 的节点；最后检查 StateSchema 是否包含 steps（未声明的字段不会进入 State）。'
      },
      {
        id: 's4-3-e4',
        level: '设计',
        question:
          '为客服系统写一张路由表：faq / order / refund / human / unknown 五种意图，要求有降级与超限出口。',
        hint: '先列条件与目标，再标优先级；最后给每条出口写一个测试用例。',
        answer:
          'steps ≥ 3 → fallback；refund → approval；faq / order → tools；human / unknown → human；无 tool_calls → END。',
        solution:
          '路由表要能回答「两个条件同时成立时谁优先」。通常顺序是：自然退出 → 上限 → 人工 → 具体业务 → 默认。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'addConditionalEdges 与 Command 有什么区别？',
        '条件边把路由抽成独立只读函数；Command 在节点里同时更新 State 与跳转，必须声明 `ends`。'
      ],
      [
        '怎么防图死循环？',
        '自然终止条件 + 业务计数器（State 字段）+ `recursionLimit` 兜底，三层按顺序生效。'
      ],
      [
        '`recursionLimit` 能当正常退出吗？',
        '不能。它抛异常且已经消耗了多轮调用；正常退出必须由业务条件触发。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：路由里能不能做 LLM 分类？',
    text: '不建议。路由要快、纯、可测；LLM 分类有延迟、成本与不确定性。把分类放进节点，把结果写进 State，再让路由读 State，失败也能单独重试。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'LangGraph Graph API：条件边',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-graph-api',
        note: 'addConditionalEdges 与路由函数'
      },
      {
        label: 'LangGraph Command',
        href: 'https://reference.langchain.com/javascript/langchain-langgraph/index/Command',
        note: 'Command 的 update / goto / ends'
      },
      {
        label: 'LangGraph Recursion Limit',
        href: 'https://docs.langchain.com/oss/javascript/langgraph/use-graph-api#recursion-limit',
        note: 'recursionLimit 与 GraphRecursionError'
      }
    ]
  }
]
