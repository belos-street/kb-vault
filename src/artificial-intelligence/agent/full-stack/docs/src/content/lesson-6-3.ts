import type { Block } from '../data/types.ts'

export const lesson63: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**混合召回**。6.1 / 6.2 解决了「向量存哪、索引怎么调」，但向量有一个天生短板：订单号、发票号、错误码这类精确词，它只能靠语义猜。这一篇把 BM25 接进来，用 RRF 把两路名次合起来；`Retriever` 接口不变，`mode` 多一个取值。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '稀疏召回与稠密召回',
    text: 'BM25 是稀疏召回：按词频与逆文档频率打分，词不在词典里就没有分。向量是稠密召回：把整段文本压成一个点，按方向接近程度打分。前者强在精确词与可解释性，后者强在同义改写与跨语言。混合召回不是「两个都开」，而是「各负责一段，再按名次融合」。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-05 && bun run demo`，21 个 PASS；本篇重点看第 7–9 条',
      '`hybrid-fusion` 实验台能切换三个 query，并开关 rerank',
      '示例里 BM25 是纯 TS 实现，生产替身是 ES；分词差异会在结果里体现',
      '时间预算：正文约 42 分钟，实验与 4 道练习约 48 分钟'
    ]
  },
  { kind: 'h2', text: '先看向量在哪一类 query 上失手' },
  {
    kind: 'table',
    head: ['query 类型', '例子', '向量', 'BM25'],
    rows: [
      [
        '精确编号',
        'ORD-1024 签收了吗',
        '只认识「签收」，编号没有语义',
        '整词命中，直接排第一'
      ],
      ['错误码', 'ERR_4021 怎么处理', '拆分后近似噪声', '精确匹配'],
      [
        '条款号',
        '第 3.2 条退款期限',
        '「第 3.2 条」几乎无区分度',
        '编号 + 关键词双命中'
      ],
      [
        '口语改写',
        '钱什么时候退回来',
        '同义语义可命中',
        '没有「退款」就零命中'
      ],
      ['跨语言', 'refund policy', '多语言模型可跨语言', '中文分词器不认识英文']
    ]
  },
  {
    kind: 'p',
    text: '项目 05 的第 7 条断言就是第一行：query `ORD-1024 签收` 下，向量 top-1 是物流时效（因为「签收」），BM25 能精确命中订单块；混合后订单块排第一。这不是调参能解决的，是召回机制不同。'
  },
  { kind: 'h2', text: 'ES 是一等公民，不是可选项' },
  {
    kind: 'p',
    text: '只要业务里存在编号、条款、专有名词与中文分词，ES 就应该进主链路。它负责 BM25、过滤与聚合，向量库负责语义；两边都返回 top-N，再融合。先看 mapping：分析器决定「怎么切词」，比调参重要得多。'
  },
  {
    kind: 'code',
    title: 'mapping：中文分词与过滤字段',
    lang: 'json',
    code: String.raw`{
  "mappings": {
    "properties": {
      "title":     { "type": "text", "analyzer": "ik_max_word" },
      "content":   { "type": "text", "analyzer": "ik_max_word" },
      "tenant_id": { "type": "keyword" },
      "doc_type":  { "type": "keyword" },
      "status":    { "type": "keyword" },
      "roles":     { "type": "keyword" },
      "version":   { "type": "integer" }
    }
  }
}`,
    caption:
      '`ik_max_word` 是分词插件；没有 ik 时，可换官方的 `smartcn` 插件，或先用 bigram 兜底。`keyword` 字段用于过滤与精确匹配，不要拿 `text` 做 `term` 查询。'
  },
  {
    kind: 'code',
    title: '查询：must 打分，filter 过滤',
    lang: 'json',
    code: String.raw`{
  "query": {
    "bool": {
      "must": [
        {
          "multi_match": {
            "query": "ORD-1024 退款",
            "fields": ["title^2", "content"],
            "minimum_should_match": "60%"
          }
        }
      ],
      "filter": [
        { "term":  { "tenant_id": "acme" } },
        { "term":  { "status": "published" } },
        { "terms": { "roles": ["agent"] } }
      ]
    }
  },
  "size": 20
}`,
    caption:
      '`filter` 不参与打分，可被缓存，也不会拉高 `_score`；租户与权限放这里。`minimum_should_match` 防止长 query 被单个词带偏。'
  },
  {
    kind: 'table',
    head: ['BM25 参数', '默认', '调大之后', '什么时候动'],
    rows: [
      ['`k1`', '1.2', '词频饱和更慢，长文档更吃香', '文档长度差异大时'],
      ['`b`', '0.75', '长度归一化更强', '短 query、短文档为主时'],
      [
        '`minimum_should_match`',
        '未设',
        '命中词要求更严',
        'query 很长、噪声多时'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'info',
    title: '中文分词决定 BM25 的上限',
    text: '`ik_max_word` 索引时细粒度、`ik_smart` 查询时粗粒度，是常见组合；没有分词插件时，bigram 也能用，但召回高、精度低，要靠 rerank 收。项目 05 的纯 TS BM25 就是 bigram + 英文整词，示例里够用，生产不要自己写。'
  },
  { kind: 'h2', text: 'RRF：只按名次融合' },
  {
    kind: 'p',
    text: '两路分数量纲不同：cosine 在 0–1，BM25 可以到几十。直接相加会被 BM25 吞掉，归一化又会随 query 波动。RRF 换了个思路：不看分数，只看名次。'
  },
  {
    kind: 'math',
    latex: String.raw`\operatorname{RRF}(d) = \sum_{i=1}^{m} \frac{1}{k + \operatorname{rank}_i(d)} \qquad k = 60`,
    caption:
      '`rank_i(d)` 是文档 d 在第 i 路的名次（从 1 开始）；没有出现在某一路就没有这一项。`k` 是平滑常数，越大越弱化头部差异。'
  },
  {
    kind: 'example',
    title: '手算一次：x1 为什么反超 x3',
    problem:
      '向量路顺序是 `x1, x2, x3`，BM25 路顺序是 `x3, x1, x2`。用 `k=60` 算 RRF，排个序。',
    steps: [
      '`x1`：向量第 1 + BM25 第 2 → `1/61 + 1/62 ≈ 0.01639 + 0.01613 = 0.03252`。',
      '`x3`：向量第 3 + BM25 第 1 → `1/63 + 1/61 ≈ 0.01587 + 0.01639 = 0.03226`。',
      '`x2`：向量第 2 + BM25 第 3 → `1/62 + 1/63 ≈ 0.01613 + 0.01587 = 0.03200`。'
    ],
    answer:
      '排序为 `x1, x3, x2`。x3 虽然在一路排第一，但另一路排第三；x1 两路都靠前，融合后胜出。这就是 RRF 的「共识」偏好，也是它比加权稳的原因。'
  },
  {
    kind: 'table',
    head: ['融合方式', '优点', '代价', '什么时候用'],
    rows: [
      [
        'RRF',
        '不需要标定分数、对量纲不敏感',
        '丢掉分数差距信息',
        '默认起点，双路异构'
      ],
      [
        '加权求和',
        '能表达「更信向量」',
        '要归一化 + 调权重',
        '有评估集、同构分数'
      ],
      ['学习排序', '效果上限高', '要标注、要训练', '数据量大且长期迭代']
    ]
  },
  {
    kind: 'code',
    title: 'src/retrieval.ts：RRF 与精确词加权',
    lang: 'ts',
    code: String.raw`export function rrfFuse(lists, k = 60) {
  const merged = new Map()
  const scores = new Map()
  for (const list of lists) {
    list.hits.forEach((hit, index) => {
      if (!merged.has(hit.chunkId)) {
        merged.set(hit.chunkId, { ...hit, source: list.source })
      }
      const current = scores.get(hit.chunkId) ?? 0
      scores.set(hit.chunkId, current + 1 / (k + index + 1))
    })
  }
  return [...merged.values()]
    .map((hit) => ({ ...hit, score: scores.get(hit.chunkId) ?? 0 }))
    .sort((left, right) =>
      right.score - left.score ||
      left.chunkId.localeCompare(right.chunkId)
    )
}

// 精确编号在融合结果里加权，不替代 BM25
function exactTermBoost(question, hits) {
  const terms = [...new Set(tokenize(question))]
    .filter((token) => token.length >= 4 && /[0-9]/.test(token))
  if (terms.length === 0) return hits
  return hits
    .map((hit) =>
      terms.some((term) => hit.text.toLowerCase().includes(term))
        ? { ...hit, score: hit.score + 0.01 }
        : hit
    )
    .sort((left, right) => right.score - left.score)
}`,
    caption:
      '`source` 记录这一条来自哪一路，排障时能看出是 BM25 救的还是向量救的。精确词加权只加在混合之后，不替代 BM25。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: 'RRF 的盲点',
    text: 'RRF 不看分数，所以「一路 0.99、另一路 0.51」和「一路 0.51、另一路 0.50」在它眼里差不多。对精度要求高的场景，先用 RRF 做基线，再用评估集决定要不要换加权或学习排序；不要一上来就调权重。'
  },
  { kind: 'h2', text: '三路以上怎么扩展' },
  {
    kind: 'p',
    text: '项目 05 的主链路是两路：向量与 BM25 进 RRF，图谱扩展（6.5）在融合之后追加，**不参与 RRF 求和**，只补关系块。固定顺序是：**向量 / BM25 各自召回 → 去重 → RRF → 图扩展 → rerank → 截断**。'
  },
  {
    kind: 'list',
    ordered: true,
    items: [
      '**每路限额**：向量 20、BM25 20；图谱作为补充候选最多 3 条，不占用 RRF 名次。',
      '**按 chunkId 去重**：同一块被两路召回时只保留一份，RRF 自动累加分值。',
      '**过滤先于融合**：租户、角色、状态在每一路都要生效，不能等融合后再筛。',
      '**rerank 只吃融合后的池子**：向量 + BM25 的融合结果加图谱补位，20–50 条足够。'
    ]
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '什么时候不值得混合',
    text: '语料只有几十条、query 全是口语、没有精确词需求时，单路向量加 rerank 就够了；ES 的运维成本换不来收益。反过来，只要出现订单号、错误码、条款号，或者中文分词明显影响命中，就该把 BM25 加回来。'
  },
  { kind: 'demo', id: 'hybrid-fusion' },
  {
    kind: 'p',
    text: '先把 query 切到 `ORD-1024 签收`：向量列把物流块排第一、订单块第二；BM25 把订单块排第一；两路名次正好打平，RRF 之后再靠精确词加权把订单块顶到第一。再切到 `发票抬头合同主体` 打开 rerank：融合后抬头块已在第一，rerank 会进一步拉开分差——这正是 6.4 的主题。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 7 条 PASS：`vector top1=d-logi-sla`，`hybrid top1=d-order-query`',
      '第 8 条 PASS：两路名次融合后顺序为 `x1,x3,x2`',
      '第 9 条 PASS：acme 的 BM25 不含 `g-*`，globex 的混合结果全是 `g-*`',
      '`bun run eval` 的 recall@5 仍为 1.000，说明加 BM25 没有破坏原有召回',
      '能说出 RRF 为什么不需要分数归一化，以及它的盲点'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一份 ES mapping 与 bool 查询、一个 RRF 实现、一张「两路 + 图扩展」清单，以及「什么时候不值得混合」的判断。下一篇 6.4 在召回之后加两道工序：rerank 把候选排准，查询改写把召不回的补回来。'
  },
  {
    kind: 'exercise',
    title: '6.3 练习：把两路接起来',
    items: [
      {
        id: 's6-3-e1',
        level: '基础',
        question:
          '在 `hybrid-fusion` 里把 query 改成 `ORD-1024`（去掉「签收」），观察三列结果。',
        hint: '向量侧所有块都是 0 分；BM25 只认识 `ord-1024`。',
        answer: '向量列无命中，BM25 第一是订单块，RRF 第一也是订单块。',
        solution:
          '这说明精确编号场景下 BM25 是主路，向量是补位；反过来，口语 query 时两路角色互换。'
      },
      {
        id: 's6-3-e2',
        level: '改造',
        question:
          '把 RRF 的 `k` 从 60 改成 1 和 1000，观察头部排序变化，并解释原因。',
        hint: '`k` 越小，第 1 名与第 2 名的分值差越大。',
        answer:
          '`k=1` 时头部名次权重更极端，单路第一更容易胜出；`k=1000` 时各路名次差距被压平，共识更重要。',
        solution:
          '`k` 是平滑常数，不是「取前 k 条」。先用 60 做基线，再按评估集微调。'
      },
      {
        id: 's6-3-e3',
        level: '排障',
        question:
          '接入 ES 后，中文 query 的 BM25 结果明显变差，向量结果正常。列出三种原因。',
        hint: '从分词器、字段类型、查询构造三个方向查。',
        answer:
          '分词器与索引时不一致 / `text` 字段用了 `term` 查询 / `minimum_should_match` 过严或 query 被拆成单字。',
        solution:
          '用 `_analyze` 看 query 与文档各自被切成什么；确认 `keyword` 与 `text` 没混用；再看 `must` 与 `filter` 是否放错。'
      },
      {
        id: 's6-3-e4',
        level: '设计',
        question:
          '业务同时有订单号、政策条款和口语问题，设计「两路召回 + 图扩展」方案，给出限额与失败降级。',
        hint: '按「路 / 负责 / 限额 / 失败时」四列写。',
        answer:
          '向量 20 + BM25 20 → RRF；图扩展最多补 3 条；rerank 20 条后截断。任一路超时用另一路，图扩展失败直接跳过，全部失败走拒答。',
        solution:
          '不要把图扩展塞进 RRF 求和，它只补首轮之外的候选；两路并行召回、统一超时预算，失败要标记 `degraded`。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        '有了向量为什么还要 BM25？',
        '向量只解决语义相似，订单号、错误码、条款号这类精确词需要字面匹配；两路负责的 query 类型不同。'
      ],
      [
        '双路召回怎么融合？',
        '默认 RRF：只按名次累加 `1/(k+rank)`，不需要分数归一化；有评估集再考虑加权或学习排序。'
      ],
      [
        'RRF 的 k 是什么？',
        '平滑常数，常用 60；越小越突出头部名次，越大越强调多路共识。'
      ],
      [
        '三路以上怎么扩展？',
        '每路限额、按 chunkId 去重、过滤先于融合、融合后统一 rerank；图谱这类关系路只做补充，不参与主排序。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：ES 和向量库能合并成一个吗？',
    text: '新版本 ES 同时支持 BM25 与向量检索，也能做 RRF，工程上可以合并部署；但向量库在索引类型、量化与多租户隔离上更专。选型看团队运维能力与规模，不要为了「少一个服务」牺牲召回。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'Elasticsearch BM25',
        href: 'https://www.elastic.co/guide/en/elasticsearch/reference/current/index-modules-similarity.html',
        note: 'similarity 与 k1 / b'
      },
      {
        label: 'Elasticsearch RRF',
        href: 'https://www.elastic.co/guide/en/elasticsearch/reference/current/rrf.html',
        note: '原生 RRF 检索器与参数'
      },
      {
        label: 'Qdrant Hybrid Queries',
        href: 'https://qdrant.tech/documentation/concepts/hybrid-queries/',
        note: 'prefetch + fusion 的写法'
      },
      {
        label: 'Milvus Full Text Search',
        href: 'https://milvus.io/docs/full-text-search.md',
        note: 'BM25 与稀疏向量'
      }
    ]
  }
]
