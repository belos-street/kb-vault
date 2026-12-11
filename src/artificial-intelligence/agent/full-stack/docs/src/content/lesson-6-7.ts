import type { Block } from '../data/types.ts'

export const lesson67: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**治理**。前六篇把「查得准」做完了，但企业知识库还有三个问题：谁能看、什么时候能看、看的是哪一版。这一篇用审核状态机、RBAC 与版本生命周期收口，并在最后跑项目 05 的 30 分钟验收。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '治理不是加一个 if',
    text: '权限不是一个 `if (role === "admin")`，而是三重交集：租户、角色、文档状态。三者都在查询时下推，任何一处漏掉都会变成越权或漏召回。治理的目标是「默认不可见」，而不是「记得过滤」。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-05 && bun run demo`，21 个 PASS；本篇重点看第 18–21 条',
      '`bun run eval` 已执行，输出 20 条 query 的 top-1、recall、引用命中与 P95',
      '示例不需要 Docker；容器版按 6.1 的 DDL 与 6.6 的 job 表替换实现，断言不变',
      '时间预算：正文约 22 分钟，验收与 3 道练习约 8 分钟'
    ]
  },
  { kind: 'h2', text: '审核状态机：发布是一道闸门' },
  {
    kind: 'diagram',
    title: '文档生命周期：草稿到归档',
    caption:
      '只有 `published` 参与检索；`draft` / `review` / `approved` 只对审核台可见。归档不删除数据，只是从检索中下线。',
    width: 920,
    height: 220,
    nodes: [
      {
        id: 'draft',
        label: 'draft',
        sub: '编辑中',
        x: 20,
        y: 80,
        w: 130,
        h: 54,
        tone: 'muted'
      },
      {
        id: 'review',
        label: 'review',
        sub: '待审核',
        x: 190,
        y: 80,
        w: 130,
        h: 54,
        tone: 'amber'
      },
      {
        id: 'approved',
        label: 'approved',
        sub: '审核通过',
        x: 360,
        y: 80,
        w: 140,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'published',
        label: 'published',
        sub: '可检索',
        x: 540,
        y: 80,
        w: 140,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'archived',
        label: 'archived',
        sub: '下线',
        x: 720,
        y: 80,
        w: 140,
        h: 54,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'draft', to: 'review', label: 'submit' },
      { from: 'review', to: 'approved', label: 'approve' },
      { from: 'review', to: 'draft', label: 'reject', dashed: true, bend: 30 },
      { from: 'approved', to: 'published', label: 'publish' },
      { from: 'published', to: 'archived', label: 'archive' }
    ]
  },
  {
    kind: 'table',
    head: ['当前状态', '事件', '下一状态', '说明'],
    rows: [
      ['draft', 'submit', 'review', '提交审核，内容锁定'],
      ['review', 'approve', 'approved', '审核通过，等待发布'],
      ['review', 'reject', 'draft', '退回修改'],
      ['approved', 'publish', 'published', '进入检索，旧版本归档'],
      ['published', 'archive', 'archived', '下线，不再参与检索'],
      ['archived', 'restore', 'published', '回滚：恢复旧版本'],
      ['draft', 'publish', '—', '非法流转，直接抛错']
    ]
  },
  {
    kind: 'code',
    title: 'src/governance.ts：状态机与非法流转',
    lang: 'ts',
    code: String.raw`const transitions = {
  draft: { submit: 'review' },
  review: { approve: 'approved', reject: 'draft' },
  approved: { publish: 'published' },
  published: { archive: 'archived' },
  archived: { restore: 'published' }
}

export function transition(from, event) {
  const next = transitions[from][event]
  if (!next) throw new TransitionError(from, event)
  return next
}`,
    caption:
      '第 18 条断言同时验证「draft → publish 被拒绝」与「submit → approve → publish 合法」。状态机放在代码里，不要只写在文档里。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '发布与入库要分开',
    text: '审核通过不等于内容已入库。发布动作要保证「新版本块已写入成功」再切状态；否则会出现「状态是 published，但检索不到」。项目 05 的顺序是：入库完成 → 发布 → 下线旧版本。'
  },
  { kind: 'h2', text: 'RBAC：租户、角色、状态三重交集' },
  {
    kind: 'table',
    head: ['角色', '可见状态', '可见角色域', '典型入口'],
    rows: [
      ['`agent`', '仅 `published`', '`agent`', '客服工作台'],
      [
        '`editor`',
        '`published` + 未发布（审核台）',
        '`agent` / `editor`',
        '知识库运营'
      ],
      [
        '`admin`',
        '`published` + 未发布（审核台）',
        '全部（本租户内）',
        '管理员后台'
      ],
      ['跨租户', '一律不可见', '—', '平台管理员也不默认跨租户']
    ]
  },
  {
    kind: 'code',
    title: '可见性：默认不可见，过滤下推',
    lang: 'ts',
    code: String.raw`export function visibleStatuses(role, includeDraft = false) {
  if (includeDraft && (role === 'editor' || role === 'admin')) {
    return ['published', 'approved', 'review', 'draft']
  }
  return ['published']
}

export function canRead(chunk, filter) {
  if (chunk.tenantId !== filter.tenantId) return false
  if (!filter.statuses.includes(chunk.status)) return false
  if (filter.docType && chunk.docType !== filter.docType) return false
  return chunk.roles.some((role) => filter.roles.includes(role))
}`,
    caption:
      '`includeDraft` 只对 editor / admin 生效，agent 即使传了也只返回 published。第 19 条断言覆盖：agent 看不到 admin-only 文档；editor 能看到草稿；acme 的 admin 看不到 globex。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '权限必须下推到每一路',
    text: '向量路、BM25 路、图扩展路都要用同一个 `VectorFilter`。只在融合后过滤，会让无权限的块进入候选池，既浪费算力，也可能通过 rerank 分数泄漏存在性。项目 05 的三路共用 `canRead`，就是为了堵这个口子。'
  },
  {
    kind: 'p',
    text: 'RBAC 之外还有两条常被忽略的规则：**草稿只在审核台可见**，不要给客服工作台开 `includeDraft`；**审计日志不可省**，权限变更、发布、回滚都要留操作人与时间。日志不是给老板看的，是排障与合规的底稿。'
  },
  { kind: 'h2', text: '版本：写新版本，回滚就是再发布' },
  {
    kind: 'p',
    text: '版本模型很简单：`docId + version` 唯一，块 id 带版本（`doc@v2#3`）。发布 v2 时写新块、成功后下线 v1；回滚不是「撤销删除」，而是把 v1 重新入库并发布。这样任何时刻只有一个版本参与检索，逻辑最简单。'
  },
  {
    kind: 'code',
    title: '回滚：重新发布旧版本',
    lang: 'ts',
    code: String.raw`// v2 上线
pipeline.enqueue(versionTwo)
await pipeline.run([versionTwo])

// 回滚：把 v1 重新写回并发布
pipeline.enqueue(versionOne, { force: true })
await pipeline.run([versionOne])
const docs = publishVersion(currentDocs, versionOne)
// v2 变为 archived，v1 变为 published`,
    caption:
      '`force` 是为了绕过「租户 + 内容哈希已入库」的幂等跳过；回滚是主动操作，必须允许重跑。第 20 条断言验证回滚后检索文本回到 v1。示例的 `publishVersion` 是一次原子切换，等价于先 `archive` 当前版本、再 `restore` 旧版本。'
  },
  {
    kind: 'table',
    head: ['动作', '写块', '改状态', '检索影响'],
    rows: [
      [
        '发布 v2',
        '写 v2 块，删 v1 块',
        'v1 → archived，v2 → published',
        '只命中 v2'
      ],
      [
        '回滚 v1',
        '重写 v1 块，删 v2 块',
        'v2 → archived，v1 → published',
        '只命中 v1'
      ],
      ['归档', '不删块', 'published → archived', '不再命中'],
      ['删除', '删块', '记录删除审计', '不可恢复，谨慎']
    ]
  },
  { kind: 'h2', text: '项目 05 收口：30 分钟验收' },
  {
    kind: 'p',
    text: '验收只跑两条命令，不需要 Docker、不需要 Key。先把 21 条断言跑绿，再看 20 条评估集的指标；两项都过，项目 05 v1 才算交付。'
  },
  {
    kind: 'code',
    title: '验收命令与预期输出',
    lang: 'bash',
    code: String.raw`# 在 docs/ 下执行
cd examples/project-05
bun run demo
# 21/21 条通过（7 篇）
# 项目 05 示例全部通过

bun run eval
# recall@5=1.000 引用命中=0.889 拒答=1 泄漏=0 P95<1ms（实测 0.6–0.8ms）
# 项目 05 验收通过`,
    caption:
      '`demo` 覆盖 6.1–6.7 的机制断言；`eval` 覆盖 20 条 query 的检索质量与权限泄漏。P95 是内存示例的数值，不代表生产延迟。'
  },
  {
    kind: 'table',
    head: ['验收项', '项目 03 CLI（基线）', '项目 05 客服知识库 v1', '变化'],
    rows: [
      ['语料', '5 条片段', '20 篇 / 36 块', '真实政策与帮助中心'],
      ['召回', '单路 cosine', '向量 + BM25 + RRF', '精确词不再漏'],
      ['排序', '无', 'rerank（带超时回退）', '引用命中 0.889'],
      ['权限', '无', '租户 / 角色 / 状态三重过滤', '泄漏 0'],
      ['入库', '脚本一次性', 'IndexJob + 租户/内容哈希幂等', '可重跑、可回滚'],
      ['评估', '3 条断言', '20 条 query + 泄漏断言', '可回归'],
      [
        '失败分支',
        '异常直接冒泡，无降级',
        'rerank 超时回退、检索失败降级、无依据拒答',
        '可控'
      ],
      [
        '延迟',
        '内存 < 1ms',
        '内存 < 1ms（生产待实测）',
        '多两路与 rerank 成本'
      ],
      ['成本', '一次 embedding', '两路召回 + rerank', '单 query 成本上升']
    ]
  },
  {
    kind: 'note',
    tone: 'info',
    title: '生产化的缺口要写清',
    text: '示例用内存替身跑断言，生产要按 6.1 的 DDL 起 pgvector（或 Qdrant）、按 6.6 的 job 表替换内存队列、按 6.2 调索引参数。README 必须标注「哪些断言已在容器版复跑、哪些仍是内存口径」，不要把示例指标当成生产指标。'
  },
  { kind: 'h3', text: '成本口径与容器版补齐项' },
  {
    kind: 'table',
    head: ['成本项', '怎么算', '示例量级'],
    rows: [
      ['入库 embedding', '块数 × 平均 token × 单价', '36 块，一次性'],
      ['查询 embedding', 'query token × 单价', '每条 query 一次'],
      ['检索算力', '向量库 QPS × 实例成本', '按 P95 与副本数估'],
      ['rerank', '候选数 × 单价（或自建 GPU 折旧）', '20 条 / query'],
      ['生成', 'prompt + completion token × 单价', '按回答长度估']
    ]
  },
  {
    kind: 'p',
    text: '单 query 成本 = 查询 embedding + 检索算力摊销 + rerank + 生成。阶段六 v1 的可运行验收是内存版；「compose 起 pgvector + 服务、健康检查、真实成本采样」列入阶段九～十（9.1 / 9.3 / 10.5）交付，本讲不伪造尚未实现的启动命令。'
  },
  {
    kind: 'p',
    text: '30 分钟验收清单按顺序走：① `bun run demo` 21 条全绿；② `bun run eval` 五项指标达标；③ 任选一条 query，手工核对 top-1 的 `docId` 与引用；④ 切一个 agent 账号，确认 admin-only 文档不出现；⑤ 改一篇文档正文，重跑入库，确认旧版本不再命中。五步都过，项目 05 v1 可以交付。'
  },
  { kind: 'demo', id: 'rag-eval' },
  {
    kind: 'p',
    text: '实验台里调阈值与 top-k，看 recall 与拒答如何互相拉扯。项目 05 的评估集固定 20 条 query，任何参数改动都要重跑 `bun run eval`，并把 recall、引用命中、泄漏数一起看——只看 recall 会鼓励「多召回、乱引用」。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 18 条 PASS：`draft → publish` 抛 `TransitionError`，合法链路可走通',
      '第 19 条 PASS：agent 看不到 `d-refund-risk`，editor 能看到草稿，acme 的 admin 看不到 globex',
      '第 20 条 PASS：v2 生效后回滚 v1，检索文本回到「7 天」，块数保持 2',
      '第 21 条 PASS：`recall@5=1.000`、引用命中 `0.889`、拒答 1、泄漏 0',
      '能说出「发布、回滚、归档、删除」四种动作对块与状态的不同处理'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一张审核状态机、一套「租户 × 角色 × 状态」的可见性规则、一份版本回滚流程，以及项目 05 的 30 分钟验收脚本。阶段六到这里收口：检索、混合、重排、图谱、入库、治理六件事齐了，`Retriever` 接口从 3.1 到 6.7 没有变。下一篇进入阶段七，让检索自己决定「要不要查、查几次、够不够」。'
  },
  {
    kind: 'exercise',
    title: '6.7 练习：把治理补齐',
    items: [
      {
        id: 's6-7-e1',
        level: '基础',
        question:
          '把 `d-refund-draft` 的状态从 `draft` 改成 `published`，重跑 demo 第 19 条；再把 `roles` 加上 `agent`，再跑一次。两次结果分别说明什么？',
        hint: '可见性要同时过「状态」与「角色」两道闸门，缺一不可。',
        answer:
          '只改状态时第 19 条仍通过：该文档的 `roles` 是 `editor / admin`，agent 被角色过滤拦住。再给 `roles` 加上 `agent` 后，第 19 条失败，`agentDraft` 里出现 `d-refund-draft`。',
        solution:
          '这说明状态不是唯一闸门；治理是租户、角色、状态三重交集。任何绕过其中一维的发布都会破坏可见性。'
      },
      {
        id: 's6-7-e2',
        level: '改造',
        question:
          '增加一条规则：`admin` 也不能跨租户，但平台审计员可以。写出过滤条件与测试用例。',
        hint: '角色之外再加一个 `scope` 字段，不要用 `role === "platform"` 硬编码。',
        answer:
          '在 `VectorFilter` 里加 `tenantScope: string[]`，平台审计员传全部租户，普通 admin 传本租户。',
        solution:
          '权限维度要可扩展；把租户范围做成显式参数，才能在测试里覆盖「跨租户不可见」。'
      },
      {
        id: 's6-7-e3',
        level: '设计',
        question:
          '给项目 05 写一份生产验收清单：容器、数据、权限、指标、回滚各一条。',
        hint: '按「做什么 → 预期结果 → 失败怎么办」三列写。',
        answer:
          'compose 起 pgvector 并健康检查；导入 20 篇；agent/editor/admin 三种角色各跑 5 条；recall/引用/泄漏/P95 达标；回滚一次并确认文本回退。',
        solution:
          '验收要可重复执行；把命令写进 README，失败时保留 job 与日志，不要手工改库。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        '权限怎么落到检索？',
        '租户、角色、状态三重过滤在查询时下推；向量、BM25、图扩展三路共用同一套过滤函数，默认不可见。'
      ],
      [
        '文档生命周期怎么管？',
        'draft → review → approved → published → archived，状态机管流转，发布前确认入库成功，归档只下线不删除。'
      ],
      [
        '项目 05 怎么验收？',
        '`bun run demo` 21 条断言 + `bun run eval` 20 条评估集：recall、引用命中、拒答、泄漏、P95 五项达标。'
      ],
      [
        '为什么要版本回滚？',
        '新版本可能引入错误内容；回滚 = 重新发布旧版本，保证检索里只有一个版本，避免新旧混排。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：权限过滤放在 rerank 前还是后？',
    text: '必须在前，而且要放在每一路召回里。放到 rerank 后，无权限块已经进入候选池，既浪费算力，也可能通过分数或日志泄漏；放到融合后，单路召回仍会越权。正确位置是 `VectorStore.search` 的 filter 参数。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'OWASP Authorization Cheat Sheet',
        href: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
        note: '默认拒绝与最小权限'
      },
      {
        label: 'PostgreSQL Row Security',
        href: 'https://www.postgresql.org/docs/current/ddl-rowsecurity.html',
        note: '把租户隔离下沉到数据库'
      },
      {
        label: 'Elasticsearch Document Level Security',
        href: 'https://www.elastic.co/guide/en/elasticsearch/reference/current/document-level-security.html',
        note: 'ES 侧的文档级权限'
      },
      {
        label: 'LangChain Evaluation',
        href: 'https://docs.langchain.com/langsmith/evaluation',
        note: '评估集与回归（10.4 展开）'
      }
    ]
  }
]
