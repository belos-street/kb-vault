import { useState } from 'react'
import { DemoFrame } from '../components/demo-frame.tsx'

type Mode = 'agent' | 'graph'

interface Step {
  node: string
  edge: string
  detail: string
  messages: string[]
}

const steps: Step[] = [
  {
    node: 'START',
    edge: 'agent',
    detail: 'State 初始化：只有一条 HumanMessage。',
    messages: ['human: 订单 ORD-1024 到哪了？']
  },
  {
    node: 'agent',
    edge: 'route → tools',
    detail: '模型返回 tool_calls(getOrder)，还没有正文。',
    messages: ['human: 订单 ORD-1024 到哪了？', 'ai: tool_calls(getOrder)']
  },
  {
    node: 'route',
    edge: 'tools',
    detail: '条件边读最后一条消息：有 tool_calls，去 tools。',
    messages: ['human: 订单 ORD-1024 到哪了？', 'ai: tool_calls(getOrder)']
  },
  {
    node: 'tools',
    edge: 'agent',
    detail: 'ToolNode 执行 getOrder，把结果包成 ToolMessage。',
    messages: [
      'human: 订单 ORD-1024 到哪了？',
      'ai: tool_calls(getOrder)',
      'tool: ORD-1024 已发货'
    ]
  },
  {
    node: 'agent',
    edge: 'route → END',
    detail: '模型看到工具结果，生成最终回答。',
    messages: [
      'human: 订单 ORD-1024 到哪了？',
      'ai: tool_calls(getOrder)',
      'tool: ORD-1024 已发货',
      'ai: 明天 18:00 前送达'
    ]
  },
  {
    node: 'route',
    edge: 'END',
    detail: '最后一条没有 tool_calls，条件边走向 END。',
    messages: [
      'human: 订单 ORD-1024 到哪了？',
      'ai: tool_calls(getOrder)',
      'tool: ORD-1024 已发货',
      'ai: 明天 18:00 前送达'
    ]
  },
  {
    node: 'END',
    edge: '返回',
    detail: '图停止，返回最终 State。',
    messages: [
      'human: 订单 ORD-1024 到哪了？',
      'ai: tool_calls(getOrder)',
      'tool: ORD-1024 已发货',
      'ai: 明天 18:00 前送达'
    ]
  }
]

export function GraphAnatomyDemo() {
  const [mode, setMode] = useState<Mode>('graph')
  const [cursor, setCursor] = useState(-1)
  const [dropBackEdge, setDropBackEdge] = useState(false)
  const [agentRan, setAgentRan] = useState(false)

  const current = cursor >= 0 ? steps[cursor] : undefined
  const stopped = dropBackEdge && cursor >= 3
  const done = cursor >= steps.length - 1

  function next() {
    if (mode !== 'graph' || done) return
    if (dropBackEdge && cursor === 3) {
      setCursor(steps.length - 1)
      return
    }
    setCursor((value) => Math.min(value + 1, steps.length - 1))
  }

  function reset() {
    setCursor(-1)
    setAgentRan(false)
  }

  return (
    <DemoFrame
      title="图化前后：同一请求的两条路径"
      hint="先用 createAgent 跑一次，再切到图逐节点走一遍；删掉回流边看控制流是否真的在代码里。">
      <div className="mem-tabs">
        <button
          type="button"
          className={`mem-tab${mode === 'agent' ? ' active' : ''}`}
          onClick={() => setMode('agent')}>
          <strong>createAgent</strong>
          <span>一个 invoke</span>
        </button>
        <button
          type="button"
          className={`mem-tab${mode === 'graph' ? ' active' : ''}`}
          onClick={() => setMode('graph')}>
          <strong>StateGraph</strong>
          <span>节点 + 边</span>
        </button>
      </div>

      {mode === 'agent' ? (
        <div className="tool-grid">
          <div className="tool-panel">
            <div className="tool-panel-head">
              <span>agent.invoke</span>
              <span>循环被框架接管</span>
            </div>
            <p className="ga-copy">
              你只看到一次调用：模型决定要不要调工具、调几次、什么时候停，全在
              Harness 内部。
            </p>
            <button
              type="button"
              className="demo-btn"
              onClick={() => setAgentRan(true)}>
              运行
            </button>
            {agentRan ? (
              <div className="tool-result ok">
                <span>最终回答</span>
                <p>订单 ORD-1024 已发货，预计明天 18:00 前送达。</p>
              </div>
            ) : null}
          </div>
          <div className="tool-panel">
            <div className="tool-panel-head">
              <span>你能观测到什么</span>
              <span>不进入循环</span>
            </div>
            <ul className="ga-list">
              <li>入口消息与最终回答</li>
              <li>Trace 里的模型 / 工具 span</li>
              <li>无法直接改「下一步去哪」</li>
            </ul>
            <p className="demo-warn">
              要做固定审批流、断点恢复或多阶段流水线时，循环内部的控制点不够用。
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="ga-path">
            {steps.map((step, index) => (
              <span
                key={step.node + index}
                className={`ga-node${cursor === index ? ' active' : ''}${
                  stopped && index > 3 && cursor !== index ? ' muted' : ''
                }`}>
                {step.node}
                <small>{index === 0 ? '入口' : step.edge}</small>
              </span>
            ))}
          </div>

          <div className="tool-grid">
            <div className="tool-panel">
              <div className="tool-panel-head">
                <span>控制台</span>
                <span>
                  {cursor < 0
                    ? '未开始'
                    : done
                      ? '已停止'
                      : '第 ' + (cursor + 1) + ' 步'}
                </span>
              </div>
              <label className="mw-toggle">
                <input
                  type="checkbox"
                  checked={dropBackEdge}
                  onChange={() => {
                    setDropBackEdge((value) => !value)
                    reset()
                  }}
                />
                <span>
                  <strong>删掉 tools → agent 回流边</strong>
                  <small>图少一条边，行为立刻不同</small>
                </span>
              </label>
              <div className="mw-actions">
                <button
                  type="button"
                  className="demo-btn"
                  onClick={next}
                  disabled={done}>
                  {cursor < 0 ? '开始' : '下一步'}
                </button>
                <button
                  type="button"
                  className="demo-btn ghost"
                  onClick={reset}>
                  重来
                </button>
              </div>
              {current ? (
                <div className={`tool-result${stopped ? ' fail' : ' ok'}`}>
                  <span>{current.node}</span>
                  <p>{current.detail}</p>
                </div>
              ) : (
                <p className="mem-empty">点「开始」，从 START 逐节点推进。</p>
              )}
              {stopped ? (
                <p className="demo-warn">
                  没有回流边，tools 之后没有下一跳：图停住了。createAgent
                  的回流藏在框架里，这里由你显式写出来。
                </p>
              ) : null}
            </div>

            <div className="tool-panel">
              <div className="tool-panel-head">
                <span>State.messages</span>
                <span>{current?.messages.length ?? 0} 条</span>
              </div>
              {current ? (
                <ol className="mem-list">
                  {current.messages.map((message) => (
                    <li
                      key={message}
                      className={
                        message.startsWith('human')
                          ? 'user'
                          : message.startsWith('tool')
                            ? 'assistant'
                            : ''
                      }>
                      <span>{message.split(':')[0]}</span>
                      <strong>{message.split(':').slice(1).join(':')}</strong>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mem-empty">State 还没有被写入。</p>
              )}
            </div>
          </div>
        </>
      )}

      <p className="demo-note">
        图的四要素在这条路径里都能对上：State 是 messages，节点是 agent /
        tools，边是 addEdge 与条件边，compile 后才能 invoke。
      </p>
    </DemoFrame>
  )
}
