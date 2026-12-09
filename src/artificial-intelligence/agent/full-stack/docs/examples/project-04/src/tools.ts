import type { Finding, Task } from './state.ts'

interface MetricRow {
  label: string
  unit: string
  /** 区域 → 数值；演示用内存数据，不连数据库 */
  values: Record<string, number>
}

const METRICS: Record<string, MetricRow> = {
  gmv: {
    label: 'GMV',
    unit: '万元',
    values: { 华东: 1280, 华北: 960, 华南: 1120 }
  },
  orders: {
    label: '订单数',
    unit: '单',
    values: { 华东: 8600, 华北: 6100, 华南: 7200 }
  },
  refund_rate: {
    label: '退款率',
    unit: '%',
    values: { 华东: 2.4, 华北: 3.1, 华南: 1.9 }
  }
}

/** 假 SQL：按指标名查一张内存表，返回结构化的 Finding */
export function runMetric(task: Task, index: number): Finding {
  const row = METRICS[task.metric]
  if (!row) throw new Error(`unknown metric: ${task.metric}`)

  const detail = Object.entries(row.values)
    .map(([region, value]) => `${region} ${value}${row.unit}`)
    .join(' / ')

  return {
    taskId: task.id,
    index,
    ok: true,
    metric: task.metric,
    summary: `${row.label}：${detail}`,
    values: row.values
  }
}

/** 假可视化：把汇总结果压成一行图表描述，方便断言 */
export function buildChart(findings: Finding[]): string {
  const series = findings.map(
    (item) => `${item.metric}${item.ok ? '' : '（降级）'}`
  )
  return `bar[${series.join(' | ')}]`
}
