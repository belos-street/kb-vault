import { useState } from 'react'
import { DemoFrame } from '../components/demo-frame.tsx'

const CORPUS = 2_000_000

export function IndexTuningDemo() {
  const [k, setK] = useState(5)
  const [selectivity, setSelectivity] = useState(10)
  const [pushdown, setPushdown] = useState(true)

  const matched = Math.round((CORPUS * selectivity) / 100)
  const returned = pushdown ? k : (k * selectivity) / 100
  const missing = Math.max(0, k - returned)

  return (
    <DemoFrame
      title="过滤与 top-k 实验台"
      hint="拖动 k 与选择率，比较「先取 top-k 再过滤」和「过滤下推」的返回条数与候选规模。">
      <div className="demo-sliders">
        <label>
          <span>top-k：{k}</span>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={k}
            onChange={(event) => setK(Number(event.target.value))}
          />
        </label>
        <label>
          <span>过滤选择率：{selectivity}%（命中过滤条件的块占比）</span>
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            value={selectivity}
            onChange={(event) => setSelectivity(Number(event.target.value))}
          />
        </label>
        <div className="demo-actions">
          <button
            type="button"
            className={`demo-btn${pushdown ? '' : ' ghost'}`}
            onClick={() => setPushdown(true)}>
            过滤下推
          </button>
          <button
            type="button"
            className={`demo-btn${pushdown ? ' ghost' : ''}`}
            onClick={() => setPushdown(false)}>
            取回后置过滤
          </button>
        </div>
      </div>

      <div className="demo-metrics">
        <div>
          <span>期望返回条数</span>
          <strong>{returned.toFixed(1)}</strong>
        </div>
        <div>
          <span>缺位条数</span>
          <strong>{missing.toFixed(1)}</strong>
        </div>
        <div>
          <span>过滤后候选规模</span>
          <strong>{pushdown ? matched.toLocaleString() : k}</strong>
        </div>
      </div>

      <div className="demo-bar">
        <div className="demo-bar-track">
          <i style={{ width: `${Math.min(100, (returned / k) * 100)}%` }} />
        </div>
        <div className="demo-bar-legend">
          <span>返回 / k = {((returned / k) * 100).toFixed(0)}%</span>
          <span>语料 {CORPUS.toLocaleString()} 块</span>
        </div>
      </div>

      <p className={`demo-note${missing > 0 ? ' demo-warn' : ''}`}>
        {pushdown
          ? `过滤下推先走标量索引 / 分区，再在候选集内做 ANN：返回稳定拿满 k，代价是 ${matched.toLocaleString()} 条候选要吃索引与内存。`
          : `后置过滤只取全库 top-${k} 再筛：返回期望 ${returned.toFixed(
              1
            )} 条，缺 ${missing.toFixed(
              1
            )} 条。选择率越低，缺位越严重——这就是 6.2 要求过滤下推的原因。`}
      </p>
    </DemoFrame>
  )
}
