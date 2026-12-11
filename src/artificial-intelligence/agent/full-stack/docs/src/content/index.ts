import type { Block } from '../data/types.ts'
import { lesson11 } from './lesson-1-1.ts'
import { lesson12 } from './lesson-1-2.ts'
import { lesson13 } from './lesson-1-3.ts'
import { lesson14 } from './lesson-1-4.ts'
import { lesson21 } from './lesson-2-1.ts'
import { lesson22 } from './lesson-2-2.ts'
import { lesson23 } from './lesson-2-3.ts'
import { lesson24 } from './lesson-2-4.ts'
import { lesson25 } from './lesson-2-5.ts'
import { lesson26 } from './lesson-2-6.ts'
import { lesson27 } from './lesson-2-7.ts'
import { lesson31 } from './lesson-3-1.ts'
import { lesson32 } from './lesson-3-2.ts'
import { lesson33 } from './lesson-3-3.ts'
import { lesson41 } from './lesson-4-1.ts'
import { lesson42 } from './lesson-4-2.ts'
import { lesson43 } from './lesson-4-3.ts'
import { lesson44 } from './lesson-4-4.ts'
import { lesson51 } from './lesson-5-1.ts'
import { lesson52 } from './lesson-5-2.ts'
import { lesson53 } from './lesson-5-3.ts'
import { lesson61 } from './lesson-6-1.ts'
import { lesson62 } from './lesson-6-2.ts'
import { lesson63 } from './lesson-6-3.ts'
import { lesson64 } from './lesson-6-4.ts'
import { lesson65 } from './lesson-6-5.ts'
import { lesson66 } from './lesson-6-6.ts'
import { lesson67 } from './lesson-6-7.ts'

// 讲义总表：新增讲次时在此登记，页面与 Zod 校验共用同一份数据。
export const contents: Record<string, Record<string, Block[]>> = {
  s1: {
    's1-1': lesson11,
    's1-2': lesson12,
    's1-3': lesson13,
    's1-4': lesson14
  },
  s2: {
    's2-1': lesson21,
    's2-2': lesson22,
    's2-3': lesson23,
    's2-4': lesson24,
    's2-5': lesson25,
    's2-6': lesson26,
    's2-7': lesson27
  },
  s3: { 's3-1': lesson31, 's3-2': lesson32, 's3-3': lesson33 },
  s4: {
    's4-1': lesson41,
    's4-2': lesson42,
    's4-3': lesson43,
    's4-4': lesson44
  },
  s5: {
    's5-1': lesson51,
    's5-2': lesson52,
    's5-3': lesson53
  },
  s6: {
    's6-1': lesson61,
    's6-2': lesson62,
    's6-3': lesson63,
    's6-4': lesson64,
    's6-5': lesson65,
    's6-6': lesson66,
    's6-7': lesson67
  }
}
