import {
  APPENDIX_CHAPTERS,
  CORE_CHAPTERS,
  CORE_LESSON_COUNT,
  CORE_LESSON_IDS,
  lessonsOfUnit,
  type Chapter,
} from '../data/chapters'
import { TOTAL_LESSONS } from '../data/curriculum'
import { load, type Progress } from '../lib/storage'
import { navigate } from '../lib/router'

function ChapterCard({ c, p }: { c: Chapter; p: Progress }) {
  const done = c.units.filter((u) => p.lessons[u.primary]?.done).length
  const total = c.units.length
  const lessons = c.units.flatMap(lessonsOfUnit).length
  return (
    <div class="card tap" onClick={() => navigate(`/level/${c.id}`)}>
      <div class="row">
        <b>
          {c.id} · {c.title}
        </b>
        <span class={`tag${done === total ? ' on' : ''}`}>
          {done}/{total} 节
        </span>
      </div>
      <div class="muted">
        {c.blurb}
        {c.track === 'core' && lessons > total ? `（含 ${lessons} 课）` : ''}
      </div>
      <div class="bar">
        <i style={`width:${(done / total) * 100}%`} />
      </div>
    </div>
  )
}

export function Home() {
  const p = load()
  const coreDone = CORE_LESSON_IDS.filter((id) => p.lessons[id]?.done).length
  const coreUnits = CORE_CHAPTERS.reduce((n, c) => n + c.units.length, 0)
  const appendixIds = APPENDIX_CHAPTERS.flatMap((c) => c.units.flatMap(lessonsOfUnit))
  const appendixDone = appendixIds.filter((id) => p.lessons[id]?.done).length

  return (
    <>
      <div class="topbar">
        <h1>德州扑克训练</h1>
      </div>

      <div class="card">
        <div class="row">
          <b>核心进度</b>
          <span class="muted">
            {coreDone} / {CORE_LESSON_COUNT} 课
          </span>
        </div>
        <div class="bar">
          <i style={`width:${(coreDone / CORE_LESSON_COUNT) * 100}%`} />
        </div>
        <div class="muted" style="margin-top:10px">
          核心 {CORE_CHAPTERS.length} 章 {coreUnits} 节，打完即覆盖业余玩家 80% 的决策；附录选读。
        </div>
      </div>

      <div class="card tap" onClick={() => navigate('/drills/rfi')}>
        <div class="row">
          <b>今日训练 · 翻前范围</b>
          <span class="tag on">开始</span>
        </div>
        <div class="muted">随机位置 + 随机手牌，判断开池或弃牌。出题偏向边界手牌。</div>
      </div>

      {CORE_CHAPTERS.map((c) => (
        <ChapterCard key={c.id} c={c} p={p} />
      ))}

      <details class="appendix">
        <summary>
          <span>附录 · 选读（A–E）</span>
          <span class="muted">
            {appendixDone} / {appendixIds.length} 课
          </span>
        </summary>
        <div class="muted" style="margin:4px 2px 12px">
          赛制专项、进阶专题、GTO、心态与工具。不计入核心进度，按需阅读。全部 {TOTAL_LESSONS} 课正文均保留。
        </div>
        {APPENDIX_CHAPTERS.map((c) => (
          <ChapterCard key={c.id} c={c} p={p} />
        ))}
      </details>
    </>
  )
}
