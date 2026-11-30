import type { Block } from '../data/types.ts'

type FigureBlock = Extract<Block, { kind: 'figure' }>

export function FigureBlock({ block }: { block: FigureBlock }) {
  return (
    <figure className="svg-figure">
      {block.title ? (
        <figcaption className="figure-title">{block.title}</figcaption>
      ) : null}
      <div
        className="figure-canvas"
        // 只用于本仓库手写的静态 SVG
        dangerouslySetInnerHTML={{ __html: block.svg }}
      />
      {block.caption ? (
        <figcaption className="figure-caption">{block.caption}</figcaption>
      ) : null}
    </figure>
  )
}
