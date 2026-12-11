// 检索层：向量库、BM25、RRF、rerank、查询改写与图扩展。
// 全部实现同一个 Retriever 接口；换实现不改调用方。

import { assertKnownFilters, canRead, visibleFilter } from './governance.ts'
import type {
  EmbeddedChunk,
  Hit,
  Query,
  Relation,
  ScoredChunk,
  SearchOptions,
  VectorFilter,
  VectorStore
} from './types.ts'

/** 词袋维度：只用于示例的可复现 embedding，不模拟真实语义 */
const concepts = [
  '退款',
  '退回',
  '到账',
  '发票',
  '开票',
  '抬头',
  '红冲',
  '合同',
  '主体',
  '账号',
  '登录',
  '密码',
  '锁定',
  '权限',
  '成员',
  '只读',
  '管理员',
  '转交',
  '备份',
  '物流',
  '送达',
  '签收',
  '支付',
  '网银',
  '转账',
  '会员',
  '优惠券',
  '工单',
  '安全',
  '订单',
  '风控',
  '审核',
  '数据',
  '导出'
]

export function fakeEmbed(text: string): number[] {
  const counts = concepts.map((word) => text.split(word).length - 1)
  const norm = Math.sqrt(counts.reduce((sum, value) => sum + value * value, 0))
  if (norm === 0) return counts
  return counts.map((value) => value / norm)
}

export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`embedding 维度不一致：${a.length} vs ${b.length}`)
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
  if (na === 0 || nb === 0) return 0
  return dot / Math.sqrt(na * nb)
}

export function normalize(vector: number[]): number[] {
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0))
  if (norm === 0) return vector.slice()
  return vector.map((value) => value / norm)
}

/** 过滤在库内完成：先筛元数据，再算相似度 */
export class MemoryVectorStore implements VectorStore {
  protected items = new Map<string, EmbeddedChunk>()

  async upsert(chunks: EmbeddedChunk[]): Promise<void> {
    for (const chunk of chunks) {
      this.items.set(chunk.chunkId, chunk)
    }
  }

  async search(
    vector: number[],
    filter: VectorFilter,
    k: number
  ): Promise<ScoredChunk[]> {
    return [...this.items.values()]
      .filter((chunk) => canRead(chunk, filter))
      .map((chunk) => ({ chunk, score: cosine(vector, chunk.vector) }))
      .sort(
        (left, right) =>
          right.score - left.score ||
          left.chunk.chunkId.localeCompare(right.chunk.chunkId)
      )
      .slice(0, k)
  }

  count(): number {
    return this.items.size
  }

  removeDoc(docId: string): void {
    for (const [id, chunk] of this.items) {
      if (chunk.docId === docId) this.items.delete(id)
    }
  }

  removeOtherVersions(docId: string, version: number): void {
    for (const [id, chunk] of this.items) {
      if (chunk.docId === docId && chunk.version !== version) {
        this.items.delete(id)
      }
    }
  }

  list(): EmbeddedChunk[] {
    return [...this.items.values()]
  }

  snapshot(): string {
    return JSON.stringify(this.list())
  }
}

/** 快照店：模拟进程重启后的持久化库，用来验证「换实现不换接口」 */
export class SnapshotVectorStore extends MemoryVectorStore {
  constructor(snapshot: string) {
    super()
    const chunks = JSON.parse(snapshot) as EmbeddedChunk[]
    void this.upsert(chunks)
  }
}

function tokenize(text: string): string[] {
  const lower = text.toLowerCase()
  const tokens: string[] = []
  for (const match of lower.matchAll(/[a-z0-9][a-z0-9._-]*/g)) {
    tokens.push(match[0])
  }
  const cjk = lower.replace(/[^\u4e00-\u9fa5]+/g, ' ')
  for (const run of cjk.split(/\s+/)) {
    if (run.length === 1) {
      tokens.push(run)
      continue
    }
    for (let i = 0; i < run.length - 1; i += 1) {
      tokens.push(run.slice(i, i + 2))
    }
  }
  return tokens
}

export interface Bm25Hit {
  chunk: EmbeddedChunk
  score: number
}

/** BM25：k1=1.2、b=0.75，中文按 bigram 切，英文与编号按整词切 */
export function bm25Search(
  chunks: EmbeddedChunk[],
  text: string,
  filter: VectorFilter,
  k: number
): Bm25Hit[] {
  const visible = chunks.filter((chunk) => canRead(chunk, filter))
  if (visible.length === 0) return []
  const documents = visible.map((chunk) =>
    tokenize(chunk.text + ' ' + chunk.title)
  )
  const avgLength =
    documents.reduce((sum, tokens) => sum + tokens.length, 0) / documents.length
  const queryTokens = [...new Set(tokenize(text))]
  const df = new Map<string, number>()
  for (const tokens of documents) {
    for (const token of new Set(tokens)) {
      df.set(token, (df.get(token) ?? 0) + 1)
    }
  }
  const k1 = 1.2
  const b = 0.75
  const scored = visible.map((chunk, index) => {
    const tokens = documents[index] ?? []
    const tf = new Map<string, number>()
    for (const token of tokens) tf.set(token, (tf.get(token) ?? 0) + 1)
    let score = 0
    for (const token of queryTokens) {
      const frequency = tf.get(token) ?? 0
      if (frequency === 0) continue
      const docFrequency = df.get(token) ?? 0
      const idf = Math.log(
        1 + (visible.length - docFrequency + 0.5) / (docFrequency + 0.5)
      )
      const denominator =
        frequency + k1 * (1 - b + (b * tokens.length) / avgLength)
      score += (idf * frequency * (k1 + 1)) / denominator
    }
    return { chunk, score }
  })
  return scored
    .filter((item) => item.score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.chunk.chunkId.localeCompare(right.chunk.chunkId)
    )
    .slice(0, k)
}

function toHit(item: ScoredChunk | Bm25Hit, source: Hit['source']): Hit {
  return {
    chunkId: item.chunk.chunkId,
    docId: item.chunk.docId,
    version: item.chunk.version,
    title: item.chunk.title,
    text: item.chunk.text,
    score: item.score,
    source,
    citation: `[${item.chunk.docId}] ${item.chunk.title} v${item.chunk.version}`
  }
}

/** RRF：只看名次，不看两路分数量纲；k=60 是常用起点 */
export function rrfFuse(
  lists: { source: 'vector' | 'bm25'; hits: Hit[] }[],
  k = 60
): Hit[] {
  const merged = new Map<string, Hit>()
  const scores = new Map<string, number>()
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
    .sort(
      (left, right) =>
        right.score - left.score || left.chunkId.localeCompare(right.chunkId)
    )
}

const synonyms: Record<string, string[]> = {
  钱: ['退款', '到账'],
  退款: ['退款', '退回', '原路退回'],
  到账: ['到账', '退回', '工作日'],
  发票: ['发票', '开票', '红冲'],
  账号: ['账号', '登录', '找回'],
  权限: ['权限', '角色', '成员'],
  备份: ['备份', '恢复'],
  支付: ['支付', '扣款', '网银'],
  物流: ['物流', '送达', '签收']
}

/** 多查询改写：只做规则扩展，生产可换成模型改写（6.4） */
export function rewriteQueries(text: string): string[] {
  const extra = new Set<string>()
  for (const [key, values] of Object.entries(synonyms)) {
    if (text.includes(key)) {
      for (const value of values) extra.add(value)
    }
  }
  return [text, ...[...extra].map((value) => `${text} ${value}`)]
}

function longestSharedPhrase(query: string, text: string): number {
  const clean = query.replace(/[\s，。？！、：；]/g, '')
  let best = 0
  for (let length = Math.min(6, clean.length); length >= 3; length -= 1) {
    for (let start = 0; start + length <= clean.length; start += 1) {
      const phrase = clean.slice(start, start + length)
      if (text.includes(phrase)) {
        best = length
        break
      }
    }
    if (best > 0) break
  }
  return best
}

function termCoverage(query: string, text: string): number {
  const terms = [...new Set(tokenize(query))]
  if (terms.length === 0) return 0
  const body = text.toLowerCase()
  const matched = terms.filter((term) => body.includes(term)).length
  return matched / terms.length
}

/** cross-encoder 的替身：词覆盖 + 连续短语 + 首轮分数，只为演示排序逻辑 */
export function rerankHits(query: string, hits: Hit[]): Hit[] {
  const maxScore = Math.max(...hits.map((hit) => hit.score), 1e-9)
  return hits
    .map((hit) => {
      const coverage = termCoverage(query, hit.text)
      const phrase = longestSharedPhrase(query, hit.text) / 6
      const prior = hit.score / maxScore
      return { ...hit, score: 0.55 * coverage + 0.35 * phrase + 0.1 * prior }
    })
    .sort(
      (left, right) =>
        right.score - left.score || left.chunkId.localeCompare(right.chunkId)
    )
}

export interface RerankResult {
  hits: Hit[]
  input: number
  timedOut: boolean
}

/** rerank 只处理候选池；超时直接回退首轮排序，不拖垮整次检索 */
export async function rerankWithBudget(
  query: string,
  hits: Hit[],
  options: { limit?: number; timeoutMs?: number; delayMs?: number } = {}
): Promise<RerankResult> {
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
  let timer: ReturnType<typeof setTimeout> | null = null
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs)
  })
  const result = await Promise.race([rerank(), timeout])
  if (timer) clearTimeout(timer)
  if (result === 'timeout') {
    return { hits, input: pool.length, timedOut: true }
  }
  return { hits: [...result, ...rest], input: pool.length, timedOut: false }
}

/** 精确编号兜底：融合结果里含完整编号的块给一个小加权 */
function exactTermBoost(question: string, hits: Hit[]): Hit[] {
  const terms = [...new Set(tokenize(question))].filter(
    (token) => token.length >= 4 && /[0-9]/.test(token)
  )
  if (terms.length === 0) return hits
  return hits
    .map((hit) =>
      terms.some((term) => hit.text.toLowerCase().includes(term))
        ? { ...hit, score: hit.score + 0.01 }
        : hit
    )
    .sort(
      (left, right) =>
        right.score - left.score || left.chunkId.localeCompare(right.chunkId)
    )
}

/** 图谱扩展：只走同租户边，且目标块必须通过同一套可见性过滤 */
export class KnowledgeGraph {
  constructor(
    private relations: Relation[],
    private store: VectorStore
  ) {}

  expand(
    seedDocIds: string[],
    filter: VectorFilter,
    limit = 3
  ): { hit: Hit; hops: number }[] {
    const visibleDocs = new Set(
      this.store
        .list()
        .filter((chunk) => canRead(chunk, filter))
        .map((chunk) => chunk.docId)
    )
    const seeds = new Set(seedDocIds)
    const visited = new Set(seedDocIds)
    const found: { hit: Hit; hops: number }[] = []
    let frontier = [...seedDocIds]
    for (let hop = 1; hop <= 2 && frontier.length > 0; hop += 1) {
      const next: string[] = []
      for (const docId of frontier) {
        for (const relation of this.relations) {
          if (relation.tenantId !== filter.tenantId) continue
          const connected =
            relation.from === docId
              ? relation.to
              : relation.to === docId
                ? relation.from
                : null
          if (!connected || visited.has(connected)) continue
          visited.add(connected)
          if (!visibleDocs.has(connected)) continue
          next.push(connected)
          const chunk = this.store
            .list()
            .find((item) => item.docId === connected && canRead(item, filter))
          if (!chunk) continue
          found.push({
            hit: {
              ...toHit({ chunk, score: 1 / (hop + 1) }, 'graph'),
              score: 1 / (60 + hop)
            },
            hops: hop
          })
        }
      }
      frontier = next
    }
    return found.filter((item) => !seeds.has(item.hit.docId)).slice(0, limit)
  }
}

export interface RetrieverOptions {
  store: VectorStore
  relations?: Relation[]
  minScore?: number
}

/** 生产检索器：向量 + BM25 + RRF + 可选 rerank / 图谱扩展 */
export class HybridRetriever {
  private graph?: KnowledgeGraph

  constructor(private options: RetrieverOptions) {
    if (options.relations) {
      this.graph = new KnowledgeGraph(options.relations, options.store)
    }
  }

  async search(query: Query, options: SearchOptions): Promise<Hit[]> {
    assertKnownFilters(options as unknown as Record<string, unknown>)
    const filter = visibleFilter(query, options)
    const mode = options.mode ?? 'hybrid'
    const pool = options.candidates ?? Math.max(options.k * 4, 20)
    const minScore = options.minScore ?? 0.12
    const question = query.text

    const vectorHits = async (): Promise<Hit[]> => {
      const vector = fakeEmbed(question)
      const scored = await this.options.store.search(vector, filter, pool)
      return scored
        .filter((item) => item.score >= minScore)
        .map((item) => toHit(item, 'vector'))
    }

    const bm25Hits = (): Hit[] =>
      bm25Search(this.options.store.list(), question, filter, pool).map(
        (item) => toHit(item, 'bm25')
      )

    let hits: Hit[] = []
    if (mode === 'vector') {
      hits = await vectorHits()
    } else if (mode === 'bm25') {
      hits = bm25Hits()
    } else {
      const [vector, bm25] = await Promise.all([
        vectorHits(),
        Promise.resolve(bm25Hits())
      ])
      hits = rrfFuse([
        { source: 'vector', hits: vector },
        { source: 'bm25', hits: bm25 }
      ])
      hits = exactTermBoost(question, hits)
    }

    if (options.expandGraph && this.graph) {
      const seeds = [...new Set(hits.map((hit) => hit.docId))]
      const expanded = this.graph.expand(seeds, filter, Math.min(options.k, 3))
      const seen = new Set(hits.map((hit) => hit.chunkId))
      for (const item of expanded) {
        if (seen.has(item.hit.chunkId)) continue
        hits.push(item.hit)
        seen.add(item.hit.chunkId)
      }
    }

    if (options.rerank) {
      const result = await rerankWithBudget(question, hits, {
        limit: options.rerankLimit ?? 20,
        timeoutMs: options.rerankTimeoutMs ?? 200,
        delayMs: options.rerankDelayMs ?? 0
      })
      hits = result.hits
    }

    return hits.slice(0, options.k)
  }
}
