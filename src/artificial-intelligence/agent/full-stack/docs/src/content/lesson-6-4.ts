import type { Block } from '../data/types.ts'

export const lesson64: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**排序与改写**。6.3 把两路召回合起来，但融合只负责「把可能相关的块捞进池子」，不保证答案排在第一。这一篇做两道工序：先用 rerank 把候选池排准，再用查询改写把「压根没召回」的问题补回来。`Retriever` 仍然只多两个参数：`rerank` 与改写后的 query。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: '召回与排序是两件事',
    text: '召回决定「答案在不在池子里」，排序决定「答案排第几」。rerank 只能改第二件事：候选池里没有的块，cross-encoder 再强也排不出来。所以先保 recall@20，再谈 rerank 的收益。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '在 `docs/` 下执行 `cd examples/project-05 && bun run demo`，21 个 PASS；本篇重点看第 10–12 条',
      '`hybrid-fusion` 实验台能打开 rerank 开关，观察 gold 名次变化',
      '示例的 rerank 是词覆盖 + 短语命中，不是真模型；指标口径与真实模型一致',
      '时间预算：正文约 42 分钟，实验与 4 道练习约 48 分钟'
    ]
  },
  { kind: 'h2', text: '两阶段：bi-encoder 召回，cross-encoder 排序' },
  {
    kind: 'table',
    head: ['阶段', '模型形态', '能不能预计算', '目标', '成本'],
    rows: [
      [
        '召回',
        'bi-encoder：query 与 doc 各自编码',
        '能，doc 向量离线建索引',
        '别漏，recall 优先',
        '每次查询一次向量检索'
      ],
      [
        '排序',
        'cross-encoder：query 与 doc 拼在一起打分',
        '不能，必须在线算',
        '排准，precision 优先',
        '候选数 × 一次前向'
      ]
    ]
  },
  {
    kind: 'p',
    text: '为什么 cross-encoder 更准？因为它能看到 query 与 doc 的逐词交互，而不是两个向量的夹角。代价是每个候选都要跑一次模型，所以只能对 20–50 条候选做，不能对全库做。'
  },
  {
    kind: 'math',
    latex: String.raw`\operatorname{MRR} = \frac{1}{\left|Q\right|}\sum_{q=1}^{\left|Q\right|}\frac{1}{\operatorname{rank}_q}`,
    caption:
      '`rank_q` 是第一条相关结果的名次。MRR 只看第一条命中的位置，适合「用户只看 top-1」的客服场景。'
  },
  {
    kind: 'example',
    title: '手算一次：rerank 把 MRR 从 0.61 提到 0.83',
    problem:
      '三条 query 的 gold 名次原本是 1、3、2；rerank 后变成 1、1、2。算两次 MRR。',
    steps: [
      'rerank 前：`(1/1 + 1/3 + 1/2) / 3 = (1 + 0.333 + 0.5) / 3 ≈ 0.611`。',
      'rerank 后：`(1/1 + 1/1 + 1/2) / 3 = 2.5 / 3 ≈ 0.833`。',
      '收益来自第 3 名提到第 1 名；如果 gold 根本不在候选池，MRR 一点都不会变。'
    ],
    answer:
      '用名次算收益，不要用分数。不同 rerank 模型的分数不可比，唯一可比的是「同一批 query 上的名次变化」。'
  },
  { kind: 'h2', text: 'rerank 的工程约束' },
  {
    kind: 'table',
    head: ['方案', '代表', '延迟', '成本', '适合'],
    rows: [
      [
        '本地 cross-encoder',
        'bge-reranker 系列',
        '中（GPU 快、CPU 慢）',
        '一次性部署 + 算力',
        '数据不出域、量大'
      ],
      [
        '托管 rerank API',
        'Cohere Rerank 等',
        '低到中',
        '按调用量计费',
        '不想运维模型、量可控'
      ],
      [
        'LLM listwise rerank',
        '让模型给候选排序',
        '高',
        '高（token 多）',
        '候选少、需要解释理由'
      ],
      ['不 rerank', '首轮排序直接用', '最低', '无', '首轮已稳定、预算紧']
    ]
  },
  {
    kind: 'p',
    text: '选型顺序建议：先用本地或托管 cross-encoder 建立收益基线，再评估 LLM rerank 是否值得多花的钱；LLM 排序的稳定性与延迟波动都更大，不适合高频在线链路。'
  },
  {
    kind: 'table',
    head: ['约束', '建议', '原因'],
    rows: [
      ['候选池', '20–50 条', '再大延迟线性涨，收益递减'],
      ['批处理', '一次 8–16 条', '吃满 GPU / 减少往返'],
      ['超时', '100–300ms，超时回退首轮', 'rerank 不能拖垮整次检索'],
      ['缓存', '按 query + chunkId 缓存', '高频问题重复打分很浪费'],
      ['降级', '失败返回首轮排序并标记', '宁可少排准，不要 5xx']
    ]
  },
  {
    kind: 'code',
    title: 'src/retrieval.ts：带预算的 rerank',
    lang: 'ts',
    code: String.raw`export async function rerankWithBudget(query, hits, options = {}) {
  const limit = options.limit ?? 20
  const pool = hits.slice(0, limit)
  const rest = hits.slice(limit)
  if (pool.length === 0) return { hits, input: 0, timedOut: false }

  const rerank = async () => {
    if (options.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs))
    }
    return rerankHits(query, pool)
  }
  const timeoutMs = options.timeoutMs ?? 200
  let timer = null
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs)
  })
  const result = await Promise.race([rerank(), timeout])
  if (timer) clearTimeout(timer)
  if (result === 'timeout') {
    return { hits, input: pool.length, timedOut: true }
  }
  return { hits: [...result, ...rest], input: pool.length, timedOut: false }
}`,
    caption:
      '只对前 `limit` 条打分，剩余部分原样接在后面；超时直接返回首轮排序。第 12 条断言同时验证了 `input=20` 与超时回退。'
  },
  {
    kind: 'note',
    tone: 'warn',
    title: 'rerank 分数不是相似度',
    text: 'cross-encoder 输出的是「这条 doc 与这个 query 的相关性」，不同模型、不同批次的分数不可比，也不该拿来当拒答阈值。拒答仍用首轮召回分或单独的判别模型。'
  },
  { kind: 'h2', text: '查询改写：把召不回的补回来' },
  {
    kind: 'table',
    head: ['手法', '做什么', '解决什么', '代价'],
    rows: [
      [
        '同义词扩展',
        '把「钱」扩成「退款 / 到账」',
        '口语与术语的鸿沟',
        '规则维护；扩错会引入噪声'
      ],
      [
        'Multi-query',
        '生成 2–3 个改写，分别召回后合并',
        '表达差异、单 query 覆盖不足',
        '多几次检索 + 一次模型调用'
      ],
      [
        'HyDE',
        '先生成假设答案，再用它去检索',
        '问题短、文档长的语义落差',
        '幻觉会被带进检索；要保留原 query'
      ],
      [
        'Step-back',
        '先问一个更抽象的问题再检索',
        '需要背景知识的多跳问题',
        '多一次模型调用，可能跑偏'
      ]
    ]
  },
  {
    kind: 'code',
    title: '多查询召回：原始 query 永远保留',
    lang: 'ts',
    code: String.raw`const queries = [...new Set(rewriteQueries(question))]
const merged = new Map()

for (const text of queries) {
  const hits = await retriever.search(
    { ...query, text },
    { k: 10, mode: 'vector' }
  )
  for (const hit of hits) {
    const current = merged.get(hit.chunkId)
    if (!current || hit.score > current.score) {
      merged.set(hit.chunkId, hit)
    }
  }
}

const candidates = [...merged.values()]
  .sort((left, right) => right.score - left.score)
  .slice(0, 20)`,
    caption:
      '去重按 `chunkId`，同一块被多次召回只留最高分。改写只扩大召回，不改变排序；排序仍交给 RRF 或 rerank。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '改写要有上限',
    text: '3 条 query 是常见上限：延迟、成本与噪声都可控。改写结果里必须保留原 query——模型改写可能把「ORD-1024」改没，精确编号就再也召不回来。'
  },
  { kind: 'h2', text: '组合顺序与预算' },
  {
    kind: 'diagram',
    title: '一次查询的完整链路：改写 → 召回 → 融合 → rerank',
    caption:
      '改写与 rerank 都是可选工序；任一步超时都回退到上一阶段的结果。拒答判断仍用首轮召回分，不用 rerank 分。',
    width: 920,
    height: 300,
    nodes: [
      {
        id: 'query',
        label: '用户 query',
        sub: '原样保留',
        x: 16,
        y: 120,
        w: 130,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'rewrite',
        label: '查询改写',
        sub: '最多 3 条',
        x: 176,
        y: 120,
        w: 140,
        h: 54,
        tone: 'violet'
      },
      {
        id: 'recall',
        label: '混合召回',
        sub: '每路 20 条',
        x: 346,
        y: 120,
        w: 150,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'fuse',
        label: 'RRF 融合',
        sub: 'chunkId 去重',
        x: 526,
        y: 120,
        w: 140,
        h: 54,
        tone: 'blue'
      },
      {
        id: 'rerank',
        label: 'rerank',
        sub: 'top-20 → top-5',
        x: 696,
        y: 120,
        w: 150,
        h: 54,
        tone: 'accent'
      },
      {
        id: 'fallback',
        label: '回退上一阶段',
        sub: '超时 / 失败',
        x: 526,
        y: 226,
        w: 150,
        h: 48,
        tone: 'muted'
      }
    ],
    edges: [
      { from: 'query', to: 'rewrite' },
      { from: 'rewrite', to: 'recall' },
      { from: 'recall', to: 'fuse' },
      { from: 'fuse', to: 'rerank' },
      { from: 'rerank', to: 'fallback', dashed: true },
      { from: 'rewrite', to: 'fallback', dashed: true }
    ]
  },
  {
    kind: 'table',
    head: ['工序', '预算', '超时后的行为'],
    rows: [
      ['查询改写', '一次模型调用，200–400ms', '只用原 query'],
      ['双路召回', '并行，50–150ms', '哪路失败用另一路'],
      ['RRF', '< 1ms', '不会失败'],
      ['rerank', '100–300ms', '回退 RRF 排序，标记 `degraded`']
    ]
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '什么时候不值得 rerank',
    text: '候选池本来就只有 5 条、首轮 top-1 已经稳定、或者 P95 预算小于 200ms 时，rerank 的收益抵不过延迟。先用评估集量「rerank 前后 MRR 差多少」，再决定是否上线。'
  },
  { kind: 'demo', id: 'hybrid-fusion' },
  {
    kind: 'p',
    text: '选「发票抬头合同主体」，先关 rerank：融合列的第一与第二分差很小；打开 rerank，抬头块的分差被短语命中拉开。再选「ORD-1024 签收」：rerank 不会改变订单块的第一，因为精确词已经在首轮决定了胜负——这就是「rerank 只做精排」的边界。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run demo` 第 10 条 PASS：rerank 前 top-1 是 `generic`，rerank 后是 `exact`',
      '第 11 条 PASS：`钱多久能回来` 原查询 0 条，改写后召回 5 条',
      '第 12 条 PASS：30 条候选中 rerank 只打分 20 条；超时回退首轮顺序',
      '能算出 rerank 前后 MRR 的变化，并解释 gold 不在候选池时为什么没收益',
      '能说出 HyDE / multi-query / step-back 各自解决什么问题'
    ]
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走一套两阶段检索（召回 20 → rerank 5）、一个带超时回退的 rerank 封装、一份改写上限与预算表。下一篇 6.5 换一个视角：当问题需要跨文档跳转时，向量与 BM25 都不够，得让图谱补关系。'
  },
  {
    kind: 'exercise',
    title: '6.4 练习：把精排与改写调稳',
    items: [
      {
        id: 's6-4-e1',
        level: '基础',
        question:
          '把 `demo.ts` 第 12 条里的 `limit: 20` 改成 5，并同步把断言 `capped.input === 20` 改成 5；跑一遍 demo，说明为什么只改函数默认值没有用。',
        hint: 'demo 显式传了 `limit`，默认值只在调用方不传时生效。',
        answer:
          '`input=5`，返回仍是 30 条：前 5 条重排，后 25 条保持首轮顺序。只改默认值不会生效，因为调用处写死了 `limit: 20`。',
        solution:
          '这不是「只返回 5 条」，而是「只重排 5 条」。最终截断由 `k` 决定，别把 `limit` 当 `k`。'
      },
      {
        id: 's6-4-e2',
        level: '改造',
        question:
          '给 rerank 加一个失败降级：模型抛错时返回首轮排序，并在结果里标记 `degraded`。',
        hint: '用 `try/catch` 包住 rerank；不要吞掉错误，写日志或打点。',
        answer:
          '捕获异常后返回 `{ hits, input, timedOut: false, degraded: true }`，调用方据此决定是否提示「结果未精排」。',
        solution:
          '降级要可观测：记录失败率与耗时。静默回退会让「排序变差」变成无法归因的线上问题。'
      },
      {
        id: 's6-4-e3',
        level: '排障',
        question:
          '上线 rerank 后，P95 从 120ms 涨到 900ms，召回指标没变。列出三种原因与处理顺序。',
        hint: '从候选数、批大小、超时与并发四个方向查。',
        answer: '候选池过大 / 逐条调用未批量 / 超时未生效 / 并发打满 GPU。',
        solution:
          '先看 `input` 条数与批大小，再看超时是否真的取消请求，最后看并发与队列；先限流，再谈换模型。'
      },
      {
        id: 's6-4-e4',
        level: '设计',
        question:
          '为客服知识库设计查询改写策略：哪些 query 改写、改写几条、失败怎么办。',
        hint: '按「query 类型 → 是否改写 → 上限 → 降级」写。',
        answer:
          '口语/短 query 改写 2 条，编号类不改写，多跳问题用 step-back；改写失败只用原 query，最多 3 条。',
        solution:
          '编号类 query 改写容易丢精确词，直接跳过；改写结果要缓存并按 query 指纹失效。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'rerank 为什么有效？',
        'cross-encoder 能看到 query 与 doc 的逐词交互，比双塔的向量夹角更准；代价是不能预计算，只能对少量候选在线打分。'
      ],
      [
        'rerank 和召回的关系？',
        '召回决定答案在不在池子里，rerank 只决定排第几；池子里没有的块，rerank 救不回来。'
      ],
      [
        '什么时候不值得 rerank？',
        '候选少、首轮 top-1 已稳定、P95 预算小于 200ms，或没有评估集证明 MRR 有提升时。'
      ],
      [
        'HyDE 的原理与风险？',
        '先生成假设答案再检索，用答案的语言风格弥补 query 太短；风险是幻觉被带进检索，必须保留原 query 兜底。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：多查询改写和 RRF 怎么配合？',
    text: '改写负责「多召回几路」，RRF 负责「把多路名次合起来」。顺序是：每条改写各召回 top-N → 按 chunkId 去重 → RRF → rerank。不要先 rerank 再融合，否则每条改写都要跑一次 cross-encoder，成本翻倍。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'BGE Reranker',
        href: 'https://huggingface.co/BAAI/bge-reranker-v2-m3',
        note: 'cross-encoder 重排模型与用法'
      },
      {
        label: 'Cohere Rerank',
        href: 'https://docs.cohere.com/docs/rerank',
        note: '托管 rerank 的输入输出与计费'
      },
      {
        label: 'LangChain Retrieval',
        href: 'https://docs.langchain.com/oss/javascript/langchain/retrieval',
        note: '检索器与后处理接口'
      },
      {
        label: 'HyDE 论文',
        href: 'https://arxiv.org/abs/2212.10496',
        note: '假设文档检索的原理'
      }
    ]
  }
]
