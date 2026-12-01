import type { Block } from '../data/types.ts'

export const lesson31: Block[] = [
  {
    kind: 'p',
    text: '这一篇只加一个变量：**检索闭环**。不装 Docker、不装数据库，只用一个 Embedding API Key，把「文档 → 向量 → 相似度 → top-k → 带引用的检索结果」跑通（生成与引用话术在项目 03，3.3 只做评估）。先把检索手感建立起来，再谈向量库。'
  },
  {
    kind: 'note',
    tone: 'definition',
    title: 'Embedding 是什么',
    text: 'Embedding 是把一段文本映射成一个定长向量。语义相近的文本，向量方向更接近。维度由模型决定（常见 768 / 1024 / 1536），本讲不推导模型，只把它当成一个「把文本变成坐标」的函数。'
  },
  { kind: 'h2', text: '先看闭环：chunk → embed → cosine → top-k' },
  {
    kind: 'list',
    ordered: true,
    items: [
      '**chunk**：把文档切成可检索的小块，每块带一个 id。',
      '**embed**：把每个 chunk 和 query 分别变成向量。',
      '**cosine**：算 query 向量与每个 chunk 向量的相似度。',
      '**top-k**：取分数最高的 k 个 chunk，作为回答依据。',
      '**answer**：把 top-k 拼进上下文，要求模型带引用回答；本篇只做检索拼接，生成与引用话术在项目 03，3.3 只做评估；分数不够就拒答。'
    ]
  },
  {
    kind: 'diagram',
    title: '检索闭环：离线建索引，在线查 top-k',
    caption:
      '上半段离线建索引，下半段在线查询；两段必须共用同一个 Embedding 模型，否则向量空间对不上。',
    width: 920,
    height: 360,
    groups: [
      { label: '离线索引', x: 12, y: 40, w: 660, h: 104 },
      {
        label: '在线查询',
        x: 12,
        y: 212,
        w: 896,
        h: 104,
        tone: 'blue'
      }
    ],
    nodes: [
      {
        id: 'chunk',
        label: '文档 chunk',
        sub: '切分 + id',
        x: 20,
        y: 68,
        w: 170,
        h: 54
      },
      {
        id: 'embed',
        label: 'embed',
        sub: 'Embedding API',
        x: 230,
        y: 68,
        w: 170,
        h: 54,
        mono: true,
        tone: 'accent'
      },
      {
        id: 'index',
        label: '向量集合',
        sub: '内存 / 向量库',
        x: 440,
        y: 68,
        w: 180,
        h: 54,
        tone: 'violet'
      },
      {
        id: 'query',
        label: '用户问题',
        x: 20,
        y: 244,
        w: 140,
        h: 54
      },
      {
        id: 'queryEmbed',
        label: 'embed query',
        sub: '同一个模型',
        x: 190,
        y: 244,
        w: 150,
        h: 54,
        mono: true,
        tone: 'accent'
      },
      {
        id: 'cosine',
        label: 'cosine + top-k',
        sub: '与集合逐个比较',
        x: 370,
        y: 238,
        w: 180,
        h: 66,
        mono: true,
        tone: 'blue'
      },
      {
        id: 'context',
        label: '拼上下文',
        sub: 'top-k chunks',
        x: 580,
        y: 244,
        w: 160,
        h: 54
      },
      {
        id: 'answer',
        label: '带引用回答',
        sub: '分数低则拒答',
        x: 770,
        y: 244,
        w: 130,
        h: 54,
        tone: 'accent'
      }
    ],
    edges: [
      { from: 'chunk', to: 'embed' },
      { from: 'embed', to: 'index', label: '写入' },
      { from: 'query', to: 'queryEmbed' },
      { from: 'queryEmbed', to: 'cosine' },
      { from: 'index', to: 'cosine', label: '查询' },
      { from: 'cosine', to: 'context' },
      { from: 'context', to: 'answer' }
    ]
  },
  {
    kind: 'p',
    text: '为什么需要向量检索？关键词检索只会匹配字面，用户问「退款多久到账」时，文档里写的是「款项原路退回，通常 3-5 个工作日」，没有「到账」两个字也能被语义检索命中。向量检索解决的是「说法不同、意思相同」。'
  },
  { kind: 'h2', text: '内存检索：核心闭环约 50 行' },
  {
    kind: 'code',
    title: 'retrieve.ts',
    lang: 'ts',
    code: String.raw`// 内存检索：核心闭环约 50 行，零中间件，只需要一个 Embedding Key
type Chunk = { id: string; text: string; vector: number[] }

const docs = [
  { id: 'c1', text: '退款政策：签收后 7 天内可申请无理由退款，款项原路退回，通常 3-5 个工作日。' },
  { id: 'c2', text: '发票与对公转账：发票抬头需与合同主体一致，1-3 个工作日到账。' },
  { id: 'c3', text: '账号与登录：支持邮箱与手机号登录；连续 5 次密码错误会锁定 15 分钟。' },
  { id: 'c4', text: '团队与权限：管理员可邀请成员，并分配只读 / 编辑 / 管理角色。' },
  { id: 'c5', text: '数据导出与备份：支持 CSV 与 JSON 导出；每天 02:00 自动备份，保留 30 天。' }
]

const apiKey = process.env.EMBEDDING_API_KEY
const baseUrl = process.env.EMBEDDING_BASE_URL ?? 'https://api.openai.com/v1'
const model = process.env.EMBEDDING_MODEL ?? 'text-embedding-3-small'

if (!apiKey) throw new Error('缺少 EMBEDDING_API_KEY')

async function embed(text: string): Promise<number[]> {
  const response = await fetch(baseUrl + '/embeddings', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: 'Bearer ' + apiKey
    },
    body: JSON.stringify({ model, input: text })
  })
  if (!response.ok) throw new Error('embedding failed: ' + response.status)
  const data = (await response.json()) as {
    data: Array<{ embedding: number[] }>
  }
  const embedding = data.data[0]?.embedding
  // 空向量、维度异常或非有限值必须 fail closed，不能带着它们继续算相似度
  if (!embedding || embedding.length === 0) {
    throw new Error('embedding empty')
  }
  if (!embedding.every(Number.isFinite)) {
    throw new Error('embedding 含非有限值')
  }
  return embedding
}

function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error('embedding 维度不一致')
  if (!a.every(Number.isFinite) || !b.every(Number.isFinite)) {
    throw new Error('embedding 含非有限值')
  }
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0
    const y = b[i] ?? 0
    dot += x * y
    na += x * x
    nb += y * y
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb)
}

const chunks: Chunk[] = []
for (const doc of docs) {
  chunks.push({ ...doc, vector: await embed(doc.text) })
}

const query = process.argv[2] ?? '退款多久到账？'
const rawThreshold = Number(process.argv[3] ?? '0.35')
// NaN / 越界阈值会让 score < threshold 恒为 false，直接放进回答分支
if (!Number.isFinite(rawThreshold) || rawThreshold < 0 || rawThreshold > 1) {
  throw new Error('threshold 必须是 0~1 的有限数')
}
const threshold = rawThreshold
const queryVector = await embed(query)
const ranked = chunks
  .map((chunk) => ({ ...chunk, score: cosine(queryVector, chunk.vector) }))
  .sort((a, b) => b.score - a.score)

const top = ranked.slice(0, 3)
const best = top[0]

console.log('query: ' + query)
for (const item of top) {
  console.log(item.score.toFixed(3) + '  [' + item.id + '] ' + item.text)
}

if (!best || best.score < threshold) {
  console.log('拒答：没有足够依据')
} else {
  console.log('回答：根据 [' + best.id + ']，' + best.text)
}`,
    caption:
      '核心闭环约 60 行；含语料与 cosine 工具函数整段约 80 行。真实项目再加批量 embedding、缓存、重试与向量库。`0.35` 只是示例阈值，`text-embedding-3-small` 只是示例模型。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '本篇只做检索，不做生成',
    text: '代码最后只是把 best.text 拼成模板，没有调用 LLM。生成阶段、引用格式与拒答话术留到项目 03；3.3 只做评估。本篇的目标是把「检索」这条链路单独跑通、单独验证。'
  },
  { kind: 'h3', text: '公式：cosine 在算哪三个数' },
  {
    kind: 'p',
    text: '`cosine()` 里只有三个累加变量，它们正好是公式的分子与分母的两个平方项。先看清公式，再回读那 12 行循环，就不是在「抄代码」，而是在累加三个有名字的量。'
  },
  {
    kind: 'math',
    latex: String.raw`\operatorname{score}(q,c) = \cos(\vec{q},\vec{c}) = \frac{\vec{q}\cdot\vec{c}}{\lVert \vec{q}\rVert\,\lVert \vec{c}\rVert} = \frac{\sum_{i=1}^{n} q_i c_i}{\sqrt{\sum_{i=1}^{n} q_i^2}\;\sqrt{\sum_{i=1}^{n} c_i^2}}`,
    caption:
      '`n` 是向量维度（示例模型 1536 维）。分母只负责把长度除掉，分子只保留「方向对齐」这一件事。'
  },
  {
    kind: 'table',
    head: ['代码里的变量', '公式里的项', '含义'],
    rows: [
      ['`dot`', '分子 `q·c`', '逐维相乘再累加，衡量方向是否一致'],
      ['`na`', '分母 `‖q‖²`', 'q 每一维平方累加，是长度平方'],
      ['`nb`', '分母 `‖c‖²`', 'c 每一维平方累加'],
      ['`Math.sqrt(na * nb)`', '分母 `‖q‖·‖c‖`', '开方后相乘，把长度除掉'],
      [
        '`na === 0` 返回 0',
        '兜底',
        '数学上避免除以 0；空向量在 `embed()` 已提前拒绝'
      ]
    ]
  },
  {
    kind: 'example',
    title: '手算三条：0.96、0.36 与翻倍的 dot',
    problem:
      '设 `q = [0.6, 0.8, 0]`、`a = [0.8, 0.6, 0]`、`b = [0.6, 0, 0.8]`，再取 `c = 2a`。三个向量都是单位向量，只为手算能整除；真实 embedding 不会这么整齐。',
    steps: [
      '`q·a = 0.6×0.8 + 0.8×0.6 + 0 = 0.96`，`‖q‖ = ‖a‖ = 1` → `cosine = 0.96`。',
      '`q·b = 0.6×0.6 + 0 + 0 = 0.36`，长度仍是 1 → `cosine = 0.36`：方向差得远，分数就低。',
      '`q·c = 1.92`，`‖c‖ = 2` → `cosine = 1.92 / (1 × 2) = 0.96`：向量被拉长一倍，dot 翻倍，cosine 不变。'
    ],
    answer:
      '按 cosine 排序，a 与 c 并列第一、b 垫底；按 dot 排序，c 被长度顶到第一。这就是「cosine 只看方向」，也是接入向量库前必须确认 metric 的原因。'
  },
  { kind: 'h3', text: '跑一遍：五条命令覆盖三条验收' },
  {
    kind: 'code',
    title: '命令',
    lang: 'bash',
    code: String.raw`# 1. 配好 key 与服务商地址
export EMBEDDING_API_KEY=sk-xxx
export EMBEDDING_MODEL=text-embedding-3-small

# 2. 相关 query：看 top-1 与分数
bun run retrieve.ts "退款多久到账？"

# 3. 无关 query：看最高分是否明显更低（smoke）
bun run retrieve.ts "今天天气怎么样？"

# 4. 阈值调到 0.95：同一 query 走拒答分支
bun run retrieve.ts "退款多久到账？" 0.95

# 5. 非法阈值：直接报错，不进入回答分支
bun run retrieve.ts "退款多久到账？" 0.abc`,
    caption:
      '第 4 条是关键验证：阈值高于最高分时必须打印「拒答：没有足够依据」。第 5 条验证 fail closed：`Number("0.abc")` 是 `NaN`，`score < NaN` 恒为 false，不拦就会误入回答分支。'
  },
  {
    kind: 'checklist',
    title: '运行前检查',
    items: [
      '`EMBEDDING_API_KEY` 已设置；`EMBEDDING_BASE_URL` / `EMBEDDING_MODEL` 与服务商一致',
      '`bun run retrieve.ts 退款多久到账？` 能打印 3 条候选与分数',
      '`bun run retrieve.ts 今天天气怎么样？` 的真实 API 结果只做 smoke：看排序与拒答分支，不断言固定分数；CI 用上面的 fake 断言'
    ]
  },
  {
    kind: 'note',
    tone: 'warn',
    title: '逐条 embed 只适合学习',
    text: '真实项目要批量 embedding、缓存、失败重试与增量更新。逐条调用在 5 条文档时没问题，到 1000 条就会又慢又贵。这个差距由阶段六的入库流水线补齐。'
  },
  {
    kind: 'note',
    tone: 'info',
    title: '真实分数不能当固定断言',
    text: '同一个 query 的绝对分数会随 embedding 模型、服务商与语料版本变化。验收只断言「相关 query 的 top-1 是 gold」与「阈值调高后走拒答」，不要断言固定小数。需要在 CI 里稳定复现时，用 deterministic fake embedding（按关键词构造向量）替代真实 API，真实 API 只做 smoke test。'
  },
  {
    kind: 'code',
    title: '无 Key 自检：deterministic fake embedding',
    lang: 'ts',
    code: String.raw`// 词袋向量：同一份语料上排序与拒答完全可重复，CI 用它做回归
const DIMS = ['退款', '发票', '账号', '权限', '备份']

function fakeEmbed(text: string): number[] {
  return DIMS.map((word) => (text.includes(word) ? 1 : 0))
}

const q = fakeEmbed('退款多久到账')
const corpus = [
  { id: 'c1', text: '退款政策：签收后 7 天内可申请' },
  { id: 'c2', text: '发票抬头需与合同主体一致' }
]
const ranked = corpus
  .map((item) => ({ ...item, score: cosine(q, fakeEmbed(item.text)) }))
  .sort((a, b) => b.score - a.score)

const threshold = 0.35
if (ranked[0]?.id !== 'c1' || ranked[0].score < threshold) {
  throw new Error('fake 排序或命中错误')
}
if (cosine(q, fakeEmbed('今天天气怎么样')) >= threshold) {
  throw new Error('fake 拒答错误')
}
console.log('fake ranking/refusal ok')`,
    caption:
      '这段自带两条断言：相关 query 的 top-1 必须是 `c1`，无关 query 必须低于阈值。fake 只回答「排序对不对、拒答分不分得开」，不模拟真实语义；真实 API 只做 smoke test。'
  },
  { kind: 'h2', text: '切分：chunk 是检索的最小单位' },
  {
    kind: 'p',
    text: 'chunk 太大，一块里混多个主题，相似度被稀释；chunk 太小，语义不完整，模型拿到半句话。overlap 负责把跨块的句子接起来，但太大会让索引膨胀、召回重复。'
  },
  { kind: 'demo', id: 'chunk-lab' },
  {
    kind: 'p',
    text: '切分策略、chunk 大小与 overlap 的取舍放在 3.2 展开；本篇只先建立「chunk 质量决定召回上限」的直觉，知道切坏了换模型也救不回来。'
  },
  { kind: 'h2', text: '相似度：cosine、dot 与归一化' },
  {
    kind: 'p',
    text: 'cosine 只看方向，不看长度；dot 同时受方向和长度影响。不同向量库、不同索引类型的默认 metric 不同：Milvus 的稠密向量在快速开始里默认 COSINE，稀疏向量默认 IP、全文检索可用 BM25，Qdrant 以集合配置为准；接入前先确认 metric。如果向量没归一化，分数会被长度带偏。工程上最稳的做法是：写入前统一归一化，查询向量也归一化，这样 dot 与 cosine 等价。'
  },
  { kind: 'demo', id: 'retrieval-pipeline' },
  {
    kind: 'table',
    head: ['指标', '公式直觉', '什么时候用'],
    rows: [
      ['cosine', '点积除以两个向量长度', '文本语义相似度，最常用'],
      ['dot', '直接点积', '向量已归一化，或长度本身有信息'],
      ['L2', '欧氏距离', '图像 / 坐标类特征，文本少用'],
      ['归一化 + dot', '先除以长度，再点积', '向量库只支持 inner product 时']
    ]
  },
  {
    kind: 'math',
    latex: String.raw`\cos(\hat{q},\hat{c}) = \hat{q}\cdot\hat{c} \qquad \left(\lVert \hat{q} \rVert = \lVert \hat{c} \rVert = 1\right)`,
    caption:
      '`q̂` 表示归一化后的向量。两侧长度都是 1 时分母消失，cosine 与 dot 完全等价；只归一化一边等于没归一化。'
  },
  {
    kind: 'note',
    tone: 'tip',
    title: '为什么很多示例先归一化',
    text: '归一化后，向量长度都是 1，dot 就等于 cosine。这样无论向量库默认用哪种距离，排序结果都一致。代价是多一次遍历，但换来的是可复现。'
  },
  { kind: 'h2', text: 'top-k、阈值与拒答' },
  {
    kind: 'p',
    text: 'top-k 不是越大越好。k 越大，召回率上升，但噪声、上下文成本和「模型被无关片段带偏」的概率也上升。阈值负责回答「够不够」，top-k 负责回答「拿几条」。两者要一起调。'
  },
  {
    kind: 'list',
    items: [
      '**k=1**：适合事实型问答，但容易漏掉多跳信息。',
      '**k=3~5**：通用问答的起点，兼顾召回与噪声。',
      '**k=10+**：适合摘要 / 对比，但要先 rerank 或压缩。',
      '**阈值**：先用一小批问题看分数分布，再定；不要拍脑袋写 0.8。'
    ]
  },
  {
    kind: 'math',
    latex: String.raw`\begin{aligned}
\text{top-}k &= \operatorname{argsort}_{c\in C}\operatorname{score}(q,c)\,[1..k] \\
\text{reject} &= \left[\max_{c\in C}\operatorname{score}(q,c) < \tau\right]
\end{aligned}`,
    caption:
      '`C` 是全部 chunk，`τ` 是阈值。拒答只看全库最高分，与 `k` 取多大无关——这是最容易搞混的一点。'
  },
  {
    kind: 'note',
    tone: 'decision',
    title: '拒答不是失败，是产品能力',
    text: '没有足够依据时硬答，比拒答更伤用户信任。把「最高分 < 阈值」做成明确分支，并在回答里说明「没有找到足够依据」，比让模型自由发挥更可控。'
  },
  { kind: 'h2', text: '召回差怎么归因' },
  {
    kind: 'table',
    head: ['现象', '先查什么', '常见修复'],
    rows: [
      [
        'top-1 完全不相关',
        'query 与文档是否同一语言 / 领域',
        '换 Embedding、改写 query、补同义词'
      ],
      [
        '答案在 top-5，不在 top-1',
        '排序是否够好 / chunk 是否切断',
        '加 rerank、调 k；切分细节见 3.2'
      ],
      [
        '该拒答却回答',
        '阈值是否太低 / 是否要求引用',
        '提高阈值、加引用约束、fail closed'
      ],
      [
        '回答正确但引用错',
        'chunk id 是否稳定 / 拼接是否错位',
        '固定 id、按 id 回填引用'
      ]
    ]
  },
  {
    kind: 'p',
    text: '这张表只覆盖 query、排序与阈值三类；chunk 层（切多碎、overlap 多大、多主题混块）的系统归因在 3.2 展开，别在这里提前堆参数。'
  },
  { kind: 'h2', text: '验收清单' },
  {
    kind: 'checklist',
    title: '本篇跑通的标准',
    items: [
      '`bun run retrieve.ts 退款多久到账？` 的 top-1 命中 `c1`（以示例模型与 5 条语料为准）',
      '输出包含 chunk id 与分数，回答带 `[c1]` 引用',
      '`bun run retrieve.ts 今天天气怎么样？` 的最高分显著低于相关 query（同一模型与语料）',
      '把阈值调高到接近相关 query 的分数后，同一 query 会走拒答分支'
    ]
  },
  {
    kind: 'note',
    tone: 'info',
    title: '验收绑定模型与语料',
    text: '换 Embedding 模型或服务商时，分数分布会变；上面的命中与分差只对仓库内示例模型与 5 条语料成立。要跨模型复现，换用 deterministic fake embedding。'
  },
  { kind: 'h2', text: '本讲产出' },
  {
    kind: 'p',
    text: '带走 `retrieve.ts`、一份 5 条文档的小语料、一张召回归因表。下一篇 3.2 会把切分、Embedding 选型与归一化拆开讲，3.3 再用三条断言做最小评估。'
  },
  {
    kind: 'exercise',
    title: '3.1 练习：把检索调准',
    items: [
      {
        id: 's3-1-e1',
        level: '基础',
        question: '把 top-k 从 1 改到 3、5，分别记录 top-1 是否变化。',
        hint: '固定 query 与语料，只改 k；记录 top-1 是否变化、上下文长度怎么变。',
        answer: 'k 变大不一定改变 top-1；它改变的是「给模型的上下文」与噪声。',
        solution:
          '观察排序列表与最终回答。k=5 时如果引入无关 chunk，回答可能变长但不变准，这就是噪声成本。'
      },
      {
        id: 's3-1-e2',
        level: '改造',
        question:
          '现在阈值是固定值。改成按 query 类型自适应：先判断 query 是「事实型 / 对比型 / 闲聊型」，再给不同阈值。',
        hint: '不要引入分类模型；先写一个 3 条规则的关键词判断，再为每类设一个阈值。',
        answer:
          '事实型阈值偏高（宁拒答），对比型偏低（需要多召回），闲聊型直接不检索。',
        solution:
          '示例：命中「多久 / 多少 / 是否」判为事实型，阈值 0.45；命中「对比 / 区别 / 优缺点」判为对比型，阈值 0.3 且 k=5；其余直接拒答或走闲聊。跑一批 query 看误拒和误答哪个更不可接受，再微调。'
      },
      {
        id: 's3-1-e3',
        level: '排障',
        question: '无论问什么，top-1 总是 `c1`。列出三种可能原因。',
        hint: '先打印 query 向量长度与前 5 位，再检查 chunk 向量是否全都一样。',
        answer:
          'query embedding 失败 / 向量未归一化 / 文档向量重复或模型不支持多语言。',
        solution:
          '先打印 query 向量长度与前 5 位；再检查所有 chunk 向量是否相同；最后换一个 Embedding 模型对比。'
      },
      {
        id: 's3-1-e4',
        level: '设计',
        question: '1000 条文档、10 QPS，设计一个不超预算的检索方案。',
        hint: '按「离线 / 在线 / 缓存 / 重排 / 预算」五层写，不要直接写「上 Milvus」。',
        answer:
          '批量 embedding + 缓存 + 向量库 + top-k 后 rerank；query 缓存命中直接返回。',
        solution:
          '离线批量 embed 并持久化；query 侧加 LRU 缓存；向量库选 pgvector / Qdrant；top-20 召回后 rerank 到 top-5；对高频问题缓存最终回答。'
      }
    ]
  },
  { kind: 'h2', text: '面试问答' },
  {
    kind: 'table',
    head: ['问题', '一句话答案'],
    rows: [
      [
        'RAG 全链路是什么？',
        '切分 → embedding → 索引 → 召回 → 重排 → 拼上下文 → 带引用生成 → 评估。'
      ],
      [
        'cosine 与 dot 的区别？',
        'cosine 只看方向，dot 受长度影响；向量归一化后两者等价。'
      ],
      [
        '为什么要 chunk？',
        '模型上下文有限，检索需要最小语义单元；chunk 质量直接决定召回质量。'
      ]
    ]
  },
  {
    kind: 'note',
    tone: 'interview',
    title: '追问：召回为 0 怎么排障？',
    text: '按顺序查：query 是否为空 / 语言不匹配 → embedding 是否报错或返回空向量 → 文档是否真的入库 → 相似度是否被长度带偏 → 阈值是否过高。每一步都要有日志，不要只看最终回答。'
  },
  {
    kind: 'links',
    title: '官方参考',
    items: [
      {
        label: 'OpenAI Embeddings',
        href: 'https://platform.openai.com/docs/guides/embeddings',
        note: 'embedding 接口、维度与计费'
      },
      {
        label: 'Milvus Metric Types',
        href: 'https://milvus.io/docs/metric.md',
        note: 'COSINE / IP / L2 的适用范围'
      },
      {
        label: 'Qdrant Collections',
        href: 'https://qdrant.tech/documentation/concepts/collections/',
        note: '集合的 distance 配置'
      },
      {
        label: 'rag-algorithms：分块与向量表示',
        href: 'https://belos-street.github.io/kb-vault/artificial-intelligence/agent/rag-algorithms/README.html',
        note: '切分、Embedding、ANN 的算法细节'
      }
    ]
  }
]
