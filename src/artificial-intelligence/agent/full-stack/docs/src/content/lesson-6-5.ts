import type { Block } from '../data/types.ts'

export const lesson65: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**关系**。当问题需要跨文档跳转——「合同主体变了，发票还能重开吗」「这个退款规则引用了哪条支付渠道」——向量与 BM25 都只能捞到单块，答案散在两三篇文档里。图谱补的就是这段关系。它默认不进主链路，只在多跳与全局摘要场景作为可选增强。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: 'GraphRAG 不是「向量库的替代品」',
    text: '向量检索回答「哪段文本像问题」，图谱回答「这些实体之间怎么连」。前者是相似度问题，后者是关系问题。项目 05 仍以混合召回为主链路，图谱只在首轮结果之后补关系块；没有关系数据时，不上图谱。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-05 && bun run demo`，21 个 PASS；本篇重点看第 13–14 条',
      '示例图谱是内存邻接表，Neo4j 只出现在代码片段里，不需要起容器',
      '先读 6.3 的「三路以上怎么扩展」：图扩展是融合之后的补充候选，不参与 RRF',
      '时间预算：正文 20 分钟，练习 10 分钟；本篇是速过篇，不要求手写图算法'
    ]
  },
  { kind: 'h2', text: '什么时候值得上图谱' },
  {
    kind: 'table',
    head: ['场景', '例子', '图谱是否值得'],
    rows: [
      [
        '多跳关系',
        '合同 → 供应商 → 项目 → 风险条款',
        '值得：向量只能命中其中一段'
      ],
      [
        '实体导航',
        '从「退款」跳到「支付渠道」再跳到「到账时效」',
        '值得：关系是业务结构'
      ],
      [
        '全局摘要',
        '这批政策整体有哪些风险主题',
        '值得：需要社区摘要，不是单块召回'
      ],
      ['单跳 FAQ', '退款多久到账', '不值得：混合召回够用'],
      ['没有关系数据', '只有一堆独立帮助文档', '不值得：先补数据建模'],
      ['强权限边界', '跨租户实体不能相连', '谨慎：图遍历必须带租户与可见性过滤']
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '图谱的运维成本是隐性成本',
    text: '多一个 Neo4j 就多一套备份、监控、权限与升级流程；更贵的是本体维护——实体类型与关系一改，抽取、入库、查询都要跟着改。没有明确的多跳需求，先用混合召回加 rerank。'
  },
  { kind: 'h2', text: '业务本体：四步建模' },
  {
    kind: 'p',
    text: '本体（ontology）不是学术名词，它就是「业务里有哪些东西、它们怎么连、有哪些约束」。客服知识库的最小本体四步就够：'
  },
  {
    kind: 'table',
    head: ['步骤', '要回答的问题', '客服域示例'],
    rows: [
      [
        '实体',
        '业务里有哪些稳定的「东西」',
        '政策文档、产品、订单、支付渠道、会员等级、工单'
      ],
      [
        '关系',
        '这些东西之间怎么连',
        '`REFERENCES` 引用、`DEPENDS_ON` 依赖、`ESCALATES_TO` 升级、`APPLIES_TO` 适用'
      ],
      [
        '属性',
        '每个实体/关系带什么字段',
        '`tenantId`、`status`、`version`、`roles`；关系也可带 `since` / `scope`'
      ],
      ['约束', '哪些必须成立', 'id 唯一、租户隔离、草稿不可见、跨租户不连边']
    ]
  },
  {
    kind: 'p',
    text: '项目 05 的图谱只有两跳、一张邻接表，但四步齐全：实体是文档，关系是 `references` / `depends_on`，属性带 `tenantId`，约束是「目标块必须通过同一套可见性过滤」。第 13 条断言从「密码锁定」跳到「账号找回」，就是一次真实的 `references` 扩展。'
  },
  {
    kind: 'diagram',
    title: '一次两跳扩展：从登录锁定到账号找回',
    caption:
      '种子块来自混合召回；第一跳走 `references`，第二跳走 `escalates_to`。第二跳的审计文档是 admin-only，agent 查询时会在可见性过滤处被裁掉——这就是图扩展也要复用 `VectorFilter` 的原因。',
    width: 920,
    height: 300,
    nodes: [
      {
        id: 'query',
        label: '密码错几次会锁定',
        sub: '首轮召回',
        x: 20,
        y: 120,
        w: 180,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'login',
        label: '账号登录与锁定',
        sub: 'seed',
        x: 240,
        y: 120,
        w: 170,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'recover',
        label: '账号找回与实名',
        sub: 'hop 1 · references',
        x: 450,
        y: 60,
        w: 190,
        h: 54,
        tone: 'violet'
      },
      {
        id: 'audit',
        label: '管理员转交与审计',
        sub: 'hop 2 · escalates_to',
        x: 680,
        y: 60,
        w: 190,
        h: 54,
        tone: 'violet'
      }
    ],
    edges: [
      { from: 'query', to: 'login' },
      { from: 'login', to: 'recover', label: '关系边' },
      { from: 'recover', to: 'audit', label: '两跳' }
    ]
  },
  { kind: 'h2', text: '规则与风险边界怎么放进图里' },
  {
    kind: 'p',
    text: '不要把「谁能看什么」只写在图里，也不要把图当成规则引擎。图适合表达**结构**：政策引用哪条渠道、哪条规则适用于哪个会员等级、哪个工单会升级到哪个团队。权限与风控仍然在代码与查询层做，图只带上下文。'
  },
  {
    kind: 'code',
    title: 'Neo4j：约束、写入与两跳查询',
    lang: 'cypher',
    code: String.raw`CREATE CONSTRAINT doc_uid IF NOT EXISTS
FOR (d:Doc) REQUIRE d.uid IS UNIQUE;

MERGE (a:Doc {uid: $tenantId + ':' + $from})
SET a.id = $from, a.tenantId = $tenantId
MERGE (b:Doc {uid: $tenantId + ':' + $to})
SET b.id = $to, b.tenantId = $tenantId
MERGE (a)-[:REFERENCES]->(b);

MATCH (seed:Doc {uid: $tenantId + ':' + $seed})-[*1..2]-(related:Doc)
WHERE related.tenantId = $tenantId
  AND related.status = 'published'
RETURN DISTINCT related.id AS id, related.title AS title
LIMIT $limit;`,
    caption:
      '用 `uid = tenantId:id` 做唯一键，避免两个租户的同名文档互相覆盖；两跳写 `[*1..2]`，上线时限定关系类型并加 `LIMIT`。`tenantId` 过滤必须写进 `WHERE`。'
  },
  {
    kind: 'table',
    head: ['规则类型', '放哪', '不要放哪'],
    rows: [
      ['租户隔离', '查询条件 + 图边属性 + 库级权限', '只放在 Prompt 里'],
      ['角色可见性', '检索过滤（6.7）', '只放在图节点属性里'],
      ['业务约束（金额、时效）', '代码 / 规则引擎', '图遍历结果里'],
      ['关系强度 / 时效', '边属性（`since` / `scope`）', '硬编码在查询里']
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '图遍历的爆炸半径',
    text: '两跳看起来很小，但一个高连接度实体（比如「退款」）两跳就能覆盖半个库；边不带方向、不加类型，还会把反向边一起走。扩展必须限量（项目 05 是 3 条）、限深（2 跳）、限类型，并在扩展后再过一次可见性过滤。'
  },
  { kind: 'h2', text: 'Local 与 Global：两种用法' },
  {
    kind: 'table',
    head: ['用法', '做法', '适合', '成本'],
    rows: [
      [
        'Local search',
        '从命中实体出发，取邻域子图与原文块',
        '具体问题、实体导航',
        '低；一次图查询 + 一次生成'
      ],
      [
        'Global search',
        '先对社区做摘要，再对摘要做 map-reduce',
        '全局趋势、主题盘点',
        '高；离线摘要 + 多次模型调用'
      ]
    ]
  },
  {
    kind: 'p',
    text: '客服知识库绝大多数问题是 Local：从「退款政策」出发，取两跳内的支付渠道与到账时效。Global 适合季度复盘、风险盘点这类「整批文档在说什么」的问题，不要拿它答单条 FAQ。'
  },
  {
    kind: 'code',
    title: 'src/retrieval.ts（节选）：扩展也要过同一套可见性',
    lang: 'ts',
    code: String.raw`expand(seedDocIds, filter, limit = 3) {
  const visibleDocs = new Set(
    this.store.list()
      .filter((chunk) => canRead(chunk, filter))
      .map((chunk) => chunk.docId)
  )
  const seeds = new Set(seedDocIds)
  const visited = new Set(seedDocIds)
  const found = []
  let frontier = [...seedDocIds]

  for (let hop = 1; hop <= 2 && frontier.length > 0; hop += 1) {
    const next = []
    for (const docId of frontier) {
      for (const relation of this.relations) {
        if (relation.tenantId !== filter.tenantId) continue
        // 省略：双向找邻居、跳过 visited、校验 visibleDocs
        // 命中后 push({ hit, hops: hop }) 到 found
      }
    }
    frontier = next
  }
  return found
    .filter((item) => !seeds.has(item.hit.docId))
    .slice(0, limit)
}`,
    caption:
      '节选，省略的是邻接遍历与命中记录；完整实现见 `examples/project-05/src/retrieval.ts`。第 14 条断言验证：跨租户边不生效；没有关系的文档（会员权益）扩展结果为 0。'
  },
  { kind: 'h2', text: '融合：图谱只补位，不抢主排序' },
  {
    kind: 'list',
    ordered: true,
    items: [
      '**先召回，再扩展**：用混合召回的 top-k 当种子，不要一上来就全图遍历。',
      '**扩展结果只补位**：项目 05 用 `1/(60+hop)` 作为扩展块的内部排序分，追加在 RRF 结果之后；它不参与 RRF 求和，只负责「不漏」。',
      '**同一套过滤**：租户、状态、角色必须与向量路一致，否则图谱会变成越权入口。',
      '**限量限深**：最多 2 跳、最多 3 条；把 `hop` 写进结果，排障时能看出是几跳补的。',
      '**扩展后统一 rerank**：关系块与文本块一起进候选池，由 rerank 决定最终顺序。'
    ]
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '什么时候该停',
    text: '如果加了图谱，评估集上的 recall 只涨 1–2 个点、P95 却涨了 100ms，就不值得进主链路。把图谱做成可选开关，按 query 类型路由：只有多跳类 query 才开扩展。'
  },
  { kind: 'demo', id: 'retrieval-pipeline' },
  {
    kind: 'p',
    text: '图谱扩展发生在检索闭环之后：前面的 embed、top-k、阈值都不变，扩展只是把关系块追加进候选。回到实验台确认这一点——你调的还是 query 向量与 top-k，图不会改变相似度的算法。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 13 条 PASS：无图 top-2 只有登录块，有图多出 `d-account-recover` 且 `source=graph`',
      '第 14 条 PASS：acme 的扩展结果不含 `g-*`；会员 query 扩展开关前后结果一致',
      '能说出业务本体四步，并给客服域各举一个例子',
      '能写出一个带租户过滤与 `LIMIT` 的两跳 Cypher',
      '能解释为什么图谱结果不参与 RRF 头部竞争'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一张「什么时候值得上图谱」的判断表、一套四步本体建模法、一段两跳 Cypher 与一条扩展纪律（限深、限量、同过滤）。下一篇 6.6 回到数据入口：文档怎么解析、怎么切、怎么异步入库而不重复。'
  },
  {
    kind: 'exercise',
    title: '6.5 练习：让关系可用但不失控',
    items: [
      {
        id: 's6-5-e1',
        level: '基础',
        question:
          '给项目 05 增加一条 `d-pay-fail → d-refund-timing` 的 `references` 边，跑 demo 第 13 条，观察扩展结果。',
        hint: '种子是登录块，不会走到支付；换 query「支付失败怎么排查」再看。',
        answer:
          '「支付失败怎么排查」的扩展结果会多出退款到账块，`source=graph`，但排序仍在首轮结果之后。',
        solution:
          '关系边只影响候选，不影响首轮相似度；要看扩展是否生效，检查 `source` 与 `hop`，不要只看最终 top-1。'
      },
      {
        id: 's6-5-e2',
        level: '改造',
        question:
          '把扩展改成「只有 query 命中多跳关键词时才开启」，写出路由条件与降级。',
        hint: '关键词只能当粗筛；更稳的是让分类器或模型判断。',
        answer:
          '命中「引用 / 关联 / 变更后 / 流程」等词时开扩展；扩展超时或为空则回退混合结果。',
        solution:
          '路由要可观测：记录开启率与扩展命中率。全量开启会让无关 query 也多一次图查询。'
      },
      {
        id: 's6-5-e3',
        level: '设计',
        question:
          '设计客服域的本体：列出 4 类实体、3 类关系、2 条约束，并说明哪些字段必须进检索过滤。',
        hint: '实体要稳定、可枚举；关系要能解释「为什么相关」。',
        answer:
          '实体：政策、订单、支付渠道、会员等级；关系：引用、依赖、适用于；约束：id 唯一、跨租户不连边；过滤：tenantId、status、roles。',
        solution:
          '不要把「退款金额 > 5000」这类业务规则做成实体；它是规则，放代码或规则引擎，图只存关系。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'GraphRAG 适合什么场景？',
        '多跳关系、实体导航、全局摘要；单跳 FAQ 与没有关系数据的场景不该上。'
      ],
      [
        '业务本体怎么建模？',
        '四步：实体、关系、属性、约束；先覆盖稳定可枚举的业务对象，再补关系强度与时效。'
      ],
      [
        '规则与风险边界怎么表达？',
        '结构放图里（引用、依赖、升级），权限与金额规则放代码/规则引擎；图遍历结果必须再过一次可见性过滤。'
      ],
      [
        'GraphRAG 和向量检索怎么配合？',
        '向量与 BM25 负责首轮召回，图谱从种子出发补关系块，最后统一 rerank；图谱不参与主排序。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：为什么图遍历要限深限量？',
    text: '高连接度实体的两跳邻域可能覆盖半库，遍历成本与噪声都会爆炸；跨租户边还会带来越权风险。工程上用「类型限定 + 深度上限 + 条数上限 + 可见性过滤」四件套，把扩展变成可控的补位。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'Neo4j Cypher',
        href: 'https://neo4j.com/docs/cypher-manual/current/',
        note: 'MATCH、变长路径与约束语法'
      },
      {
        label: 'Microsoft GraphRAG',
        href: 'https://microsoft.github.io/graphrag/',
        note: 'Local / Global search 与社区摘要'
      },
      {
        label: 'Neo4j GraphRAG',
        href: 'https://neo4j.com/docs/neo4j-graphrag-python/current/',
        note: '检索器与图谱构建的参考实现'
      },
      {
        label: 'rag-algorithms：图检索',
        href: 'https://belos-street.github.io/kb-vault/artificial-intelligence/agent/rag-algorithms/README.html',
        note: '图算法与社区发现的细节'
      }
    ]
  }
]
