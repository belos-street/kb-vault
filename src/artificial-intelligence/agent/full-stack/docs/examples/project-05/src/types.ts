// 项目 05：客服知识库 v1 的公共契约。
// 阶段六七篇共用这一组类型：每一篇只换实现，不改接口。

export type Role = 'agent' | 'editor' | 'admin'

export type DocStatus =
  | 'draft'
  | 'review'
  | 'approved'
  | 'published'
  | 'archived'

export type DocType =
  | 'refund'
  | 'invoice'
  | 'account'
  | 'permission'
  | 'backup'
  | 'logistics'
  | 'payment'
  | 'order'
  | 'product'
  | 'support'
  | 'security'

export interface Doc {
  id: string
  title: string
  tenantId: string
  docType: DocType
  /** 可见角色；管理员在本文档所属租户内始终可见 */
  roles: Role[]
  status: DocStatus
  version: number
  updatedAt: string
  body: string
}

export interface Chunk {
  chunkId: string
  docId: string
  tenantId: string
  docType: DocType
  roles: Role[]
  status: DocStatus
  version: number
  title: string
  text: string
  tokenCount: number
}

/** 带向量的块：内存实现用，真实向量库把 vector 存在库里 */
export interface EmbeddedChunk extends Chunk {
  vector: number[]
}

export interface Query {
  text: string
  tenantId: string
  role: Role
}

export interface SearchOptions {
  k: number
  mode?: 'vector' | 'bm25' | 'hybrid'
  /** 精确过滤：库内下推，不是取回来再筛 */
  docType?: DocType
  /** 审核台用：editor / admin 可以看 draft */
  includeDraft?: boolean
  /** 首轮召回条数，混合与 rerank 都以它为池子 */
  candidates?: number
  rerank?: boolean
  expandGraph?: boolean
  /** 向量相似度下限；低于它的块不进候选 */
  minScore?: number
  rerankLimit?: number
  rerankTimeoutMs?: number
  rerankDelayMs?: number
}

export interface Hit {
  chunkId: string
  docId: string
  version: number
  title: string
  text: string
  score: number
  source: 'vector' | 'bm25' | 'graph'
  citation: string
}

export interface Retriever {
  search(query: Query, options: SearchOptions): Promise<Hit[]>
}

/** 过滤条件必须在写入侧声明，查询侧才能下推 */
export interface VectorFilter {
  tenantId: string
  docType?: DocType
  statuses: DocStatus[]
  roles: Role[]
}

export interface ScoredChunk {
  chunk: EmbeddedChunk
  score: number
}

export interface VectorStore {
  upsert(chunks: EmbeddedChunk[]): Promise<void>
  search(
    vector: number[],
    filter: VectorFilter,
    k: number
  ): Promise<ScoredChunk[]>
  count(): number
  removeDoc(docId: string): void
  /** 新版本上线后清掉旧版本块 */
  removeOtherVersions(docId: string, version: number): void
  list(): EmbeddedChunk[]
}

export interface Relation {
  from: string
  to: string
  type: 'references' | 'depends_on' | 'escalates_to' | 'applies_to'
  tenantId: string
}
