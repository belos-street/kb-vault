import { useMemo, useState } from 'react'

const VOCAB = ['但', '而且', '狗', '云', '量子']
const LOGITS = [3, 2, 1, 0, -1]

function softmax(logits: number[], temperature: number): number[] {
  const safe = Math.max(temperature, 0.05)
  const scaled = logits.map((value) => value / safe)
  const max = Math.max(...scaled)
  const exps = scaled.map((value) => Math.exp(value - max))
  const total = exps.reduce((sum, value) => sum + value, 0)
  return exps.map((value) => value / total)
}

function topPMask(probs: number[], topP: number): boolean[] {
  if (topP >= 0.999) return probs.map(() => true)
  const order = probs
    .map((probability, index) => ({ probability, index }))
    .sort((left, right) => right.probability - left.probability)
  const keep = new Set<number>()
  let cumulative = 0
  for (const item of order) {
    keep.add(item.index)
    cumulative += item.probability
    if (cumulative >= topP) break
  }
  return probs.map((_, index) => keep.has(index))
}

function draw(probs: number[]): number {
  const random = Math.random()
  let cursor = 0
  for (let index = 0; index < probs.length; index++) {
    cursor += probs[index] ?? 0
    if (random <= cursor) return index
  }
  return probs.length - 1
}

export function SamplingLab() {
  const [temperature, setTemperature] = useState(1)
  const [topP, setTopP] = useState(0.9)
  const [counts, setCounts] = useState<number[]>(() => [0, 0, 0, 0, 0])
  const [samples, setSamples] = useState(0)

  const baseProbs = useMemo(() => softmax(LOGITS, temperature), [temperature])
  const keep = useMemo(() => topPMask(baseProbs, topP), [baseProbs, topP])
  const probs = useMemo(() => {
    const masked = baseProbs.map((value, index) => (keep[index] ? value : 0))
    const total = masked.reduce((sum, value) => sum + value, 0)
    return masked.map((value) => (total > 0 ? value / total : 0))
  }, [baseProbs, keep])

  const maxProb = Math.max(...probs, 0.0001)
  const entropy = probs.reduce((sum, probability) => {
    if (probability <= 0) return sum
    return sum - probability * Math.log2(probability)
  }, 0)
  const poolSize = keep.filter(Boolean).length

  function run() {
    const next = [...counts]
    for (let index = 0; index < 50; index++) {
      const hit = draw(probs)
      next[hit] = (next[hit] ?? 0) + 1
    }
    setCounts(next)
    setSamples((value) => value + 50)
  }

  function reset() {
    setCounts([0, 0, 0, 0, 0])
    setSamples(0)
  }

  return (
    <section className="demo-card" aria-label="采样实验">
      <header className="demo-head">
        <span className="demo-tag">交互实验</span>
        <strong>Temperature × top-p 采样台</strong>
        <span className="demo-hint">拖动旋钮，观察候选池与采样分布</span>
      </header>

      <div className="demo-controls">
        <label>
          <span>temperature</span>
          <input
            type="range"
            min="0.1"
            max="3"
            step="0.05"
            value={temperature}
            onChange={(event) => setTemperature(Number(event.target.value))}
          />
          <b>{temperature.toFixed(2)}</b>
        </label>
        <label>
          <span>top-p</span>
          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={topP}
            onChange={(event) => setTopP(Number(event.target.value))}
          />
          <b>{topP.toFixed(2)}</b>
        </label>
      </div>

      <div className="demo-bars">
        {VOCAB.map((word, index) => {
          const probability = probs[index] ?? 0
          const isKept = keep[index] ?? false
          return (
            <div className={`demo-bar-row${isKept ? '' : ' cut'}`} key={word}>
              <span className="demo-bar-label">{word}</span>
              <span className="demo-bar-track">
                <i
                  style={{
                    width: `${(probability / maxProb) * 100}%`
                  }}
                />
              </span>
              <span className="demo-bar-value">
                {(probability * 100).toFixed(1)}%
              </span>
              <span className="demo-bar-state">{isKept ? '候选' : '截断'}</span>
            </div>
          )
        })}
      </div>

      <div className="demo-metrics">
        <span>
          候选池 <b>{poolSize}/5</b>
        </span>
        <span>
          分布熵 <b>{entropy.toFixed(2)} bit</b>
        </span>
        <span>
          概率最高 <b>{(Math.max(...probs) * 100).toFixed(1)}%</b>
        </span>
      </div>

      <div className="demo-actions">
        <button type="button" onClick={run}>
          采样 50 次
        </button>
        <button type="button" className="ghost" onClick={reset}>
          清零
        </button>
        <span>
          {samples > 0 ? `已采样 ${samples} 次 · 实采频率见下` : '还没有采样'}
        </span>
      </div>

      {samples > 0 ? (
        <div className="demo-counts">
          {VOCAB.map((word, index) => {
            const count = counts[index] ?? 0
            return (
              <span key={word}>
                {word}：{((count / samples) * 100).toFixed(1)}%
              </span>
            )
          })}
        </div>
      ) : null}

      <p className="demo-foot">
        结论：temperature 改「分布形状」，top-p 改「候选池大小」。两者正交，
        可以叠加；但 top-p 在第一名概率已超过阈值时会把其他人全部砍掉，
        反而退化成确定性输出。
      </p>
    </section>
  )
}
