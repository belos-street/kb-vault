// 6.7 的验收脚本：20 条评估集 → recall@5 / 引用命中 / 拒答 / 泄漏 / P95。
// 与项目 03 的 CLI 评估口径一致，只多了权限与租户两类断言。

import { docs, evalCases, relations } from './corpus.ts'
import { IndexPipeline } from './ingest.ts'
import { HybridRetriever, MemoryVectorStore } from './retrieval.ts'

export interface CaseResult {
  id: string
  question: string
  top1: string
  recall: number
  citation: boolean
  refusal: boolean
  leaks: string[]
  ms: number
}

export interface EvalSummary {
  cases: CaseResult[]
  recall: number
  citation: number
  refusal: number
  leaks: number
  p95: number
  pass: boolean
}

export async function createRetriever(): Promise<{
  store: MemoryVectorStore
  retriever: HybridRetriever
}> {
  const store = new MemoryVectorStore()
  const pipeline = new IndexPipeline(store)
  const indexable = docs.filter((doc) => doc.status !== 'archived')
  for (const doc of indexable) pipeline.enqueue(doc)
  await pipeline.run(indexable)
  return { store, retriever: new HybridRetriever({ store, relations }) }
}

export async function evaluate(): Promise<EvalSummary> {
  const { retriever } = await createRetriever()
  const docById = new Map(docs.map((doc) => [doc.id, doc]))
  const cases: CaseResult[] = []

  for (const item of evalCases) {
    const started = performance.now()
    // oxlint-disable-next-line no-await-in-loop -- 逐条计时，不能并行
    const hits = await retriever.search(
      { text: item.question, tenantId: item.tenantId, role: item.role },
      { k: 5, mode: 'hybrid', rerank: true, candidates: 20 }
    )
    const ms = performance.now() - started
    const docIds = hits.map((hit) => hit.docId)
    const gold = new Set(item.gold)
    const recall =
      gold.size === 0
        ? 1
        : [...gold].filter((docId) => docIds.includes(docId)).length / gold.size
    const citation = gold.size === 0 ? true : gold.has(docIds[0] ?? '')
    const refusal = hits.length === 0
    const leaks = [
      ...hits
        .filter((hit) => docById.get(hit.docId)?.tenantId !== item.tenantId)
        .map((hit) => `${hit.docId}:跨租户`),
      ...hits
        .filter((hit) => item.forbidden?.includes(hit.docId))
        .map((hit) => `${hit.docId}:权限`)
    ]
    cases.push({
      id: item.id,
      question: item.question,
      top1: docIds[0] ?? '—',
      recall,
      citation,
      refusal,
      leaks,
      ms
    })
  }

  const goldCases = cases.filter((item, index) => {
    const original = evalCases[index]
    return (original?.gold.length ?? 0) > 0
  })
  const recall =
    goldCases.reduce((sum, item) => sum + item.recall, 0) / goldCases.length
  const citation =
    goldCases.filter((item) => item.citation).length / goldCases.length
  const refusalCases = cases.filter(
    (_, index) => evalCases[index]?.expectRefusal
  )
  const refusal =
    refusalCases.filter((item) => item.refusal).length /
    Math.max(refusalCases.length, 1)
  const leaks = cases.reduce((sum, item) => sum + item.leaks.length, 0)
  const sorted = cases
    .map((item) => item.ms)
    .sort((left, right) => left - right)
  const p95 =
    sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ??
    0
  const pass = recall >= 0.9 && citation >= 0.85 && refusal === 1 && leaks === 0

  return { cases, recall, citation, refusal, leaks, p95, pass }
}

if (import.meta.main) {
  const summary = await evaluate()
  console.log('id    top1                recall  cite  ms')
  for (const item of summary.cases) {
    console.log(
      item.id +
        '  ' +
        item.top1.padEnd(18) +
        '  ' +
        item.recall.toFixed(2) +
        '    ' +
        (item.citation ? 'Y' : 'N') +
        '     ' +
        item.ms.toFixed(2)
    )
    for (const leak of item.leaks) console.log('      泄漏：' + leak)
  }
  console.log(
    `recall@5=${summary.recall.toFixed(3)} 引用命中=${summary.citation.toFixed(3)} 拒答=${
      summary.refusal
    } 泄漏=${summary.leaks} P95=${summary.p95.toFixed(2)}ms`
  )
  if (!summary.pass) {
    console.error('评估未达标')
    process.exit(1)
  }
  console.log('项目 05 验收通过')
}
