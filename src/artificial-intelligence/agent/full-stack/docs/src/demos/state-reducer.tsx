import { useState } from 'react'
import { DemoFrame } from '../components/demo-frame.tsx'

type MessagesMode = 'append' | 'replace'
type EventsMode = 'append' | 'replace'
type StepsMode = 'overwrite' | 'sum'

interface LabState {
  messages: string[]
  events: string[]
  steps: number
}

const initial: LabState = {
  messages: ['human: 订单 ORD-1024 到哪了？'],
  events: ['start'],
  steps: 0
}

const updateA = {
  messages: ['ai: tool_calls(getOrder)'],
  events: 'agent',
  steps: 1
}

const updateB = {
  messages: ['tool: 已发货，预计明天 18:00 送达'],
  events: 'tools',
  steps: 1
}

export function StateReducerDemo() {
  const [messagesMode, setMessagesMode] = useState<MessagesMode>('append')
  const [eventsMode, setEventsMode] = useState<EventsMode>('append')
  const [stepsMode, setStepsMode] = useState<StepsMode>('overwrite')
  const [state, setState] = useState<LabState>(initial)
  const [applied, setApplied] = useState(0)
  const [parallel, setParallel] = useState<'ok' | 'fail' | null>(null)

  const conflict =
    messagesMode === 'replace' ||
    eventsMode === 'replace' ||
    stepsMode === 'overwrite'

  function merge(update: typeof updateA): LabState {
    return {
      messages:
        messagesMode === 'append'
          ? [...state.messages, ...update.messages]
          : update.messages,
      events:
        eventsMode === 'append'
          ? [...state.events, update.events]
          : [update.events],
      steps: stepsMode === 'sum' ? state.steps + update.steps : update.steps
    }
  }

  function applyNext() {
    if (applied >= 2) return
    setState(merge(applied === 0 ? updateA : updateB))
    setApplied(applied + 1)
    setParallel(null)
  }

  function runParallel() {
    if (conflict) {
      setParallel('fail')
      return
    }
    setState({
      messages: [...initial.messages, ...updateA.messages, ...updateB.messages],
      events: [...initial.events, updateA.events, updateB.events],
      steps: updateA.steps + updateB.steps
    })
    setApplied(2)
    setParallel('ok')
  }

  function reset() {
    setState(initial)
    setApplied(0)
    setParallel(null)
  }

  return (
    <DemoFrame
      title="State 归并实验台"
      hint="切 reducer 的语义，看节点返回的部分状态怎么与旧值合并；再试一次并行写入。">
      <div className="tool-grid">
        <div className="tool-panel">
          <div className="tool-panel-head">
            <span>字段与合并方式</span>
            <span>{applied}/2 步</span>
          </div>

          <label className="tool-field">
            <span>messages（MessagesValue / z.array）</span>
            <select
              value={messagesMode}
              onChange={(event) =>
                setMessagesMode(event.target.value as MessagesMode)
              }>
              <option value="append">append：追加，历史不丢</option>
              <option value="replace">replace：覆盖，只剩新消息</option>
            </select>
          </label>

          <label className="tool-field">
            <span>events（ReducedValue / z.array）</span>
            <select
              value={eventsMode}
              onChange={(event) =>
                setEventsMode(event.target.value as EventsMode)
              }>
              <option value="append">append：字符串逐条追加</option>
              <option value="replace">replace：只留最后一个节点</option>
            </select>
          </label>

          <label className="tool-field">
            <span>steps（z.number / ReducedValue）</span>
            <select
              value={stepsMode}
              onChange={(event) =>
                setStepsMode(event.target.value as StepsMode)
              }>
              <option value="overwrite">last-value：新值覆盖</option>
              <option value="sum">reducer：两次更新相加</option>
            </select>
          </label>

          <div className="mw-actions">
            <button
              type="button"
              className="demo-btn"
              onClick={applyNext}
              disabled={applied >= 2}>
              {applied === 0 ? '应用节点 A' : '应用节点 B'}
            </button>
            <button
              type="button"
              className="demo-btn ghost"
              onClick={runParallel}>
              并行写 A+B
            </button>
            <button type="button" className="demo-btn ghost" onClick={reset}>
              重来
            </button>
          </div>

          {parallel === 'fail' ? (
            <div className="tool-result fail">
              <span>InvalidUpdateError</span>
              <p>
                同一个 superstep 里两个节点写同一个字段，但没有 reducer
                能归并：框架只能报错，不能替你猜谁赢。
              </p>
            </div>
          ) : null}
          {parallel === 'ok' ? (
            <div className="tool-result ok">
              <span>合并成功</span>
              <p>三个字段都声明了 reducer，并行写入按声明顺序归并。</p>
            </div>
          ) : null}
        </div>

        <div className="tool-panel">
          <div className="tool-panel-head">
            <span>当前 State</span>
            <span>JSON</span>
          </div>
          <pre className="ga-json">{JSON.stringify(state, null, 2)}</pre>
          <p className="demo-note">
            节点只返回自己改的字段，其余字段不动；合并规则写在 State schema
            里，不写在节点里。
          </p>
        </div>
      </div>

      <p className="demo-note">
        `messages` 换成覆盖后，第二轮模型就看不到订单号；`steps` 保持 last-value
        时，并行写就会报错，切成 sum 才能合并。这就是 4.2
        的节点契约：返回部分状态，归并交给 channel。
      </p>
    </DemoFrame>
  )
}
