import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { contents } from '../content/index.ts'
import type { Block } from '../data/types.ts'
import {
  allLessons,
  chapters,
  depthCounts,
  liveLessons,
  totalMinutes
} from '../data/syllabus.ts'
import { collectQa } from './qa-data.ts'

const EXPECTED_CHAPTERS = 6
const EXPECTED_LESSONS = 16
const EXPECTED_LIVE = 16
const EXPECTED_DEPTH = { 精讲: 13, 速过: 3, 引子: 0 }

const errors: string[] = []

function fail(message: string): void {
  errors.push(message)
}

const qaSnapshotPath = join(
  import.meta.dir,
  '..',
  'content',
  'qa-snapshot.json'
)
try {
  const expected = JSON.stringify(
    JSON.parse(readFileSync(qaSnapshotPath, 'utf8')),
    null,
    2
  ).trim()
  const actual = JSON.stringify(collectQa(), null, 2).trim()
  if (actual !== expected) {
    fail(
      'QA 快照不一致：内容变更后请运行 `bun run qa:snapshot`，并复核问题与答案是否对齐'
    )
  }
} catch (error) {
  fail(`读取 QA 快照失败：${String(error)}`)
}

if (chapters.length !== EXPECTED_CHAPTERS) {
  fail(`模块数应为 ${EXPECTED_CHAPTERS}，实际为 ${chapters.length}`)
}
if (allLessons.length !== EXPECTED_LESSONS) {
  fail(`篇数应为 ${EXPECTED_LESSONS}，实际为 ${allLessons.length}`)
}
if (liveLessons.length !== EXPECTED_LIVE) {
  fail(`已上线篇数应为 ${EXPECTED_LIVE}，实际为 ${liveLessons.length}`)
}
if (
  depthCounts.精讲 !== EXPECTED_DEPTH.精讲 ||
  depthCounts.速过 !== EXPECTED_DEPTH.速过 ||
  depthCounts.引子 !== EXPECTED_DEPTH.引子
) {
  fail(
    `深度分布应为 ${JSON.stringify(EXPECTED_DEPTH)}，实际为 ${JSON.stringify(depthCounts)}`
  )
}

const lessonIds = new Set<string>()
const lessonNumbers = new Set<string>()
const exerciseIds = new Set<string>()

chapters.forEach((chapter, chapterIndex) => {
  const expectedChapterId = `m${chapterIndex + 1}`
  if (chapter.id !== expectedChapterId) {
    fail(`模块 ID 应为 ${expectedChapterId}，实际为 ${chapter.id}`)
  }
  if (!chapter.goal || chapter.goal.length < 6) {
    fail(`模块 ${chapter.id} 的 goal 过短`)
  }

  chapter.lessons.forEach((lesson, lessonIndex) => {
    const expectedId = `m${chapterIndex + 1}-${lessonIndex + 1}`
    const expectedNumber = `${chapterIndex + 1}.${lessonIndex + 1}`
    if (lesson.id !== expectedId) {
      fail(`篇 ID 应为 ${expectedId}，实际为 ${lesson.id}`)
    }
    if (lesson.number !== expectedNumber) {
      fail(`篇编号应为 ${expectedNumber}，实际为 ${lesson.number}`)
    }
    if (lessonIds.has(lesson.id)) {
      fail(`篇 ID 重复：${lesson.id}`)
    }
    lessonIds.add(lesson.id)
    if (lessonNumbers.has(lesson.number)) {
      fail(`篇编号重复：${lesson.number}`)
    }
    lessonNumbers.add(lesson.number)

    if (!lesson.live) {
      fail(`篇 ${lesson.id} 未标记为 live`)
    }
    if (lesson.points.length < 3) {
      fail(`篇 ${lesson.id} 至少要有 3 个知识点`)
    }
    if (lesson.assertions.length < 3) {
      fail(`篇 ${lesson.id} 至少要有 3 条验收`)
    }
    if (lesson.interview.length < 3) {
      fail(`篇 ${lesson.id} 至少要有 3 个面试问题`)
    }
    if (!lesson.positioning || !lesson.prerequisite || !lesson.sourceTarget) {
      fail(`篇 ${lesson.id} 的学习卡字段不完整`)
    }

    const blocks = contents[chapter.id]?.[lesson.id]
    if (!blocks) {
      fail(`篇 ${lesson.id} 缺少讲义内容`)
      return
    }
    if (blocks.length === 0) {
      fail(`篇 ${lesson.id} 讲义为空`)
    }

    const h2 = blocks.filter((block) => block.kind === 'h2').length
    const code = blocks.filter((block) => block.kind === 'code').length
    const visual = blocks.filter(
      (block) =>
        block.kind === 'mermaid' ||
        block.kind === 'figure' ||
        block.kind === 'chart' ||
        block.kind === 'math'
    ).length
    const exercises = blocks.filter((block) => block.kind === 'exercise').length
    const qa = blocks.filter((block) => block.kind === 'qa').length

    if (h2 < 3) fail(`篇 ${lesson.id} 至少要有 3 个 h2 小节`)
    if (code === 0 && visual === 0) {
      fail(`篇 ${lesson.id} 至少要有 1 个代码块或 1 个可视化块`)
    }
    if (exercises === 0) fail(`篇 ${lesson.id} 至少要有 1 组练习`)
    if (qa === 0) fail(`篇 ${lesson.id} 至少要有 1 组面试问答`)

    blocks.forEach((block, index) => {
      validateBlock(lesson.id, block, index)
      if (block.kind === 'exercise') {
        block.items.forEach((item) => {
          if (exerciseIds.has(item.id)) {
            fail(`练习题 ID 重复：${item.id}`)
          }
          exerciseIds.add(item.id)
          if (!item.id.startsWith(`${lesson.id}-e`)) {
            fail(`练习题 ID 应属于 ${lesson.id}：${item.id}`)
          }
          if (!item.question || !item.hint || !item.answer) {
            fail(`练习题 ${item.id} 字段不完整`)
          }
        })
      }
      if (block.kind === 'qa') {
        block.items.forEach((item, itemIndex) => {
          const at = `篇 ${lesson.id} 问答 ${itemIndex + 1}`
          if (!item.q || !item.a) fail(`${at}: 问 / 答为空`)
          const yesNo =
            /吗|是否|是不是|会不会|能不能|有没有|对不对|行不行/.test(item.q)
          if (!yesNo && /^(不是。|对，但|有，|不能。)/.test(item.a)) {
            fail(`${at}: 答案疑似答非所问（${item.a.slice(0, 16)}…）`)
          }
          if (item.follow && (!item.follow.q || !item.follow.a)) {
            fail(`${at}: 追问 / 追答为空`)
          }
        })
      }
    })
  })
})

function validateBlock(lessonId: string, block: Block, index: number): void {
  const at = `${lessonId} 第 ${index + 1} 块`
  if (block.kind === 'code') {
    if (block.code.trim().length === 0) fail(`${at}: 代码块为空`)
  }
  if (block.kind === 'table') {
    block.rows.forEach((row, rowIndex) => {
      if (row.length !== block.head.length) {
        fail(`${at}: 第 ${rowIndex + 1} 行列数不一致`)
      }
    })
  }
  if (block.kind === 'links') {
    block.items.forEach((item) => {
      if (!item.href.startsWith('https://')) {
        fail(`${at}: 链接必须是 https:// -> ${item.href}`)
      }
    })
  }
  if (block.kind === 'figure' && block.svg.trim().length === 0) {
    fail(`${at}: SVG 为空`)
  }
  if (block.kind === 'chart' && block.data.length === 0) {
    fail(`${at}: 图表数据为空`)
  }
  if (block.kind === 'mermaid' && block.chart.trim().length === 0) {
    fail(`${at}: Mermaid 为空`)
  }
}

const contentLessons = Object.values(contents).flatMap((lessonMap) =>
  Object.keys(lessonMap)
)
if (contentLessons.length !== EXPECTED_LESSONS) {
  fail(`讲义篇数应为 ${EXPECTED_LESSONS}，实际为 ${contentLessons.length}`)
}
for (const id of lessonIds) {
  if (!contentLessons.includes(id)) {
    fail(`篇 ${id} 缺少讲义内容`)
  }
}

if (errors.length > 0) {
  console.error(`✗ 课程数据校验失败，共 ${errors.length} 项：`)
  errors.forEach((error, index) => console.error(`  ${index + 1}. ${error}`))
  process.exit(1)
}

console.log(
  `✓ 课程数据校验通过：${chapters.length} 模块 / ${allLessons.length} 篇 / ${totalMinutes} 分钟 / ${liveLessons.length} 篇已上线 / ${exerciseIds.size} 组练习`
)
