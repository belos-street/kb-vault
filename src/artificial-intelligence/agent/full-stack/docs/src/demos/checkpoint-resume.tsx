import { useState } from 'react'
import { DemoFrame } from '../components/demo-frame.tsx'

type ThreadId = 'ticket-1001' | 'ticket-1002'
type Phase = 'idle' | 'paused' | 'approved' | 'rejected'

interface Checkpoint {
  id: string
  label: string
  detail: string
  messages: string[]
  status: 'ok' | 'pause' | 'fail'
}

const threadOrder: Record<ThreadId, string> = {
  'ticket-1001': 'ORD-1024',
  'ticket-1002': 'ORD-2048'
}

function emptyTimelines(): Record<ThreadId, Checkpoint[]> {
  return {
    'ticket-1001': [
      {
        id: 'ticket-1001-cp0',
        label: 'checkpoint 0 · 入口',
        detail: 'START 之前：State 里只有一条 HumanMessage。',
        messages: ['human: 退掉 ORD-1024'],
        status: 'ok'
      }
    ],
    'ticket-1002': [
      {
        id: 'ticket-1002-cp0',
        label: 'checkpoint 0 · 入口',
        detail: '另一条 thread：状态与 1001 完全隔离。',
        messages: ['human: 退掉 ORD-2048'],
        status: 'ok'
      }
    ]
  }
}

function emptyPhases(): Record<ThreadId, Phase> {
  return { 'ticket-1001': 'idle', 'ticket-1002': 'idle' }
}

function emptyRuns(): Record<ThreadId, number> {
  return { 'ticket-1001': 0, 'ticket-1002': 0 }
}

export function CheckpointResumeDemo() {
  const [thread, setThread] = useState<ThreadId>('ticket-1001')
  const [timelines, setTimelines] = useState(emptyTimelines)
  const [phases, setPhases] = useState(emptyPhases)
  const [runs, setRuns] = useState(emptyRuns)
  const [selected, setSelected] = useState<Record<ThreadId, string>>({
    'ticket-1001': 'ticket-1001-cp0',
    'ticket-1002': 'ticket-1002-cp0'
  })
  const [notice, setNotice] = useState('')

  const phase = phases[thread]
  const timeline = timelines[thread]
  const current =
    timeline.find((checkpoint) => checkpoint.id === selected[thread]) ??
    timeline.at(-1)
  const order = threadOrder[thread]

  function push(checkpoint: Checkpoint) {
    setTimelines((currentTimelines) => ({
      ...currentTimelines,
      [thread]: [...currentTimelines[thread], checkpoint]
    }))
    setSelected((currentSelected) => ({
      ...currentSelected,
      [thread]: checkpoint.id
    }))
  }

  function startRefund() {
    if (phase !== 'idle') return
    const base = ['human: 退掉 ' + order]
    const afterAgent = [...base, 'ai: tool_calls(refund ' + order + ')']
    push({
      id: thread + '-cp1',
      label: 'checkpoint 1 · agent',
      detail: '模型返回 refund tool_call；控制流进入 approval。',
      messages: afterAgent,
      status: 'ok'
    })
    push({
      id: thread + '-cp2',
      label: 'checkpoint 2 · approval',
      detail:
        'interrupt 暂停，Checkpointer 把现场落盘；进程可以退出，等人工审批。',
      messages: afterAgent,
      status: 'pause'
    })
    setPhases((value) => ({ ...value, [thread]: 'paused' }))
    setRuns((value) => ({ ...value, [thread]: 1 }))
    setNotice('')
  }

  function approve() {
    if (phase !== 'paused') return
    const pausedMessages = timeline.at(-1)?.messages ?? ['human: 退掉 ' + order]
    push({
      id: thread + '-cp3',
      label: 'checkpoint 3 · tools',
      detail:
        '同一 thread_id 用 Command({ resume }) 恢复；approval 节点从头重跑，refund 执行一次。',
      messages: [...pausedMessages, 'tool: 退款已提交（¥199）'],
      status: 'ok'
    })
    push({
      id: thread + '-cp4',
      label: 'checkpoint 4 · agent',
      detail: '模型看到 ToolMessage，生成最终回答，图走到 END。',
      messages: [
        ...pausedMessages,
        'tool: 退款已提交（¥199）',
        'ai: 退款已提交。'
      ],
      status: 'ok'
    })
    setPhases((value) => ({ ...value, [thread]: 'approved' }))
    setRuns((value) => ({ ...value, [thread]: 2 }))
    setNotice('')
  }

  function reject() {
    if (phase !== 'paused') return
    const pausedMessages = timeline.at(-1)?.messages ?? ['human: 退掉 ' + order]
    push({
      id: thread + '-cp3',
      label: 'checkpoint 3 · approval 恢复',
      detail:
        '恢复值为 reject：不执行任何工具，为所有挂起 tool_call 补 error ToolMessage，然后走 END。',
      messages: [...pausedMessages, 'tool(error): 退款申请已被拒绝'],
      status: 'fail'
    })
    setPhases((value) => ({ ...value, [thread]: 'rejected' }))
    setRuns((value) => ({ ...value, [thread]: 2 }))
    setNotice('')
  }

  function resumeOtherThread() {
    if (phase !== 'paused') return
    const other: ThreadId =
      thread === 'ticket-1001' ? 'ticket-1002' : 'ticket-1001'
    setThread(other)
    setNotice(
      phases[other] === 'paused'
        ? other +
            ' 也有自己的待恢复中断：Command({ resume }) 恢复的是它的暂停现场，不是另一条 thread 的。'
        : other +
            ' 没有待恢复的中断：Command({ resume }) 不能把另一条 thread 的暂停现场恢复到这里。thread_id 必须对得上。'
    )
  }

  function reset() {
    setTimelines((value) => ({ ...value, [thread]: emptyTimelines()[thread] }))
    setPhases((value) => ({ ...value, [thread]: 'idle' }))
    setRuns((value) => ({ ...value, [thread]: 0 }))
    setSelected((value) => ({ ...value, [thread]: thread + '-cp0' }))
    setNotice('')
  }

  return (
    <DemoFrame
      title="中断与恢复：同一条 thread 才能续上"
      hint="发起退款触发 interrupt，再选 approve / reject / 换 thread 恢复，观察 checkpoint 与节点重跑。">
      <div className="mem-tabs">
        {(Object.keys(threadOrder) as ThreadId[]).map((id) => (
          <button
            key={id}
            type="button"
            className={`mem-tab${thread === id ? ' active' : ''}`}
            onClick={() => {
              setThread(id)
              setNotice('')
            }}>
            <strong>{id}</strong>
            <span>
              {phases[id]} · {timelines[id].length} 个 checkpoint
            </span>
          </button>
        ))}
      </div>

      <div className="tool-grid">
        <div className="tool-panel">
          <div className="tool-panel-head">
            <span>审批控制</span>
            <span>phase: {phase}</span>
          </div>
          <div className="cr-metrics">
            <div>
              <span>approval 节点执行</span>
              <strong>{runs[thread]} 次</strong>
            </div>
            <div>
              <span>checkpoint</span>
              <strong>{timeline.length}</strong>
            </div>
          </div>

          <div className="mw-actions">
            <button
              type="button"
              className="demo-btn"
              onClick={startRefund}
              disabled={phase !== 'idle'}>
              发起退款
            </button>
            <button
              type="button"
              className="demo-btn"
              onClick={approve}
              disabled={phase !== 'paused'}>
              approve
            </button>
            <button
              type="button"
              className="demo-btn ghost"
              onClick={reject}
              disabled={phase !== 'paused'}>
              reject
            </button>
          </div>

          <div className="mw-actions">
            <button
              type="button"
              className="demo-btn ghost"
              onClick={resumeOtherThread}
              disabled={phase !== 'paused'}>
              换 thread 恢复
            </button>
            <button type="button" className="demo-btn ghost" onClick={reset}>
              重来
            </button>
          </div>

          {notice ? <p className="demo-warn">{notice}</p> : null}
          <p className="demo-note">
            interrupt 不是「暂停函数」：它抛一个特殊中断，让运行时在节点边界存
            checkpoint；恢复时整个节点从头重跑，所以 interrupt
            之前不要放副作用。
          </p>
        </div>

        <div className="tool-panel">
          <div className="tool-panel-head">
            <span>{thread} 的 checkpoint 时间线</span>
            <span>MemorySaver</span>
          </div>
          <ol className="mem-list">
            {timeline.map((checkpoint) => (
              <li
                key={checkpoint.id}
                className={
                  checkpoint.status === 'pause'
                    ? 'user'
                    : checkpoint.status === 'fail'
                      ? 'assistant'
                      : ''
                }>
                <button
                  type="button"
                  className="cr-pick"
                  onClick={() =>
                    setSelected((value) => ({
                      ...value,
                      [thread]: checkpoint.id
                    }))
                  }>
                  <span>{checkpoint.label}</span>
                  <strong>{checkpoint.detail}</strong>
                </button>
              </li>
            ))}
          </ol>

          {current ? (
            <>
              <p className="demo-note">{current.detail}</p>
              <pre className="ga-json">
                {JSON.stringify({ messages: current.messages }, null, 2)}
              </pre>
            </>
          ) : null}
        </div>
      </div>

      <p className="demo-note">
        三个硬前提缺一不可：compile 时挂 checkpointer、invoke 时传同一个
        thread_id、interrupt 的 payload 可 JSON 序列化。生产跨进程审批把
        MemorySaver 换成 PostgresSaver（2.4 / 9.3）。
      </p>
    </DemoFrame>
  )
}
