import type { QaItem } from '../data/types.ts'
import { RichText } from './rich-text.tsx'

export function QaBlock({
  title = '面试问答',
  items
}: {
  title?: string | undefined
  items: QaItem[]
}) {
  return (
    <section className="qa-block">
      <header className="qa-head">
        <span className="qa-tag">面试</span>
        <strong>{title}</strong>
        <span className="qa-count">{items.length} 组</span>
      </header>
      {items.map((item, index) => (
        <details
          className="qa-item"
          key={`${item.q}-${index}`}
          open={index === 0}>
          <summary>
            <span className="qa-index">Q{index + 1}</span>
            <RichText text={item.q} />
          </summary>
          <div className="qa-answer">
            <span className="qa-label">答</span>
            <RichText text={item.a} />
          </div>
          {item.follow ? (
            <div className="qa-follow">
              <div className="qa-follow-q">
                <span className="qa-label">追问</span>
                <RichText text={item.follow.q} />
              </div>
              <div className="qa-answer">
                <span className="qa-label">答</span>
                <RichText text={item.follow.a} />
              </div>
            </div>
          ) : null}
        </details>
      ))}
    </section>
  )
}
