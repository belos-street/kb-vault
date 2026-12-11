import { useMemo, useState } from 'react'
import { DemoFrame } from '../components/demo-frame.tsx'

interface MiniChunk {
  id: string
  title: string
  text: string
}

const chunks: MiniChunk[] = [
  {
    id: 'c-refund-timing',
    title: '退款到账时效',
    text: '退款到账时效按支付渠道区分：微信与支付宝 1-3 个工作日，企业网银 5-7 个工作日。'
  },
  {
    id: 'c-refund-policy',
    title: '退款政策总则',
    text: '签收后 7 天内可申请无理由退款，款项原路退回，通常 3-5 个工作日。'
  },
  {
    id: 'c-order',
    title: '订单查询与改址',
    text: '订单 ORD-1024 已于 2026-11-28 签收，签收后改址需联系客服并补差价。'
  },
  {
    id: 'c-logi',
    title: '物流时效与签收',
    text: '华东与华南 48 小时内送达，西北 72 小时，签收后 24 小时内可申请改址。'
  },
  {
    id: 'c-invoice-title',
    title: '发票抬头与合同主体',
    text: '发票抬头必须与合同主体一致，合同主体变更后 30 天内红冲重开。'
  },
  {
    id: 'c-invoice-rule',
    title: '发票开具规则',
    text: '开票时间：订单完成后 24 小时内，发票金额以实付金额为准，不含优惠券抵扣。'
  },
  {
    id: 'c-member',
    title: '会员权益',
    text: '会员分银卡、金卡、黑卡三档，金卡每月一张免运费券，等级每月 1 日更新。'
  }
]

const presets = ['ORD-1024 签收', '退款多久到账', '发票抬头合同主体'] as const

const concepts = [
  '退款',
  '退回',
  '到账',
  '发票',
  '开票',
  '抬头',
  '合同',
  '主体',
  '签收',
  '订单',
  '会员',
  '优惠券',
  '支付',
  '网银'
]

function tokenize(text: string): string[] {
  const lower = text.toLowerCase()
  const tokens: string[] = []
  for (const match of lower.matchAll(/[a-z0-9][a-z0-9._-]*/g)) {
    tokens.push(match[0])
  }
  const cjk = lower.replace(/[^\u4e00-\u9fa5]+/g, ' ')
  for (const run of cjk.split(/\s+/)) {
    if (run.length === 1) {
      tokens.push(run)
      continue
    }
    for (let i = 0; i < run.length - 1; i += 1) {
      tokens.push(run.slice(i, i + 2))
    }
  }
  return tokens
}

function fakeEmbed(text: string): number[] {
  const counts = concepts.map((word) => text.split(word).length - 1)
  const norm = Math.sqrt(counts.reduce((sum, value) => sum + value * value, 0))
  if (norm === 0) return counts
  return counts.map((value) => value / norm)
}

function cosine(a: number[], b: number[]): number {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0
    const y = b[i] ?? 0
    dot += x * y
    na += x * x
    nb += y * y
  }
  if (na === 0 || nb === 0) return 0
  return dot / Math.sqrt(na * nb)
}

interface Ranked {
  id: string
  title: string
  score: number
}

function bm25(query: string): Ranked[] {
  const documents = chunks.map((chunk) =>
    tokenize(`${chunk.title} ${chunk.text}`)
  )
  const average =
    documents.reduce((sum, tokens) => sum + tokens.length, 0) / documents.length
  const queryTokens = [...new Set(tokenize(query))]
  const df = new Map<string, number>()
  for (const tokens of documents) {
    for (const token of new Set(tokens)) {
      df.set(token, (df.get(token) ?? 0) + 1)
    }
  }
  const scored = chunks.map((chunk, index) => {
    const tokens = documents[index] ?? []
    const tf = new Map<string, number>()
    for (const token of tokens) tf.set(token, (tf.get(token) ?? 0) + 1)
    let score = 0
    for (const token of queryTokens) {
      const frequency = tf.get(token) ?? 0
      if (frequency === 0) continue
      const docFrequency = df.get(token) ?? 0
      const idf = Math.log(
        1 + (chunks.length - docFrequency + 0.5) / (docFrequency + 0.5)
      )
      score +=
        (idf * frequency * 2.2) /
        (frequency + 1.2 * (1 - 0.75 + (0.75 * tokens.length) / average))
    }
    return { id: chunk.id, title: chunk.title, score }
  })
  return scored
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
}

function vector(query: string): Ranked[] {
  const queryVector = fakeEmbed(query)
  return chunks
    .map((chunk) => ({
      id: chunk.id,
      title: chunk.title,
      score: cosine(queryVector, fakeEmbed(`${chunk.title} ${chunk.text}`))
    }))
    .filter((item) => item.score > 0.05)
    .sort((left, right) => right.score - left.score)
}

function rrf(lists: Ranked[][]): Ranked[] {
  const scores = new Map<string, number>()
  const titles = new Map<string, string>()
  for (const list of lists) {
    list.forEach((item, index) => {
      scores.set(item.id, (scores.get(item.id) ?? 0) + 1 / (60 + index + 1))
      titles.set(item.id, item.title)
    })
  }
  return [...scores.entries()]
    .map(([id, score]) => ({ id, title: titles.get(id) ?? id, score }))
    .sort((left, right) => right.score - left.score)
}

function rerank(query: string, list: Ranked[]): Ranked[] {
  const terms = [...new Set(tokenize(query))]
  const clean = query.replace(/[\s，。？！、：；]/g, '')
  return list
    .map((item) => {
      const chunk = chunks.find((candidate) => candidate.id === item.id)
      const text = `${chunk?.title ?? ''} ${chunk?.text ?? ''}`
      const matched = terms.filter((term) => text.includes(term)).length
      const coverage = terms.length === 0 ? 0 : matched / terms.length
      let phrase = 0
      for (let length = Math.min(6, clean.length); length >= 3; length -= 1) {
        if (clean.slice(0, length) && text.includes(clean.slice(0, length))) {
          phrase = length / 6
          break
        }
      }
      return { ...item, score: 0.6 * coverage + 0.4 * phrase }
    })
    .sort((left, right) => right.score - left.score)
}

/** 订单号这类精确词在 RRF 后给一个小加权，用来打破两路打平 */
function exactTermBoost(query: string, list: Ranked[]): Ranked[] {
  const terms = [...new Set(tokenize(query))].filter(
    (token) => token.length >= 4 && /[0-9]/.test(token)
  )
  if (terms.length === 0) return list
  return list
    .map((item) => {
      const chunk = chunks.find((candidate) => candidate.id === item.id)
      const text = `${chunk?.title ?? ''} ${chunk?.text ?? ''}`.toLowerCase()
      return terms.some((term) => text.includes(term))
        ? { ...item, score: item.score + 0.01 }
        : item
    })
    .sort((left, right) => right.score - left.score)
}

function Column({
  label,
  note,
  list,
  highlight
}: {
  label: string
  note: string
  list: Ranked[]
  highlight?: string
}) {
  const top = list.slice(0, 4)
  const max = Math.max(...top.map((item) => item.score), 1e-6)
  return (
    <div className="ranked-list">
      <div className="ranked-head">
        <span>{label}</span>
        <span>{note}</span>
      </div>
      {top.map((item, index) => (
        <div
          key={item.id}
          className={`ranked-row${item.id === highlight ? ' in-top' : ''}`}>
          <span className="ranked-index">{index + 1}</span>
          <span className="ranked-title">
            <strong>{item.id.replace('c-', '')}</strong>
            {item.title}
          </span>
          <span className="ranked-bar">
            <i style={{ width: `${(item.score / max) * 100}%` }} />
          </span>
          <span className="ranked-score">{item.score.toFixed(3)}</span>
        </div>
      ))}
      {top.length === 0 ? <div className="ranked-row">无命中</div> : null}
    </div>
  )
}

export function HybridFusionDemo() {
  const [query, setQuery] = useState<string>(presets[0])
  const [useRerank, setUseRerank] = useState(false)

  const lexical = useMemo(() => bm25(query), [query])
  const semantic = useMemo(() => vector(query), [query])
  const fused = useMemo(
    () => exactTermBoost(query, rrf([semantic, lexical])),
    [semantic, lexical, query]
  )
  const final = useMemo(
    () => (useRerank ? rerank(query, fused) : fused),
    [useRerank, query, fused]
  )
  const gold = query.includes('ORD')
    ? 'c-order'
    : query.includes('发票')
      ? 'c-invoice-title'
      : 'c-refund-timing'

  return (
    <DemoFrame
      title="混合召回实验台"
      hint="同一份 6 条语料：左看 BM25，中看向量，右看 RRF 融合；再切换 rerank 看排序变化。">
      <div className="preset-row">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            className="preset-btn"
            onClick={() => setQuery(preset)}>
            {preset}
          </button>
        ))}
      </div>

      <div className="demo-sliders" style={{ marginTop: 10 }}>
        <label>
          <span>query：{query}</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button
          type="button"
          className={`demo-btn${useRerank ? '' : ' ghost'}`}
          onClick={() => setUseRerank((value) => !value)}>
          {useRerank ? 'rerank 已开' : 'rerank 已关'}
        </button>
      </div>

      <div
        className="fusion-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 12,
          marginTop: 14
        }}>
        <Column label="BM25" note="精确词" list={lexical} highlight={gold} />
        <Column label="向量" note="语义" list={semantic} highlight={gold} />
        <Column
          label={useRerank ? 'RRF + rerank' : 'RRF + 精确词'}
          note="top-4"
          list={final}
          highlight={gold}
        />
      </div>

      <div className="demo-metrics">
        <div>
          <span>gold 在 BM25 的名次</span>
          <strong>
            {lexical.findIndex((item) => item.id === gold) + 1 || '—'}
          </strong>
        </div>
        <div>
          <span>gold 在向量的名次</span>
          <strong>
            {semantic.findIndex((item) => item.id === gold) + 1 || '—'}
          </strong>
        </div>
        <div>
          <span>gold 在融合后的名次</span>
          <strong>
            {final.findIndex((item) => item.id === gold) + 1 || '—'}
          </strong>
        </div>
      </div>

      <p className="demo-note">
        切到「ORD-1024
        签收」：向量侧只按「签收」排，物流块第一、订单块第二；BM25
        把订单块排第一；RRF
        两路打平，精确词加权把订单块顶到第一。再切到「发票抬头合同主体」并打开
        rerank：短语命中会把抬头块进一步拉开。
      </p>
    </DemoFrame>
  )
}
