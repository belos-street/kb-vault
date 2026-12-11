// 项目 05：客服知识库 v1 的 21 条断言。
// 不需要 Docker、不需要 API Key：内存向量库 + 词袋 embedding。

import { docs, relations } from './corpus.ts'
import { evaluate } from './eval.ts'
import {
  TransitionError,
  publishVersion,
  transition,
  visibleFilter
} from './governance.ts'
import { IndexPipeline, embedChunks, splitDocument } from './ingest.ts'
import {
  HybridRetriever,
  MemoryVectorStore,
  SnapshotVectorStore,
  bm25Search,
  cosine,
  fakeEmbed,
  normalize,
  rerankHits,
  rerankWithBudget,
  rewriteQueries,
  rrfFuse
} from './retrieval.ts'
import type { Hit, Query, SearchOptions } from './types.ts'

interface Check {
  lesson: string
  name: string
  pass: boolean
  detail: string
}

const checks: Check[] = []

function check(
  lesson: string,
  name: string,
  pass: boolean,
  detail: string
): void {
  checks.push({ lesson, name, pass, detail })
}

function ids(hits: Hit[]): string {
  return hits.map((item) => item.docId).join(',')
}

function hit(
  chunkId: string,
  text: string,
  score: number,
  source: Hit['source'] = 'vector'
): Hit {
  return {
    chunkId,
    docId: chunkId,
    version: 1,
    title: chunkId,
    text,
    score,
    source,
    citation: `[${chunkId}]`
  }
}

function dot(left: number[], right: number[]): number {
  let sum = 0
  for (let i = 0; i < left.length; i += 1) {
    sum += (left[i] ?? 0) * (right[i] ?? 0)
  }
  return sum
}

const indexable = docs.filter((doc) => doc.status !== 'archived')
const store = new MemoryVectorStore()
const pipeline = new IndexPipeline(store)
for (const doc of indexable) pipeline.enqueue(doc)
await pipeline.run(indexable)
const retriever = new HybridRetriever({ store, relations })
const baseCount = store.count()

// 1) 6.1 换实现不换接口：快照店还原后排序一致
const restored = new SnapshotVectorStore(store.snapshot())
const restoredRetriever = new HybridRetriever({
  store: restored,
  relations
})
const query: Query = { text: '退款多久到账', tenantId: 'acme', role: 'agent' }
const options: SearchOptions = { k: 3, mode: 'hybrid' }
const before = await retriever.search(query, options)
const after = await restoredRetriever.search(query, options)
check(
  '6.1',
  '换存储实现，Retriever 接口与排序不变',
  restored.count() === baseCount && ids(before) === ids(after),
  `chunks=${baseCount}，top1=${before[0]?.chunkId ?? '—'}`
)

// 2) 6.1 upsert 幂等：同一批块重复写三次，数量不变
const sample = indexable[0]
const sampleChunks = sample ? embedChunks(splitDocument(sample)) : []
await store.upsert(sampleChunks)
await store.upsert(sampleChunks)
await store.upsert(sampleChunks)
check(
  '6.1',
  'upsert 按 chunkId 覆盖，不产生重复块',
  store.count() === baseCount && sampleChunks.length > 0,
  `重复写 3 次后 chunks=${store.count()}`
)

// 3) 6.1 元数据过滤在库内完成
const acmeHits = await retriever.search(
  { ...query, text: '退款' },
  { k: 5, mode: 'vector' }
)
const invoiceHits = await retriever.search(
  { ...query, text: '发票' },
  { k: 5, mode: 'vector', docType: 'invoice' }
)
check(
  '6.1',
  '租户与 docType 过滤不出界',
  acmeHits.every((item) => !item.docId.startsWith('g-')) &&
    invoiceHits.length > 0 &&
    invoiceHits.every((item) => item.docId.startsWith('d-invoice')),
  `invoice=${ids(invoiceHits)}`
)

// 4) 6.2 过滤下推 vs 取回后置过滤
const globexQuery: Query = {
  text: '退款',
  tenantId: 'globex',
  role: 'agent'
}
const filter = visibleFilter(globexQuery, { k: 2 })
const vector = fakeEmbed(globexQuery.text)
const pushed = await store.search(vector, filter, 2)
const globalTop = await store.search(vector, { ...filter, tenantId: 'acme' }, 2)
const postFiltered = globalTop.filter(
  (item) => item.chunk.tenantId === 'globex'
)
check(
  '6.2',
  '过滤下推拿到租户内结果，后置过滤为空',
  pushed.length > 0 &&
    pushed.every((item) => item.chunk.tenantId === 'globex') &&
    postFiltered.length === 0,
  `下推=${pushed.length}，后置=${postFiltered.length}`
)

// 5) 6.2 metric 一致性与维度校验
const queryVector = fakeEmbed('退款到账')
const sampleItems = store.list().slice(0, 8)
const byCosine = [...sampleItems]
  .sort(
    (left, right) =>
      cosine(queryVector, right.vector) - cosine(queryVector, left.vector)
  )
  .map((item) => item.chunkId)
const byDot = [...sampleItems]
  .sort(
    (left, right) =>
      dot(normalize(queryVector), normalize(right.vector)) -
      dot(normalize(queryVector), normalize(left.vector))
  )
  .map((item) => item.chunkId)
let dimensionError = false
try {
  cosine([1, 0], [1, 0, 0])
} catch {
  dimensionError = true
}
check(
  '6.2',
  'cosine 与归一化 dot 同序，维度不符直接报错',
  byCosine.join(',') === byDot.join(',') && dimensionError,
  `前三条=${byCosine.slice(0, 3).join(',')}`
)

// 6) 6.2 未声明的过滤字段被拒绝
let unknownFilter = false
try {
  await retriever.search(query, {
    k: 3,
    ...({ tenant: 'acme' } as unknown as object)
  } as SearchOptions)
} catch {
  unknownFilter = true
}
check(
  '6.2',
  '未声明的过滤字段直接抛错',
  unknownFilter,
  'tenant 不是声明过的过滤字段'
)

// 7) 6.3 精确编号：向量找不到，BM25 + 混合能找到
const orderQuery: Query = {
  text: 'ORD-1024 签收',
  tenantId: 'acme',
  role: 'agent'
}
const orderVector = await retriever.search(orderQuery, {
  k: 3,
  mode: 'vector'
})
const orderHybrid = await retriever.search(orderQuery, {
  k: 3,
  mode: 'hybrid'
})
check(
  '6.3',
  'BM25 命中订单号，混合排到第一',
  orderVector[0]?.docId !== 'd-order-query' &&
    orderHybrid[0]?.docId === 'd-order-query',
  `vector top1=${orderVector[0]?.docId ?? '—'}，hybrid top1=${
    orderHybrid[0]?.docId ?? '—'
  }`
)

// 8) 6.3 RRF：只按名次融合，结果稳定
const fused = rrfFuse([
  {
    source: 'vector',
    hits: [hit('x1', 'a', 0.9), hit('x2', 'b', 0.8), hit('x3', 'c', 0.7)]
  },
  {
    source: 'bm25',
    hits: [hit('x3', 'c', 12), hit('x1', 'a', 9), hit('x2', 'b', 5)]
  }
])
check(
  '6.3',
  'RRF 按名次融合，双路都靠前的排第一',
  fused.map((item) => item.chunkId).join(',') === 'x1,x3,x2',
  `融合顺序=${fused.map((item) => item.chunkId).join(',')}`
)

// 9) 6.3 双路都守租户边界
const acmeBm25 = bm25Search(
  store.list(),
  '退款',
  visibleFilter({ text: '退款', tenantId: 'acme', role: 'agent' }, { k: 5 }),
  5
)
const globexHits = await retriever.search(
  { text: '退款', tenantId: 'globex', role: 'agent' },
  { k: 5, mode: 'hybrid' }
)
check(
  '6.3',
  'BM25 与向量都不跨租户',
  acmeBm25.every((item) => !item.chunk.docId.startsWith('g-')) &&
    globexHits.length > 0 &&
    globexHits.every((item) => item.docId.startsWith('g-')),
  `globex=${ids(globexHits)}`
)

// 10) 6.4 rerank 把含完整短语的块提到第一
const rerankCandidates = [
  hit('generic', '退款政策总则：签收后 7 天内可申请无理由退款。', 0.9),
  hit(
    'exact',
    '发票抬头必须与合同主体一致，合同主体变更后 30 天内红冲重开。',
    0.5
  )
]
const reranked = rerankHits('合同主体变更后发票能重开吗', rerankCandidates)
check(
  '6.4',
  'rerank 用短语覆盖翻转首轮排序',
  reranked[0]?.chunkId === 'exact',
  `rerank 前=${rerankCandidates[0]?.chunkId}，后=${reranked[0]?.chunkId}`
)

// 11) 6.4 多查询改写召回原查询为零的结果
const colloquial: Query = {
  text: '钱多久能回来',
  tenantId: 'acme',
  role: 'agent'
}
const raw = await retriever.search(colloquial, { k: 3, mode: 'vector' })
const rewritten = rewriteQueries(colloquial.text)
const merged = new Map<string, Hit>()
for (const text of rewritten) {
  // oxlint-disable-next-line no-await-in-loop -- 逐条召回后再合并，顺序不影响结果
  const hits = await retriever.search(
    { ...colloquial, text },
    { k: 3, mode: 'vector' }
  )
  for (const item of hits) {
    const current = merged.get(item.chunkId)
    if (!current || item.score > current.score) merged.set(item.chunkId, item)
  }
}
check(
  '6.4',
  '多查询改写把零命中 query 救回来',
  raw.length === 0 && merged.size > 0,
  `原查询=${raw.length} 条，改写后=${merged.size} 条`
)

// 12) 6.4 rerank 只算候选池，超时回退首轮排序
const longList = Array.from({ length: 30 }, (_, index) =>
  hit(`h${index}`, `候选 ${index}`, 1 - index / 100)
)
const capped = await rerankWithBudget('候选 3', longList, {
  limit: 20,
  timeoutMs: 50
})
const timedOut = await rerankWithBudget('候选 3', longList, {
  limit: 20,
  timeoutMs: 5,
  delayMs: 30
})
check(
  '6.4',
  'rerank 有上限，超时回退不拖垮检索',
  capped.input === 20 &&
    capped.hits.length === 30 &&
    timedOut.timedOut &&
    timedOut.hits[0]?.chunkId === 'h0',
  `input=${capped.input}，timeout=${timedOut.timedOut}`
)

// 13) 6.5 图谱补首轮 top-k 之外的关系块
const graphQuery: Query = {
  text: '密码错几次会锁定',
  tenantId: 'acme',
  role: 'agent'
}
const plain = await retriever.search(graphQuery, { k: 2, mode: 'hybrid' })
const expanded = await retriever.search(graphQuery, {
  k: 4,
  mode: 'hybrid',
  expandGraph: true
})
const graphHit = expanded.find((item) => item.docId === 'd-account-recover')
check(
  '6.5',
  '两跳扩展补上关系块，来源标 graph',
  !plain.some((item) => item.docId === 'd-account-recover') &&
    graphHit?.source === 'graph',
  `无图=${ids(plain)}，有图=${ids(expanded)}`
)

// 14) 6.5 图扩展不跨租户，无关系时不硬扩
const isolated = await retriever.search(
  { text: '退款申请条件是什么', tenantId: 'acme', role: 'agent' },
  { k: 5, mode: 'hybrid', expandGraph: true }
)
const memberPlain = await retriever.search(
  { text: '会员有什么权益', tenantId: 'acme', role: 'agent' },
  { k: 3, mode: 'hybrid' }
)
const memberGraph = await retriever.search(
  { text: '会员有什么权益', tenantId: 'acme', role: 'agent' },
  { k: 3, mode: 'hybrid', expandGraph: true }
)
check(
  '6.5',
  '跨租户边不生效，无关系时结果不变',
  isolated.every((item) => !item.docId.startsWith('g-')) &&
    ids(memberPlain) === ids(memberGraph),
  `租户隔离=${isolated.length} 条，会员=${ids(memberGraph)}`
)

// 15) 6.6 切分可复现，块长受预算约束
const splitTarget = docs.find((doc) => doc.id === 'd-refund-policy')
const firstSplit = splitTarget ? splitDocument(splitTarget) : []
const secondSplit = splitTarget ? splitDocument(splitTarget) : []
const tokenSum = (chunks: { tokenCount: number }[]): number =>
  chunks.reduce((sum, chunk) => sum + chunk.tokenCount, 0)
check(
  '6.6',
  '同一文档切分可复现，不切断句子',
  firstSplit.length >= 2 &&
    firstSplit.length === secondSplit.length &&
    tokenSum(firstSplit) === tokenSum(secondSplit) &&
    firstSplit.every(
      (chunk) => chunk.text.length <= 110 && !chunk.text.endsWith('，')
    ),
  `chunks=${firstSplit.length}，tokens≈${tokenSum(firstSplit)}`
)

// 16) 6.6 入库幂等：同一租户内内容哈希相同直接跳过
const idemStore = new MemoryVectorStore()
const idemPipeline = new IndexPipeline(idemStore)
const idemDoc = docs.find((doc) => doc.id === 'd-invoice-rule')
const firstEnqueue = idemDoc
  ? idemPipeline.enqueue(idemDoc)
  : { skipped: false }
if (idemDoc) await idemPipeline.run([idemDoc])
const secondEnqueue = idemDoc
  ? idemPipeline.enqueue(idemDoc)
  : { skipped: false }
check(
  '6.6',
  '同一租户内同一内容重复入库被跳过',
  idemDoc !== undefined &&
    !firstEnqueue.skipped &&
    secondEnqueue.skipped &&
    idemStore.count() === (idemDoc ? splitDocument(idemDoc).length : -1),
  `chunks=${idemStore.count()}`
)

// 17) 6.6 失败重试与死信
const retryStore = new MemoryVectorStore()
const retryPipeline = new IndexPipeline(retryStore, {
  maxAttempts: 3,
  hooks: {
    beforeUpsert: (job, attempt) => {
      if (job.docId === 'd-account-login' && attempt === 1) {
        throw new Error('embedding 超时')
      }
      if (job.docId === 'd-account-recover') {
        throw new Error('解析永久失败')
      }
    }
  }
})
const loginDoc = docs.find((doc) => doc.id === 'd-account-login')
const recoverDoc = docs.find((doc) => doc.id === 'd-account-recover')
if (loginDoc) retryPipeline.enqueue(loginDoc)
if (recoverDoc) retryPipeline.enqueue(recoverDoc)
await retryPipeline.run(
  [loginDoc, recoverDoc].filter((doc) => doc !== undefined)
)
const loginJob = retryPipeline.jobs.find(
  (job) => job.docId === 'd-account-login'
)
const recoverJob = retryPipeline.jobs.find(
  (job) => job.docId === 'd-account-recover'
)
check(
  '6.6',
  '一次失败后重试成功，永久失败进死信',
  loginJob?.status === 'done' &&
    loginJob.attempts === 2 &&
    recoverJob?.status === 'dead' &&
    recoverJob.attempts === 3 &&
    loginDoc !== undefined &&
    retryStore.count() === splitDocument(loginDoc).length,
  `login=${loginJob?.attempts} 次/${loginJob?.status}，recover=${recoverJob?.attempts} 次/${recoverJob?.status}`
)

// 18) 6.7 状态机：非法流转直接拒绝
let illegal = false
try {
  transition('draft', 'publish')
} catch (error) {
  illegal = error instanceof TransitionError
}
check(
  '6.7',
  '审核状态机拦住 draft → published',
  illegal &&
    transition('draft', 'submit') === 'review' &&
    transition('review', 'approve') === 'approved' &&
    transition('approved', 'publish') === 'published' &&
    transition('archived', 'restore') === 'published',
  'draft→submit→approve→publish 合法'
)

// 19) 6.7 RBAC 与草稿可见性
const riskQuery: Query = {
  text: '风控 5000 审核',
  tenantId: 'acme',
  role: 'agent'
}
const agentRisk = await retriever.search(riskQuery, { k: 5, mode: 'bm25' })
const adminRisk = await retriever.search(
  { ...riskQuery, role: 'admin' },
  { k: 5, mode: 'bm25' }
)
const draftQuery: Query = {
  text: '草稿 15 天',
  tenantId: 'acme',
  role: 'agent'
}
const agentDraft = await retriever.search(draftQuery, {
  k: 5,
  mode: 'bm25'
})
const editorDraft = await retriever.search(
  { ...draftQuery, role: 'editor' },
  { k: 5, mode: 'bm25', includeDraft: true }
)
const adminAcrossTenant = await retriever.search(
  { text: '数据安全', tenantId: 'acme', role: 'admin' },
  { k: 5, mode: 'bm25' }
)
check(
  '6.7',
  'RBAC 按角色放行，草稿只给审核台',
  !agentRisk.some((item) => item.docId === 'd-refund-risk') &&
    adminRisk.some((item) => item.docId === 'd-refund-risk') &&
    !agentDraft.some((item) => item.docId === 'd-refund-draft') &&
    editorDraft.some((item) => item.docId === 'd-refund-draft') &&
    adminAcrossTenant.every((item) => !item.docId.startsWith('g-')),
  `agent risk=${agentRisk.length}，admin risk=${adminRisk.length}，editor draft=${editorDraft.length}`
)

// 20) 6.7 版本回滚：v2 上线后能退回 v1
const rollbackStore = new MemoryVectorStore()
const rollbackPipeline = new IndexPipeline(rollbackStore)
const versionOne = docs.find((doc) => doc.id === 'd-refund-policy')
const versionTwo = versionOne
  ? {
      ...versionOne,
      version: 2,
      updatedAt: '2026-12-05',
      body: versionOne.body.replace('7 天', '15 天')
    }
  : undefined
const rollbackRetriever = new HybridRetriever({ store: rollbackStore })
async function refundPolicyText(): Promise<string> {
  const hits = await rollbackRetriever.search(
    { text: '退款申请条件', tenantId: 'acme', role: 'agent' },
    { k: 3, mode: 'vector' }
  )
  return hits.map((item) => item.text).join('')
}
let sawV1 = false
let sawV2 = false
let sawRollback = false
let rollbackCount = 0
if (versionOne && versionTwo) {
  rollbackPipeline.enqueue(versionOne)
  await rollbackPipeline.run([versionOne])
  sawV1 = (await refundPolicyText()).includes('7 天')
  const afterPublish = publishVersion(docs, versionTwo)
  const v1Archived = afterPublish.find(
    (doc) => doc.id === versionOne.id && doc.version === 1
  )?.status
  rollbackPipeline.enqueue(versionTwo)
  await rollbackPipeline.run([versionTwo])
  sawV2 =
    (await refundPolicyText()).includes('15 天') && v1Archived === 'archived'
  const afterRollback = publishVersion(afterPublish, versionOne)
  const v2Archived = afterRollback.find(
    (doc) => doc.id === versionTwo.id && doc.version === 2
  )?.status
  rollbackPipeline.enqueue(versionOne, { force: true })
  await rollbackPipeline.run([versionOne])
  const text = await refundPolicyText()
  sawRollback =
    text.includes('7 天') &&
    !text.includes('15 天') &&
    v2Archived === 'archived'
  rollbackCount = rollbackStore.count()
}
check(
  '6.7',
  '发布 v2 后回滚 v1，检索文本跟着回退',
  sawV1 && sawV2 && sawRollback && rollbackCount === firstSplit.length,
  `v1=${sawV1}，v2=${sawV2}，回滚=${sawRollback}，chunks=${rollbackCount}`
)

// 21) 6.7 验收：20 条评估集
const summary = await evaluate()
check(
  '6.7',
  '项目 05 验收指标达标',
  summary.pass,
  `recall@5=${summary.recall.toFixed(3)}，引用=${summary.citation.toFixed(
    3
  )}，拒答=${summary.refusal}，泄漏=${summary.leaks}，P95=${summary.p95.toFixed(
    2
  )}ms`
)

for (const item of checks) {
  console.log(
    `${item.pass ? 'PASS' : 'FAIL'}  [${item.lesson}] ${item.name}  ${item.detail}`
  )
}

const failed = checks.filter((item) => !item.pass)
console.log(
  `${checks.length - failed.length}/${checks.length} 条通过（${
    new Set(checks.map((item) => item.lesson)).size
  } 篇）`
)

if (failed.length > 0) {
  process.exit(1)
}

console.log('项目 05 示例全部通过')
