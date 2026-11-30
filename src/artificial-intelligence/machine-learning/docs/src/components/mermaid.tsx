import { useEffect, useId, useState } from 'react'

type MermaidApi = (typeof import('mermaid'))['default']

let mermaidPromise: Promise<MermaidApi> | null = null

function getMermaid(): Promise<MermaidApi> {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'base',
        securityLevel: 'loose',
        fontFamily:
          "'Inter', -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
        themeVariables: {
          primaryColor: '#e6f4f1',
          primaryTextColor: '#10201d',
          primaryBorderColor: '#0f766e',
          lineColor: '#0f766e',
          secondaryColor: '#f0e9ff',
          tertiaryColor: '#fdf0dc',
          fontSize: '14px'
        },
        flowchart: {
          useMaxWidth: true,
          htmlLabels: true,
          curve: 'basis'
        }
      })
      return mermaid
    })
  }
  return mermaidPromise
}

export function Mermaid({ chart }: { chart: string }) {
  const reactId = useId()
  const renderId = `mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setSvg('')
    setError('')

    getMermaid()
      .then((mermaid) => mermaid.render(renderId, chart))
      .then((result) => {
        if (!cancelled) setSvg(result.svg)
        return null
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(String(reason))
      })

    return () => {
      cancelled = true
    }
  }, [chart, renderId])

  return (
    <figure className="mermaid-card">
      <div className="mermaid-head">
        <span className="mermaid-tag">图</span>
        <span>结构示意</span>
      </div>
      {error ? (
        <pre className="mermaid-fallback">{chart}</pre>
      ) : (
        <div
          className="mermaid-canvas"
          // Mermaid 输出的是运行时生成的 SVG，内容来自本仓库静态图表
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
    </figure>
  )
}
