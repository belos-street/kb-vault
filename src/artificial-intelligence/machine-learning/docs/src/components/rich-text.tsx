import { renderToString } from 'katex'

const inlinePattern =
  /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\$[^$\n]+\$|<br\s*\/?>)/g

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

export function RichText({ text }: { text: string }) {
  const parts = text.split(inlinePattern)

  return (
    <span className="rich-text">
      {parts.map((part, index) => {
        if (!part) return null
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={index}>{part.slice(2, -2)}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={index} className="inline-code">
              {part.slice(1, -1)}
            </code>
          )
        }
        if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
          const html = renderToString(part.slice(1, -1), {
            displayMode: false,
            throwOnError: false,
            strict: false
          })
          return (
            <span
              key={index}
              className="inline-math"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          )
        }
        if (/^<br\s*\/?>$/i.test(part)) {
          return <br key={index} />
        }
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
        if (link) {
          const [, label, href] = link
          if (label && href) {
            const external = /^https?:\/\//.test(href)
            return (
              <a
                key={index}
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noreferrer' : undefined}>
                {label}
              </a>
            )
          }
        }
        return <span key={index}>{decodeEntities(part)}</span>
      })}
    </span>
  )
}
