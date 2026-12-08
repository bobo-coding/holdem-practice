import { useState } from 'preact/hooks'
import { findLesson, findLevel } from '../data/curriculum'
import { findChapter, findChapterOfLesson, type Chapter, type Unit } from '../data/chapters'
import { hasContent } from '../content/lessons'
import { load, type Progress } from '../lib/storage'
import { navigate } from '../lib/router'

/** 路由 /level/:id —— id 现在是章 id（C1–C7、A–E）；旧的级 id（L0–L10）给出去向提示 */
export function LevelPage({ id }: { id: string }) {
  const chapter = findChapter(id)
  if (chapter) return <ChapterPage chapter={chapter} />
  const level = findLevel(id)
  if (level) return <OldLevelNotice id={id} />
  return (
    <>
      <div class="topbar">
        <span class="back" onClick={() => navigate('/')}>
          ‹ 返回
        </span>
      </div>
      <div class="card">没有这一章。</div>
    </>
  )
}

function OldLevelNotice({ id }: { id: string }) {
  const level = findLevel(id)!
  // 这一级的课现在分散在哪些章里（按首次出现顺序）
  const chapters: Chapter[] = []
  for (const l of level.lessons) {
    const c = findChapterOfLesson(l.id)?.chapter
    if (c && !chapters.includes(c)) chapters.push(c)
  }
  return (
    <>
      <div class="topbar">
        <span class="back" onClick={() => navigate('/')}>
          ‹ 返回
        </span>
        <h1>
          {level.id} · {level.name}
        </h1>
      </div>
      <div class="card">
        课程已按章节重新组织，原「{level.id} · {level.name}」的 {level.lessons.length}{' '}
        课都还在，课号不变、进度保留，现在分布在下面这些章里：
      </div>
      {chapters.map((c) => {
        const n = level.lessons.filter((l) => findChapterOfLesson(l.id)?.chapter === c).length
        return (
          <div key={c.id} class="card tap" onClick={() => navigate(`/level/${c.id}`)}>
            <div class="row">
              <b>
                {c.id} · {c.title}
              </b>
              <span class="tag">{n} 课</span>
            </div>
            <div class="muted">{c.track === 'core' ? '核心章' : '附录 · 选读'}</div>
          </div>
        )
      })}
    </>
  )
}

function ChapterPage({ chapter }: { chapter: Chapter }) {
  const p = load()
  const done = chapter.units.filter((u) => p.lessons[u.primary]?.done).length
  return (
    <>
      <div class="topbar">
        <span class="back" onClick={() => navigate('/')}>
          ‹ 返回
        </span>
        <h1>
          {chapter.id} · {chapter.title}
        </h1>
      </div>

      <div class="card">
        <div class="row">
          <span class="muted">{chapter.track === 'core' ? '核心章' : '附录 · 选读'}</span>
          <span class="muted">
            {done} / {chapter.units.length} 节
          </span>
        </div>
        <div>{chapter.blurb}</div>
        <div class="bar">
          <i style={`width:${(done / chapter.units.length) * 100}%`} />
        </div>
      </div>

      {chapter.units.map((u, i) => (
        <UnitCard key={u.id} unit={u} index={i} p={p} />
      ))}
    </>
  )
}

function UnitCard({ unit, index, p }: { unit: Unit; index: number; p: Progress }) {
  const [open, setOpen] = useState(false)
  const ok = hasContent(unit.primary)
  const done = !!p.lessons[unit.primary]?.done
  const primaryTitle = findLesson(unit.primary)?.lesson.title ?? unit.primary
  const mergedDone = unit.merged.filter((id) => p.lessons[id]?.done).length

  return (
    <div class="card unit">
      <div
        class={ok ? 'tap' : ''}
        style={ok ? 'cursor:pointer' : 'opacity:.5'}
        onClick={() => ok && navigate(`/lesson/${unit.primary}`)}
      >
        <div class="row">
          <span>
            <span class="muted">{String(index + 1).padStart(2, '0')}</span> <b>{unit.title}</b>
          </span>
          <span class={`tag${done ? ' on' : ''}`}>{done ? '已完成' : ok ? '学习' : '未上线'}</span>
        </div>
        {unit.title !== primaryTitle && (
          <div class="muted">
            主线：{unit.primary} {primaryTitle}
          </div>
        )}
      </div>

      {unit.merged.length > 0 && (
        <>
          <div class="unit-more" onClick={() => setOpen(!open)}>
            <span>
              延伸阅读 {open ? '⌄' : '›'}
            </span>
            <span class="muted">
              {mergedDone}/{unit.merged.length} 已读
            </span>
          </div>
          {open &&
            unit.merged.map((id) => {
              const m = findLesson(id)
              const has = hasContent(id)
              const d = !!p.lessons[id]?.done
              return (
                <div
                  key={id}
                  class="unit-sub"
                  style={has ? '' : 'opacity:.5'}
                  onClick={() => has && navigate(`/lesson/${id}`)}
                >
                  <span>
                    <span class="muted">{id}</span> {m?.lesson.title ?? id}
                  </span>
                  <span class={`dot${d ? ' on' : ''}`} title={d ? '已完成' : '未完成'} />
                </div>
              )
            })}
        </>
      )}
    </div>
  )
}
