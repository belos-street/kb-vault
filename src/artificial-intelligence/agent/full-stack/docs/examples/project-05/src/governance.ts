// 6.7 的治理层：状态机、可见性、版本。
// 检索层只消费 visibleFilter / canRead，不自己判断权限。

import type {
  Chunk,
  Doc,
  DocStatus,
  Query,
  Role,
  SearchOptions,
  VectorFilter
} from './types.ts'

export const statuses: DocStatus[] = [
  'draft',
  'review',
  'approved',
  'published',
  'archived'
]

export type ReviewEvent =
  | 'submit'
  | 'approve'
  | 'reject'
  | 'publish'
  | 'archive'
  | 'restore'

const transitions: Record<
  DocStatus,
  Partial<Record<ReviewEvent, DocStatus>>
> = {
  draft: { submit: 'review' },
  review: { approve: 'approved', reject: 'draft' },
  approved: { publish: 'published' },
  published: { archive: 'archived' },
  archived: { restore: 'published' }
}

export class TransitionError extends Error {
  constructor(from: DocStatus, event: ReviewEvent) {
    super(`非法状态流转：${from} --${event}--> ?`)
    this.name = 'TransitionError'
  }
}

export function transition(from: DocStatus, event: ReviewEvent): DocStatus {
  const next = transitions[from][event]
  if (!next) throw new TransitionError(from, event)
  return next
}

/** 审核台开关只对 editor / admin 生效；agent 永远只看 published */
export function visibleStatuses(role: Role, includeDraft = false): DocStatus[] {
  if (includeDraft && (role === 'editor' || role === 'admin')) {
    return ['published', 'approved', 'review', 'draft']
  }
  return ['published']
}

/** 角色层级：admin > editor > agent；租户边界不由角色决定 */
export function visibleRoles(role: Role): Role[] {
  if (role === 'admin') return ['agent', 'editor', 'admin']
  if (role === 'editor') return ['agent', 'editor']
  return ['agent']
}

export function visibleFilter(
  query: Query,
  options: SearchOptions
): VectorFilter {
  return {
    tenantId: query.tenantId,
    docType: options.docType,
    statuses: visibleStatuses(query.role, options.includeDraft),
    roles: visibleRoles(query.role)
  }
}

export function canRead(
  chunk: Pick<Chunk, 'tenantId' | 'status' | 'roles' | 'docType'>,
  filter: VectorFilter
): boolean {
  if (chunk.tenantId !== filter.tenantId) return false
  if (!filter.statuses.includes(chunk.status)) return false
  if (filter.docType && chunk.docType !== filter.docType) return false
  return chunk.roles.some((role) => filter.roles.includes(role))
}

/** 只有声明过的过滤字段才能进查询；防止拼错字段静默返回全库 */
const filterKeys = new Set([
  'k',
  'mode',
  'docType',
  'includeDraft',
  'candidates',
  'rerank',
  'expandGraph',
  'minScore',
  'rerankLimit',
  'rerankTimeoutMs',
  'rerankDelayMs'
])

export class UnknownFilterError extends Error {
  constructor(key: string) {
    super(`未声明的过滤字段：${key}`)
    this.name = 'UnknownFilterError'
  }
}

export function assertKnownFilters(options: Record<string, unknown>): void {
  for (const key of Object.keys(options)) {
    if (!filterKeys.has(key)) throw new UnknownFilterError(key)
  }
}

/** 版本生命周期：同一 docId 只保留一个 published 版本 */
export function publishVersion(docs: Doc[], next: Doc): Doc[] {
  const others = docs.filter((doc) => doc.id !== next.id)
  const olderVersions = docs
    .filter((doc) => doc.id === next.id && doc.version !== next.version)
    .map((doc) => ({ ...doc, status: 'archived' as DocStatus }))
  return [...others, ...olderVersions, { ...next, status: 'published' }]
}
