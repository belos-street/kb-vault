import type { Chapter } from '../data/types.ts'
import { projects } from '../data/projects.ts'
import {
  allLessons,
  depthCounts,
  liveLessons,
  totalMinutes
} from '../data/syllabus.ts'

export function Home({
  chapters,
  done,
  onOpen
}: {
  chapters: Chapter[]
  done: Set<string>
  onOpen: (id: string) => void
}) {
  const first = liveLessons[0]
  const slices = liveLessons

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-kicker">
            ML / DL / NLP 原理层 · 面向全栈工程师
          </div>
          <h1>
            从「会用 LangChain」
            <br />
            <span>到「能设计下一代 AI 应用」</span>
          </h1>
          <p className="hero-lead">
            6 个模块、16 篇。围绕「理解原理 → 优化 RAG/Agent → 技术选型」，
            不卷模型训练、不卷调参、不卷炼丹。每篇只补一个原理，并落回你的 AI
            应用。
          </p>
          <div className="hero-actions">
            {first ? (
              <button
                type="button"
                className="hero-cta"
                onClick={() => onOpen(first.id)}>
                从 {first.number} 开始
                <span aria-hidden="true">→</span>
              </button>
            ) : null}
            <button
              type="button"
              className="hero-secondary"
              onClick={() => {
                document
                  .getElementById('slice')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}>
              先看 16 篇主线
            </button>
          </div>
          <div className="hero-stats">
            <div>
              <strong>{chapters.length}</strong>
              <span>模块</span>
            </div>
            <div>
              <strong>{allLessons.length}</strong>
              <span>篇规划</span>
            </div>
            <div>
              <strong>{depthCounts.精讲}</strong>
              <span>精讲</span>
            </div>
            <div>
              <strong>{liveLessons.length}</strong>
              <span>篇已上线</span>
            </div>
            <div>
              <strong>{Math.round(totalMinutes / 60)}</strong>
              <span>小时课程</span>
            </div>
            <div>
              <strong>{projects.length}</strong>
              <span>份产出</span>
            </div>
          </div>
        </div>

        <aside className="hero-card" aria-label="每篇的学习卡">
          <div className="hero-card-head">
            <span className="hero-card-tag">每篇一张学习卡</span>
            <span className="hero-card-dot" />
          </div>
          <div className="hero-card-row">
            <span>本篇定位</span>
            <strong>只补一个原理</strong>
          </div>
          <div className="hero-card-row">
            <span>前置</span>
            <strong>上一篇</strong>
          </div>
          <div className="hero-card-row">
            <span>源码靶子</span>
            <strong>可逐行读</strong>
          </div>
          <div className="hero-card-row">
            <span>验收</span>
            <strong>3 条可断言</strong>
          </div>
          <div className="hero-card-row">
            <span>面试</span>
            <strong>能说出取舍</strong>
          </div>
          <div className="hero-card-foot">16 篇全部上线 · 2 份产出</div>
        </aside>
      </section>

      <section className="slice" id="slice" aria-labelledby="slice-title">
        <div className="section-head">
          <div>
            <span className="section-kicker">主线</span>
            <h2 id="slice-title">16 篇，六个模块</h2>
          </div>
          <span className="section-note">
            ML → DL → NLP → LLM → 应用选型 · 共 16 篇
          </span>
        </div>

        <div className="slice-grid">
          {slices.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className="slice-card"
              onClick={() => onOpen(item.id)}>
              <span className="slice-index">0{index + 1}</span>
              <span className="slice-number">{item.number}</span>
              <strong>{item.title}</strong>
              <p>{item.tagline}</p>
              <span className="slice-meta">
                {item.depth} · {item.minutes} 分钟 · {item.points.length}{' '}
                个知识点
              </span>
              <span className="slice-variable">靶子：{item.sourceTarget}</span>
              <span className="slice-arrow" aria-hidden="true">
                →
              </span>
            </button>
          ))}
        </div>
      </section>

      <section
        className="projects"
        id="projects"
        aria-labelledby="projects-title">
        <div className="section-head">
          <div>
            <span className="section-kicker">最终产出</span>
            <h2 id="projects-title">两份产出，直接用于评审</h2>
          </div>
          <span className="section-note">审计 → 选型</span>
        </div>

        <div className="project-grid">
          {projects.map((project) => (
            <button
              key={project.id}
              type="button"
              className="project-card"
              onClick={() => onOpen(project.startLessonId)}>
              <div className="project-card-head">
                <span className={`project-kind ${project.kind}`}>
                  {project.kind === 'growth' ? '生长链' : '独立项目'}
                </span>
                <span className="project-stages">
                  {project.stages.join(' → ')}
                </span>
              </div>
              <strong>{project.name}</strong>
              <p>{project.description}</p>
              <div className="project-card-foot">
                <span>{project.landingCount} 篇落点</span>
                <span>{project.artifact}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="how" aria-labelledby="how-title">
        <div className="section-head">
          <div>
            <span className="section-kicker">阅读方式</span>
            <h2 id="how-title">每篇按同一节奏推进</h2>
          </div>
        </div>
        <div className="how-grid">
          <div className="how-card">
            <span>01</span>
            <strong>先建立直觉</strong>
            <p>一个概念回答三问：是什么、为什么有效、和 RAG/Agent 什么关系。</p>
          </div>
          <div className="how-card">
            <span>02</span>
            <strong>再跑最小代码</strong>
            <p>用最短代码验证原理，观察输出怎么随参数变。</p>
          </div>
          <div className="how-card">
            <span>03</span>
            <strong>最后回落到场景</strong>
            <p>把结论翻译成检索优化、模型选型或评审会上的取舍理由。</p>
          </div>
        </div>
      </section>

      <section className="map" aria-labelledby="map-title">
        <div className="section-head">
          <div>
            <span className="section-kicker">课程地图</span>
            <h2 id="map-title">6 个模块，{allLessons.length} 篇</h2>
          </div>
          <span className="section-note">16 篇全部上线 · 按模块顺序读</span>
        </div>

        <div className="chapter-grid">
          {chapters.map((chapter) => {
            const live = chapter.lessons.filter((item) => item.live).length
            const finished = chapter.lessons.filter((item) =>
              done.has(item.id)
            ).length
            return (
              <article key={chapter.id} className="chapter-card">
                <header className="chapter-head">
                  <div>
                    <div className="chapter-label">
                      {chapter.label}
                      <span
                        className={`chapter-status${live > 0 ? ' live' : ''}`}>
                        {live > 0 ? `${live} 篇已上线` : '待更新'}
                      </span>
                    </div>
                    <h3>{chapter.title}</h3>
                    <p>{chapter.goal}</p>
                  </div>
                  <div className="chapter-progress">
                    <strong>
                      {finished}
                      <i>/{chapter.lessons.length}</i>
                    </strong>
                    <span>篇完成</span>
                  </div>
                </header>

                <ul className="lesson-list">
                  {chapter.lessons.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`lesson-row${
                          done.has(item.id) ? ' done' : ''
                        }`}
                        onClick={() => onOpen(item.id)}>
                        <span className="lesson-num">{item.number}</span>
                        <span className="lesson-main">
                          <strong>
                            {item.title}
                            <span
                              className={`depth-badge depth-${item.depth === '精讲' ? 'deep' : item.depth === '速过' ? 'fast' : 'intro'}`}>
                              {item.depth}
                            </span>
                            {done.has(item.id) ? (
                              <i className="lesson-check">✓</i>
                            ) : null}
                          </strong>
                          <small>{item.tagline}</small>
                        </span>
                        <span className="lesson-meta">
                          {item.points.length} 个知识点 · {item.minutes} 分钟
                        </span>
                        {item.live ? (
                          <span className="lesson-arrow" aria-hidden="true">
                            →
                          </span>
                        ) : (
                          <span className="lesson-badge">待更新</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
