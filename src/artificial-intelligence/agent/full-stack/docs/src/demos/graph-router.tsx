import { useState } from 'react'
import { DemoFrame } from '../components/demo-frame.tsx'

type Scenario = 'answer' | 'tool' | 'refund' | 'loop'
type Style = 'conditional' | 'command'

interface RunResult {
  path: string[]
  verdict: string
  tone: 'ok' | 'warn' | 'fail'
}

const scenarioLabels: Record<Scenario, { title: string; sub: string }> = {
  answer: { title: '直接回答', sub: '没有 tool_calls' },
  tool: { title: '调一次工具', sub: 'tools → agent' },
  refund: { title: '退款请求', sub: '进入 approval' },
  loop: { title: '反复调工具', sub: '需要防失控' }
}

const snippets: Record<Style, string> = {
  conditional: String.raw`const routeAfterAgent = (state) => {
  const calls = lastToolCalls(state)
  // 自然退出优先：正常回答不因轮次到了被误判
  if (calls.length === 0) return END
  // 还想继续调工具时，才用计数器刹车
  if (state.steps >= MAX_STEPS) return 'fallback'
  if (calls.some((call) => call.name === 'refund')) return 'approval'
  return 'tools'
}

graph.addConditionalEdges('agent', routeAfterAgent, [
  'tools',
  'approval',
  'fallback',
  END
])`,
  command: String.raw`const agentNode = async (state) => {
  const response = await model.invoke(state.messages)
  const calls = response.tool_calls ?? []
  const steps = state.steps + 1
  return new Command({
    update: { messages: [response], steps },
    goto:
      calls.length === 0
        ? END
        : steps >= MAX_STEPS
          ? 'fallback'
          : calls.some((call) => call.name === 'refund')
            ? 'approval'
            : 'tools'
  })
}

graph.addNode('agent', agentNode, {
  ends: ['tools', 'approval', 'fallback', END]
})`
}

function simulate(
  scenario: Scenario,
  guard: boolean,
  limit: number
): RunResult {
  const path = ['START']

  if (scenario === 'answer') {
    path.push('agent', 'route → END', 'END')
    return {
      path,
      verdict: '没有 tool_calls，条件边直接走向 END：自然退出。',
      tone: 'ok'
    }
  }

  if (scenario === 'tool') {
    path.push('agent', 'route → tools', 'tools', 'agent', 'route → END', 'END')
    return {
      path,
      verdict: '一轮工具后模型给出回答，仍然靠自然终止条件退出。',
      tone: 'ok'
    }
  }

  if (scenario === 'refund') {
    path.push('agent', 'route → approval', 'approval（暂停点）', 'END')
    return {
      path,
      verdict:
        '路由只负责把 refund 送进 approval；真正的暂停与恢复在 4.4 用 interrupt 接入。',
      tone: 'warn'
    }
  }

  if (guard) {
    path.push(
      'agent#1',
      'route → tools',
      'tools',
      'agent#2',
      'route → tools',
      'tools',
      'agent#3',
      'guard → fallback',
      'fallback',
      'END'
    )
    return {
      path,
      verdict:
        '第 3 轮模型仍在要工具，计数器读到 steps >= 3 后转 fallback：这是正常退出，不抛异常。',
      tone: 'ok'
    }
  }

  if (limit <= 4) {
    path.push(
      'agent#1',
      'route → tools',
      'tools',
      'agent#2',
      'GraphRecursionError'
    )
    return {
      path,
      verdict:
        '没有业务计数器，裸环在第 3 个 superstep 附近撞上 recursionLimit，抛 GraphRecursionError。',
      tone: 'fail'
    }
  }

  path.push(
    'agent#1',
    'route → tools',
    'tools',
    'agent#2',
    'route → tools',
    'tools',
    'agent#3',
    '… 继续循环'
  )
  return {
    path,
    verdict:
      'recursionLimit 默认 25 只是保险丝：关掉业务计数器后，图会一直烧 token 到上限。',
    tone: 'warn'
  }
}

export function GraphRouterDemo() {
  const [scenario, setScenario] = useState<Scenario>('loop')
  const [guard, setGuard] = useState(true)
  const [limit, setLimit] = useState(3)
  const [style, setStyle] = useState<Style>('conditional')
  const [result, setResult] = useState<RunResult | null>(null)

  function run() {
    setResult(simulate(scenario, guard, limit))
  }

  return (
    <DemoFrame
      title="路由与循环：谁会先踩刹车"
      hint="切场景、开关业务计数器、调 recursionLimit，观察路由决策与退出方式。">
      <div className="mw-tabs">
        {(Object.keys(scenarioLabels) as Scenario[]).map((key) => (
          <button
            key={key}
            type="button"
            className={`mw-tab${scenario === key ? ' active' : ''}`}
            onClick={() => {
              setScenario(key)
              setResult(null)
            }}>
            <strong>{scenarioLabels[key].title}</strong>
            <span>{scenarioLabels[key].sub}</span>
          </button>
        ))}
      </div>

      <div className="tool-grid">
        <div className="tool-panel">
          <div className="tool-panel-head">
            <span>退出条件</span>
            <span>三层防线</span>
          </div>

          <label className="mw-toggle">
            <input
              type="checkbox"
              checked={guard}
              onChange={() => {
                setGuard((value) => !value)
                setResult(null)
              }}
            />
            <span>
              <strong>业务计数器（steps ≥ 3 → fallback）</strong>
              <small>第二层：读 State 里的计数，主动降级</small>
            </span>
          </label>

          <label className="tool-field">
            <span>recursionLimit（第三层保险丝）</span>
            <select
              value={limit}
              onChange={(event) => {
                setLimit(Number(event.target.value))
                setResult(null)
              }}>
              <option value={3}>3：演示快速触发</option>
              <option value={25}>25：默认值</option>
            </select>
          </label>

          <div className="mw-actions">
            <button type="button" className="demo-btn" onClick={run}>
              运行
            </button>
            <button
              type="button"
              className="demo-btn ghost"
              onClick={() => setResult(null)}>
              清空
            </button>
          </div>

          {result ? (
            <div
              className={`tool-result ${result.tone === 'ok' ? 'ok' : 'fail'}`}>
              <span>
                {result.tone === 'ok'
                  ? '正常退出'
                  : result.tone === 'fail'
                    ? '异常退出'
                    : '需要人工'}
              </span>
              <p>{result.verdict}</p>
            </div>
          ) : (
            <p className="mem-empty">选一个场景，点「运行」看路径。</p>
          )}
        </div>

        <div className="tool-panel">
          <div className="tool-panel-head">
            <span>路由规则</span>
            <span>先看出口，再计数</span>
          </div>
          <table className="ga-table">
            <tbody>
              <tr>
                <td>没有 tool_calls</td>
                <td>END</td>
              </tr>
              <tr>
                <td>有 tool_calls 且 steps ≥ 3</td>
                <td>fallback</td>
              </tr>
              <tr>
                <td>有 refund</td>
                <td>approval</td>
              </tr>
              <tr>
                <td>其他 tool_calls</td>
                <td>tools</td>
              </tr>
            </tbody>
          </table>
          <p className="demo-note">
            条件边把「读 State → 决定去哪」抽成纯函数；顺序本身就是语义：
            先判自然退出，再判上限，最后分支。
          </p>
        </div>
      </div>

      {result ? (
        <div className="ga-path">
          {result.path.map((node, index) => (
            <span
              key={node + index}
              className={`ga-node${
                node.includes('fallback') || node.includes('Error')
                  ? ' active'
                  : ''
              }`}>
              {node}
              <small>{index === 0 ? '入口' : '下一步'}</small>
            </span>
          ))}
        </div>
      ) : null}

      <label className="tool-field">
        <span>同一条路由的两种写法</span>
        <select
          value={style}
          onChange={(event) => setStyle(event.target.value as Style)}>
          <option value="conditional">
            addConditionalEdges：路由单独抽函数
          </option>
          <option value="command">Command：节点内更新 + 跳转</option>
        </select>
      </label>
      <pre className="ga-json">{snippets[style]}</pre>

      <p className="demo-note">
        条件边适合通用分支；Command 适合「决策本身就是节点业务」的场景，但必须用
        `ends` 声明所有出口。两者可以混用。
      </p>
    </DemoFrame>
  )
}
