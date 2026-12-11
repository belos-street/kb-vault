// 6.6 的入库流水线：解析后的文档 → 切分 → 向量化 → 写库。
// job 表用内存实现；生产换成 PostgreSQL（同一状态机与幂等键）。

import { fakeEmbed } from './retrieval.ts'
import type { Chunk, Doc, EmbeddedChunk, VectorStore } from './types.ts'

export interface SplitOptions {
  /** 单块字符预算；生产按 tokenizer 的 token 预算换算 */
  maxChars: number
  /** 相邻块重叠的句子数 */
  overlapSentences: number
}

export const defaultSplit: SplitOptions = {
  maxChars: 70,
  overlapSentences: 1
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。！？；])/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

/** 近似 token 数：中文按 1.5 字/token，英文按词；只用于预算展示 */
export function estimateTokens(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fa5]/g) ?? []).length
  const words = (text.match(/[a-zA-Z0-9]+/g) ?? []).length
  return Math.ceil(cjk / 1.5 + words * 1.3)
}

export function hashContent(text: string): string {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

/** 切分：先按段落，再按句子装箱；超长句子硬切，句末标点不被切断 */
export function splitDocument(
  doc: Doc,
  options: SplitOptions = defaultSplit
): Chunk[] {
  const chunks: Chunk[] = []
  const paragraphs = doc.body
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
  const units: string[] = []
  for (const paragraph of paragraphs) {
    for (const sentence of splitSentences(paragraph)) {
      if (sentence.length <= options.maxChars) {
        units.push(sentence)
        continue
      }
      for (let start = 0; start < sentence.length; start += options.maxChars) {
        units.push(sentence.slice(start, start + options.maxChars))
      }
    }
  }

  let current: string[] = []
  let length = 0
  const flush = () => {
    if (current.length === 0) return
    const text = current.join('')
    chunks.push({
      chunkId: `${doc.id}@v${doc.version}#${chunks.length}`,
      docId: doc.id,
      tenantId: doc.tenantId,
      docType: doc.docType,
      roles: doc.roles,
      status: doc.status,
      version: doc.version,
      title: doc.title,
      text,
      tokenCount: estimateTokens(text)
    })
  }

  for (const unit of units) {
    if (length + unit.length > options.maxChars && current.length > 0) {
      flush()
      const tail =
        options.overlapSentences > 0
          ? current.slice(-options.overlapSentences)
          : []
      current = tail.filter((item) => item.length * 2 < options.maxChars)
      length = current.reduce((sum, item) => sum + item.length, 0)
    }
    current.push(unit)
    length += unit.length
  }
  flush()
  return chunks
}

export function embedChunks(chunks: Chunk[]): EmbeddedChunk[] {
  return chunks.map((chunk) => ({
    ...chunk,
    vector: fakeEmbed(`${chunk.title}\n${chunk.text}`)
  }))
}

export type JobStatus = 'queued' | 'running' | 'done' | 'dead'

export interface IndexJob {
  id: string
  docId: string
  tenantId: string
  version: number
  contentHash: string
  status: JobStatus
  attempts: number
  error?: string
}

export interface PipelineHooks {
  /** 在写库前注入失败，用来验证重试与死信 */
  beforeUpsert?: (job: IndexJob, attempt: number) => void
}

export interface PipelineOptions {
  split?: SplitOptions
  maxAttempts?: number
  hooks?: PipelineHooks
}

export class IndexPipeline {
  readonly jobs: IndexJob[] = []
  private sequence = 0

  constructor(
    private store: VectorStore,
    private options: PipelineOptions = {}
  ) {}

  /** 幂等键是租户 + 内容哈希：同一租户内同一内容重复提交直接跳过 */
  enqueue(
    doc: Doc,
    options: { force?: boolean } = {}
  ): {
    job: IndexJob
    skipped: boolean
  } {
    const contentHash = hashContent(doc.body)
    const existing = this.jobs.find(
      (job) =>
        job.tenantId === doc.tenantId &&
        job.contentHash === contentHash &&
        job.status !== 'dead' &&
        (job.status === 'done' ||
          job.status === 'queued' ||
          job.status === 'running')
    )
    if (existing && !options.force) return { job: existing, skipped: true }
    this.sequence += 1
    const job: IndexJob = {
      id: `job-${this.sequence}`,
      docId: doc.id,
      tenantId: doc.tenantId,
      version: doc.version,
      contentHash,
      status: 'queued',
      attempts: 0
    }
    this.jobs.push(job)
    return { job, skipped: false }
  }

  async run(docs: Doc[]): Promise<IndexJob[]> {
    const byId = new Map(docs.map((doc) => [doc.id, doc]))
    const processed: IndexJob[] = []
    for (const job of this.jobs) {
      if (job.status !== 'queued') continue
      const doc = byId.get(job.docId)
      if (!doc) continue
      // oxlint-disable-next-line no-await-in-loop -- job 顺序处理，保持退避与幂等
      await this.execute(job, doc)
      processed.push(job)
    }
    return processed
  }

  private async execute(job: IndexJob, doc: Doc): Promise<void> {
    const maxAttempts = this.options.maxAttempts ?? 3
    job.status = 'running'
    while (job.attempts < maxAttempts) {
      job.attempts += 1
      try {
        this.options.hooks?.beforeUpsert?.(job, job.attempts)
        const chunks = splitDocument(doc, this.options.split ?? defaultSplit)
        // oxlint-disable-next-line no-await-in-loop -- 重试是有状态的顺序循环
        await this.store.upsert(embedChunks(chunks))
        this.store.removeOtherVersions(doc.id, doc.version)
        job.status = 'done'
        job.error = undefined
        return
      } catch (error) {
        job.error = error instanceof Error ? error.message : String(error)
        if (job.attempts >= maxAttempts) {
          job.status = 'dead'
          return
        }
        job.status = 'queued'
      }
    }
  }
}
