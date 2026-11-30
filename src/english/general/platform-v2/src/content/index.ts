import type { LessonContent } from '../data/types.ts'
import { p01 } from './pilot/p01.ts'
import { p02 } from './pilot/p02.ts'
import { p03 } from './pilot/p03.ts'
import { p04 } from './pilot/p04.ts'
import { p05 } from './pilot/p05.ts'
import { p06 } from './pilot/p06.ts'

export { grammarCards, getGrammarCard } from './grammar/cards.ts'

export const contents: Record<string, Record<string, LessonContent>> = {
  pilot: {
    p01,
    p02,
    p03,
    p04,
    p05,
    p06
  }
}

export function findContent(id: string): LessonContent | undefined {
  for (const lessonMap of Object.values(contents)) {
    const found = lessonMap[id]
    if (found) return found
  }
  return undefined
}

export function listContents(): LessonContent[] {
  return Object.values(contents).flatMap((lessonMap) =>
    Object.values(lessonMap)
  )
}
