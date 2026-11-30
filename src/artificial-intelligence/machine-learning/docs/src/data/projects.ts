export interface Project {
  id: string
  name: string
  kind: 'growth' | 'standalone'
  chain?: string
  stages: string[]
  description: string
  artifact: string
  startLessonId: string
  /** 该项目真正承载的篇数 */
  landingCount: number
}

export const projects: Project[] = [
  {
    id: 'o01',
    name: '产出 01 RAG 审计报告',
    kind: 'growth',
    chain: '审计链',
    stages: ['6.2'],
    description:
      '20-30 条真实查询 + gold 标注 + 分环节归因，产出一份带数据的优化清单。',
    artifact: 'RAG-审计报告.md',
    startLessonId: 'm6-2',
    landingCount: 2
  },
  {
    id: 'o02',
    name: '产出 02 RAG 选型方案',
    kind: 'growth',
    chain: '选型链',
    stages: ['6.3'],
    description:
      '场景 → Embedding → 检索策略 → 评估指标 → 取舍理由，能对评审会讲清楚。',
    artifact: 'RAG-选型方案.md',
    startLessonId: 'm6-3',
    landingCount: 2
  }
]
