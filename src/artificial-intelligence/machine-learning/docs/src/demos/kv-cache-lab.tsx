import { useMemo, useState } from 'react'

const CONTEXTS = [
  { label: '4K', value: 4096 },
  { label: '32K', value: 32768 },
  { label: '128K', value: 131072 },
  { label: '1M', value: 1048576 }
] as const

function formatGB(value: number): string {
  if (value >= 100) return `${value.toFixed(0)} GB`
  if (value >= 10) return `${value.toFixed(1)} GB`
  return `${value.toFixed(2)} GB`
}

export function KvCacheLab() {
  const [layers, setLayers] = useState(32)
  const [dModel, setDModel] = useState(4096)
  const [context, setContext] = useState(32768)
  const [bytes, setBytes] = useState(2)

  const kvGB = useMemo(
    () => (2 * layers * dModel * context * bytes) / 1e9,
    [layers, dModel, context, bytes]
  )
  const weightGB = useMemo(() => (7e9 * bytes) / 1e9, [bytes])
  const ratio = kvGB / Math.max(weightGB, 0.001)
  const barWidth = Math.min(100, (kvGB / 80) * 100)

  return (
    <section className="demo-card" aria-label="KV Cache 显存计算器">
      <header className="demo-head">
        <span className="demo-tag">交互实验</span>
        <strong>KV Cache 显存计算器</strong>
        <span className="demo-hint">
          7B 规模、bf16 默认；改参数看显存怎么涨
        </span>
      </header>

      <div className="demo-controls compact">
        <label>
          <span>层数 L</span>
          <input
            type="range"
            min="8"
            max="80"
            step="1"
            value={layers}
            onChange={(event) => setLayers(Number(event.target.value))}
          />
          <b>{layers}</b>
        </label>
        <label>
          <span>d_model</span>
          <input
            type="range"
            min="1024"
            max="8192"
            step="512"
            value={dModel}
            onChange={(event) => setDModel(Number(event.target.value))}
          />
          <b>{dModel}</b>
        </label>
        <label>
          <span>精度</span>
          <select
            value={bytes}
            onChange={(event) => setBytes(Number(event.target.value))}>
            <option value={2}>bf16 / fp16（2 B）</option>
            <option value={4}>fp32（4 B）</option>
          </select>
        </label>
      </div>

      <div className="demo-presets" role="group" aria-label="上下文长度">
        {CONTEXTS.map((item) => (
          <button
            type="button"
            key={item.value}
            className={context === item.value ? 'active' : ''}
            onClick={() => setContext(item.value)}>
            {item.label}
          </button>
        ))}
      </div>

      <div className="kv-result">
        <div>
          <span>KV Cache</span>
          <strong>{formatGB(kvGB)}</strong>
        </div>
        <div>
          <span>7B 权重</span>
          <strong>{formatGB(weightGB)}</strong>
        </div>
        <div>
          <span>KV / 权重</span>
          <strong>{ratio.toFixed(2)}×</strong>
        </div>
      </div>

      <div className="kv-bar">
        <div className="kv-bar-head">
          <span>相对单卡 80GB</span>
          <b>{Math.min(100, Math.round(barWidth))}%</b>
        </div>
        <div className="kv-bar-track">
          <i style={{ width: `${barWidth}%` }} />
        </div>
      </div>

      <p className="demo-foot">
        公式：KV ≈ 2 × L × d_model × n_tokens × bytes。上下文翻倍，KV 显存
        翻倍；128K 时 KV 往往反超权重，这是长上下文真正的资金门槛。
      </p>
    </section>
  )
}
