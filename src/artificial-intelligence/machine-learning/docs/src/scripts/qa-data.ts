import { contents } from '../content/index.ts'
import { chapters } from '../data/syllabus.ts'

export interface QaSnapshotItem {
  q: string
  a: string
  follow?: {
    q: string
    a: string
  }
}

/** 按模块 / 篇目顺序收集全部问答，供快照与校验共用。 */
export function collectQa(): Record<string, QaSnapshotItem[]> {
  const result: Record<string, QaSnapshotItem[]> = {}
  for (const chapter of chapters) {
    for (const lesson of chapter.lessons) {
      const blocks = contents[chapter.id]?.[lesson.id] ?? []
      result[lesson.id] = blocks.flatMap((block) =>
        block.kind === 'qa'
          ? block.items.map((item) => ({
              q: item.q,
              a: item.a,
              ...(item.follow
                ? { follow: { q: item.follow.q, a: item.follow.a } }
                : {})
            }))
          : []
      )
    }
  }
  return result
}
