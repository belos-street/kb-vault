import type { Block } from '../data/types.ts'
import { lessonM11 } from './lesson-m1-1.ts'
import { lessonM21 } from './lesson-m2-1.ts'
import { lessonM22 } from './lesson-m2-2.ts'
import { lessonM23 } from './lesson-m2-3.ts'
import { lessonM31 } from './lesson-m3-1.ts'
import { lessonM32 } from './lesson-m3-2.ts'
import { lessonM41 } from './lesson-m4-1.ts'
import { lessonM42 } from './lesson-m4-2.ts'
import { lessonM43 } from './lesson-m4-3.ts'
import { lessonM51 } from './lesson-m5-1.ts'
import { lessonM52 } from './lesson-m5-2.ts'
import { lessonM53 } from './lesson-m5-3.ts'
import { lessonM54 } from './lesson-m5-4.ts'
import { lessonM61 } from './lesson-m6-1.ts'
import { lessonM62 } from './lesson-m6-2.ts'
import { lessonM63 } from './lesson-m6-3.ts'

export const contents: Record<string, Record<string, Block[]>> = {
  m1: {
    'm1-1': lessonM11
  },
  m2: {
    'm2-1': lessonM21,
    'm2-2': lessonM22,
    'm2-3': lessonM23
  },
  m3: {
    'm3-1': lessonM31,
    'm3-2': lessonM32
  },
  m4: {
    'm4-1': lessonM41,
    'm4-2': lessonM42,
    'm4-3': lessonM43
  },
  m5: {
    'm5-1': lessonM51,
    'm5-2': lessonM52,
    'm5-3': lessonM53,
    'm5-4': lessonM54
  },
  m6: {
    'm6-1': lessonM61,
    'm6-2': lessonM62,
    'm6-3': lessonM63
  }
}
