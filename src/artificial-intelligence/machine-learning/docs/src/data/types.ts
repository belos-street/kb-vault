export const depths = ['精讲', '速过', '引子'] as const

export type Depth = (typeof depths)[number]

export const tones = [
  'tip',
  'warn',
  'info',
  'definition',
  'interview',
  'decision'
] as const

export type Tone = (typeof tones)[number]

export const demoIds = ['sampling', 'kv-cache'] as const

export type DemoId = (typeof demoIds)[number]

export const exerciseLevels = ['基础', '改造', '排障', '设计'] as const

export type ExerciseLevel = (typeof exerciseLevels)[number]

export const diagramTones = [
  'accent',
  'blue',
  'violet',
  'amber',
  'muted'
] as const

export type DiagramTone = (typeof diagramTones)[number]

export interface DiagramNode {
  id: string
  label: string
  sub?: string
  x: number
  y: number
  w?: number
  h?: number
  tone?: DiagramTone
  /** 代码类标签用等宽字体 */
  mono?: boolean
}

export interface DiagramEdge {
  from: string
  to: string
  label?: string
  /** 虚线表示回流、异步或失败分支 */
  dashed?: boolean
  /** 曲线偏移，用来错开同一对节点之间的往返箭头 */
  bend?: number
}

export interface DiagramGroup {
  label: string
  x: number
  y: number
  w: number
  h: number
  tone?: DiagramTone
}

export interface ExerciseItem {
  id: string
  level: ExerciseLevel
  question: string
  hint: string
  answer: string
}

export interface QaItem {
  q: string
  a: string
  follow?: {
    q: string
    a: string
  }
}

export interface LessonMeta {
  id: string
  /** 模块内序号，如 1.1 */
  number: string
  title: string
  /** 一句话概括本讲目标 */
  tagline: string
  /** 预计学习时长（分钟） */
  minutes: number
  depth: Depth
  /** 本讲细分知识点 */
  points: string[]
  /** 是否已产出讲义内容 */
  live: boolean
  /** 一句话定位 */
  positioning: string
  /** 前置篇目 */
  prerequisite: string
  /** 源码靶子 / 验证载体 */
  sourceTarget: string
  /** 本篇产物 */
  artifact: string
  /** 可断言结果：至少 3 条 */
  assertions: string[]
  /** 面试可答问题 */
  interview: string[]
  /** 归档 Markdown 文件名，仅用于回溯原文 */
  file: string
}

export interface Chapter {
  id: string
  label: string
  title: string
  goal: string
  lessons: LessonMeta[]
}

export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'h2'; text: string }
  | { kind: 'h3'; text: string }
  | { kind: 'list'; items: string[]; ordered?: boolean }
  | { kind: 'note'; tone: Tone; title: string; text: string }
  | {
      kind: 'table'
      head: string[]
      rows: string[][]
    }
  | {
      kind: 'math'
      /** KaTeX 支持的 LaTeX 串，不带 $ 定界符 */
      latex: string
      caption?: string
    }
  | {
      kind: 'code'
      title?: string
      lang: string
      code: string
      caption?: string
    }
  | { kind: 'demo'; id: DemoId }
  | {
      kind: 'diagram'
      title: string
      caption?: string
      width: number
      height: number
      nodes: DiagramNode[]
      edges?: DiagramEdge[]
      groups?: DiagramGroup[]
    }
  | {
      kind: 'mermaid'
      title?: string
      caption?: string
      chart: string
    }
  | {
      kind: 'figure'
      title?: string
      caption?: string
      /** 本仓库静态 SVG 源串 */
      svg: string
    }
  | {
      kind: 'chart'
      title: string
      caption?: string
      unit?: string
      xLabel?: string
      yLabel?: string
      variant?: 'bar' | 'line'
      data: { label: string; value: number; tone?: DiagramTone }[]
    }
  | {
      kind: 'qa'
      title?: string
      items: QaItem[]
    }
  | {
      kind: 'links'
      title: string
      items: { label: string; href: string; note?: string }[]
    }
  | {
      kind: 'example'
      title: string
      problem: string
      steps: string[]
      answer?: string
    }
  | { kind: 'exercise'; title: string; items: ExerciseItem[] }
  | { kind: 'checklist'; title: string; items: string[] }
