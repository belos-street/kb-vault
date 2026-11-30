import {
  axisBottom,
  axisLeft,
  line as d3Line,
  scaleBand,
  scaleLinear,
  scalePoint,
  select,
  type AxisScale,
  type ScaleBand,
  type ScalePoint
} from 'd3'
import { useEffect, useMemo, useRef } from 'react'
import type { Block, DiagramTone } from '../data/types.ts'

type ChartBlock = Extract<Block, { kind: 'chart' }>
type XScale = ScaleBand<string> | ScalePoint<string>

const toneColor: Record<DiagramTone, string> = {
  accent: '#0f766e',
  blue: '#1d4ed8',
  violet: '#6d28d9',
  amber: '#b45309',
  muted: '#667a74'
}

const WIDTH = 760
const HEIGHT = 344
const MARGIN = { top: 30, right: 28, bottom: 76, left: 84 }

function niceMax(value: number): number {
  if (value <= 0) return 1
  const exponent = Math.floor(Math.log10(value))
  const base = 10 ** exponent
  const scaled = value / base
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10
  return nice * base
}

function formatValue(value: number, unit: string): string {
  const formatted =
    value >= 100
      ? value.toFixed(0)
      : value >= 10
        ? value.toFixed(1)
        : value.toFixed(2)
  return `${formatted}${unit}`
}

export function ChartBlock({ block }: { block: ChartBlock }) {
  const variant = block.variant ?? 'bar'
  const unit = block.unit ?? ''
  const xLabel = block.xLabel ?? (variant === 'bar' ? '类别' : '排名')
  const yLabel = block.yLabel ?? (unit ? `单位 ${unit}` : '数值')
  const labels = useMemo(
    () => block.data.map((item) => item.label),
    [block.data]
  )
  const max = useMemo(
    () => niceMax(Math.max(...block.data.map((item) => item.value), 1)),
    [block.data]
  )

  const x = useMemo<XScale>(() => {
    if (variant === 'bar') {
      return scaleBand<string>()
        .domain(labels)
        .range([MARGIN.left, WIDTH - MARGIN.right])
        .paddingInner(0.32)
        .paddingOuter(0.12)
    }
    return scalePoint<string>()
      .domain(labels)
      .range([MARGIN.left, WIDTH - MARGIN.right])
      .padding(0.15)
  }, [labels, variant])

  const y = useMemo(
    () =>
      scaleLinear()
        .domain([0, max])
        .nice()
        .range([HEIGHT - MARGIN.bottom, MARGIN.top]),
    [max]
  )

  const xAxisRef = useRef<SVGGElement>(null)
  const yAxisRef = useRef<SVGGElement>(null)

  useEffect(() => {
    if (!xAxisRef.current) return
    const axis = axisBottom(x as AxisScale<string>).ticks(labels.length)
    select(xAxisRef.current).call(axis)
  }, [labels.length, x])

  useEffect(() => {
    if (!yAxisRef.current) return
    const axis = axisLeft(y)
      .ticks(5)
      .tickFormat((value) => formatValue(Number(value), unit))
    select(yAxisRef.current).call(axis)
  }, [unit, y])

  const linePath = useMemo(() => {
    if (variant !== 'line') return ''
    const point = x as ScalePoint<string>
    const generator = d3Line<{ label: string; value: number }>()
      .x((item) => point(item.label) ?? 0)
      .y((item) => y(item.value))
    return generator(block.data) ?? ''
  }, [block.data, variant, x, y])

  const band = x as ScaleBand<string>
  const bandWidth = variant === 'bar' ? Math.min(76, band.bandwidth()) : 0
  const xOf = (label: string): number => {
    if (variant === 'bar') {
      return (band(label) ?? 0) + band.bandwidth() / 2
    }
    return (x as ScalePoint<string>)(label) ?? 0
  }

  return (
    <figure className="chart-figure">
      <figcaption className="chart-title">{block.title}</figcaption>
      <div className="chart-canvas">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={block.title}>
          {y.ticks(5).map((tick) => (
            <line
              key={tick}
              x1={MARGIN.left}
              x2={WIDTH - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
              className="chart-grid"
            />
          ))}

          <g
            ref={xAxisRef}
            className="chart-axis-x"
            transform={`translate(0,${HEIGHT - MARGIN.bottom})`}
          />
          <g
            ref={yAxisRef}
            className="chart-axis-y"
            transform={`translate(${MARGIN.left},0)`}
          />

          {variant === 'line' ? (
            <>
              <path d={linePath} className="chart-line" />
              {block.data.map((item) => {
                const cx = xOf(item.label)
                const cy = y(item.value)
                return (
                  <g key={item.label}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r="5"
                      fill={toneColor[item.tone ?? 'accent']}
                      className="chart-dot"
                    />
                    <text
                      x={cx}
                      y={cy - 12}
                      textAnchor="middle"
                      className="chart-value">
                      {formatValue(item.value, unit)}
                    </text>
                  </g>
                )
              })}
            </>
          ) : (
            block.data.map((item) => {
              const cx = xOf(item.label)
              const top = y(item.value)
              const baseline = y(0)
              return (
                <g key={item.label}>
                  <rect
                    x={cx - bandWidth / 2}
                    y={top}
                    width={bandWidth}
                    height={Math.max(baseline - top, 0)}
                    rx="6"
                    fill={toneColor[item.tone ?? 'accent']}
                    className="chart-bar"
                  />
                  <text
                    x={cx}
                    y={top - 10}
                    textAnchor="middle"
                    className="chart-value">
                    {formatValue(item.value, unit)}
                  </text>
                </g>
              )
            })
          )}

          <text
            x={(MARGIN.left + WIDTH - MARGIN.right) / 2}
            y={HEIGHT - 14}
            textAnchor="middle"
            className="chart-axis-title">
            {xLabel}
          </text>
          <text
            transform={`translate(16, ${(MARGIN.top + HEIGHT - MARGIN.bottom) / 2}) rotate(-90)`}
            textAnchor="middle"
            className="chart-axis-title">
            {yLabel}
          </text>
        </svg>
      </div>
      {block.caption ? (
        <figcaption className="chart-caption">{block.caption}</figcaption>
      ) : null}
    </figure>
  )
}
