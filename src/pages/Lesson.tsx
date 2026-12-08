import { useState } from 'preact/hooks'
import { findLesson } from '../data/curriculum'
import { LESSONS } from '../content/lessons'
import type { Block, Question } from '../content/types'
import { findTable, POSITION_LABEL, tierShading, type RangeTable } from '../data/ranges'
import { parseRange } from '../lib/range'
import { RangeGrid } from '../features/RangeGrid'
import { Cards } from '../features/Cards'
import { FLOPS } from '../data/flops'
import { TURNS, BLOCKERS } from '../data/postflop'
import { PUSHFOLD } from '../data/pushfold'
import { RiverSpot, RiverCoTable, RiverBbTable } from '../features/RiverTables'
import { nashRange, nashShade, NASH_SHADE_LABEL } from '../features/PushFoldDrill'
import { addMistake, markLesson, recordQuizScore, QUIZ_PASS_SCORE } from '../lib/storage'
import { findChapterOfLesson, neighborUnits } from '../data/chapters'
import { drillPathFor } from '../data/drills'
import { navigate } from '../lib/router'

/** 位置范围矩阵：按最早开池位置分层着色，范围外的牌也淡色显示层次 */
function tierProps(t: RangeTable) {
  const { shade, tiers } = tierShading(t)
  return { shade, tiers, shadeOut: true, shadeLabel: '颜色越深 = 越早的位置就开始开池' }
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'h':
      return <h2>{b.text}</h2>
    case 'p':
      return <p>{b.text}</p>
    case 'list':
      return b.ordered ? (
        <ol>
          {b.items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      ) : (
        <ul>
          {b.items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )
    case 'key':
      return (
        <div class="key">
          <b>{b.title}</b>
          {b.text}
        </div>
      )
    case 'warn':
      return (
        <div class="warn">
          <b>⚠ {b.title}</b>
          {b.text}
        </div>
      )
    case 'table':
      return (
        <table class="t">
          <thead>
            <tr>
              {b.head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )
    case 'range': {
      const table = findTable(b.tableId)
      if (!table) return null
      return (
        <RangeGrid
          inRange={parseRange(table.ranges[b.position])}
          label={POSITION_LABEL[b.position]}
          {...tierProps(table)}
        />
      )
    }
    case 'river':
      return b.view === 'spot' ? (
        <RiverSpot />
      ) : b.view === 'co' ? (
        <RiverCoTable scenario={b.scenario} withEV={b.withEV} only={b.only} />
      ) : (
        <RiverBbTable size={b.size} only={b.only} />
      )
    case 'pushfold': {
      const table = PUSHFOLD.find((t) => t.id === b.tableId)
      if (!table) return null
      return (
        <div>
          <RangeGrid
            inRange={nashRange(table, b.role, b.stack)}
            label={`${b.stack}bb ${b.role === 'push' ? 'SB 全下' : 'BB 跟注'}${table.dead ? '（有 ante）' : ''}`}
            shade={nashShade(table, b.role)}
            shadeLabel={NASH_SHADE_LABEL}
          />
          <div class="muted" style="font-size:12px;margin-top:6px">
            {table.conditions}
          </div>
          <div style="margin-top:6px;font-size:14px">
            <a
              style="color:var(--accent);cursor:pointer"
              onClick={() =>
                navigate(`/drills/nash?t=${table.id}&r=${b.role}&s=${b.stack}`)
              }
            >
              在查表页打开，换深度、查任意手牌 ›
            </a>
          </div>
        </div>
      )
    }
    case 'flops': {
      const rows = b.boards
        .map((key) => FLOPS.find((f) => f.board.join(' ') === key))
        .filter((f): f is (typeof FLOPS)[number] => !!f)
      return (
        <div class="flopdata">
          {b.caption && <div class="muted">{b.caption}</div>}
          <table class="t">
            <thead>
              <tr>
                <th>牌面</th>
                <th>CO 胜率</th>
                <th>两对+ CO/BB</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.board.join('')}>
                  <td>
                    <Cards cards={f.board} />
                  </td>
                  <td class={f.coEq >= 55 ? 'good' : f.coEq <= 51 ? 'bad' : ''}>
                    {f.coEq.toFixed(1)}%
                  </td>
                  <td>
                    {f.coStrong.toFixed(1)}% / {f.bbStrong.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div class="muted">
            CO 开池范围 vs BB 跟注范围，30 万次模拟。数据由 scripts/precompute-flops.ts 生成。
          </div>
        </div>
      )
    }
    case 'turns': {
      const c = TURNS.find((t) => t.flop.join(' ') === b.flop)
      if (!c) return null
      return (
        <div class="flopdata">
          {b.caption && <div class="muted">{b.caption}</div>}
          <div class="row" style="margin:8px 0">
            <span class="muted">翻牌</span>
            <Cards cards={c.flop} />
          </div>
          <table class="t">
            <thead>
              <tr>
                <th>转牌</th>
                <th>CO 胜率</th>
                <th>两对+ CO/BB</th>
              </tr>
            </thead>
            <tbody>
              {c.rows.map((r) => (
                <tr key={r.turn}>
                  <td>
                    <Cards cards={[r.turn]} />
                    <div class="muted" style="font-size:12px">{r.label.split('——')[1]?.trim()}</div>
                  </td>
                  <td class={r.coEq >= 57 ? 'good' : r.coEq <= 54.5 ? 'bad' : ''}>{r.coEq.toFixed(1)}%</td>
                  <td class={r.bbStrong > r.coStrong ? 'bad' : ''}>
                    {r.coStrong.toFixed(1)}% / {r.bbStrong.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div class="muted">范围为翻前范围，未按翻后行动收窄；方向性结论不受影响。</div>
        </div>
      )
    }
    case 'blockers': {
      const c = BLOCKERS.find((x) => x.board.join(' ') === b.board && x.target === b.target)
      if (!c) return null
      return (
        <div class="flopdata">
          {b.caption && <div class="muted">{b.caption}</div>}
          <div class="row" style="margin:8px 0">
            <Cards cards={c.board} />
          </div>
          <table class="t">
            <thead>
              <tr>
                <th>你持有</th>
                <th>对手{c.target}</th>
                <th>减少</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="muted">基准（无阻断）</td>
                <td>{c.baseline} 个组合</td>
                <td class="muted">—</td>
              </tr>
              {c.rows.map((r) => (
                <tr key={r.desc}>
                  <td>{r.desc}</td>
                  <td>{r.combos} 个组合</td>
                  <td class={r.combos < c.baseline ? 'good' : ''}>
                    {c.baseline ? Math.round((1 - r.combos / c.baseline) * 100) : 0}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }
    case 'replay':
      return (
        <div class="replay">
          <div class="muted setup">{b.setup}</div>
          <div class="row hero">
            <span class="muted">你的手牌</span>
            <Cards cards={b.hero} size="lg" />
          </div>
          {b.steps.map((s, i) => (
            <div class="step" key={i}>
              <div class="row">
                <b>{s.street}</b>
                {s.pot && <span class="tag">底池 {s.pot}</span>}
              </div>
              {s.board && <Cards cards={s.board} />}
              <div class="act">{s.action}</div>
              {s.note && <div class="note">{s.note}</div>}
            </div>
          ))}
        </div>
      )
  }
}

function Quiz({ questions, lessonId }: { questions: Question[]; lessonId: string }) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [ok, setOk] = useState(0)
  const [done, setDone] = useState(false)
  const q = questions[i]

  function retry() {
    setI(0)
    setPicked(null)
    setOk(0)
    setDone(false)
  }

  if (done || !q) {
    const score = Math.round((ok / questions.length) * 100)
    const passed = score >= QUIZ_PASS_SCORE
    const chapter = findChapterOfLesson(lessonId)?.chapter
    const { next } = neighborUnits(lessonId)
    return (
      <div class="card">
        <div class={`verdict ${passed ? 'ok' : 'no'}`}>
          {passed ? `小测通过 · ${score} 分` : `未通过（${ok}/${questions.length}）`}
        </div>
        <div class="muted" style="text-align:center">
          {passed
            ? `答对 ${ok} / ${questions.length}，本课已完成`
            : `答对 2/3 以上才算完成本课。错题已进错题本，回看正文后再试。`}
        </div>
        {!passed && (
          <div class="btns">
            <button class="btn primary" onClick={retry}>
              再试一次
            </button>
          </div>
        )}
        <div class="btns">
          <button class="btn ghost" onClick={() => navigate(chapter ? `/level/${chapter.id}` : '/')}>
            回到本章
          </button>
          <button class={`btn${passed && !next ? ' primary' : ''}`} onClick={() => navigate(drillPathFor(lessonId))}>
            去练习
          </button>
          {passed && next && (
            <button class="btn primary" onClick={() => navigate(`/lesson/${next.unit.primary}`)}>
              下一节
            </button>
          )}
        </div>
      </div>
    )
  }

  function choose(n: number) {
    if (picked !== null || !q) return
    setPicked(n)
    if (n === q.answer) setOk((v) => v + 1)
    else addMistake({ id: q.id, tag: q.tag, prompt: q.prompt })
  }

  function next() {
    if (i + 1 >= questions.length) {
      const score = Math.round((ok / questions.length) * 100)
      // 只有通过才标记完成；没过只记最高分，已完成的课不降级
      if (score >= QUIZ_PASS_SCORE) markLesson(lessonId, score)
      else recordQuizScore(lessonId, score)
      setDone(true)
    } else {
      setI(i + 1)
      setPicked(null)
    }
  }
  return (
    <div class="card">
      <div class="row">
        <b>出师小测</b>
        <span class="tag">
          {i + 1} / {questions.length}
        </span>
      </div>
      <p style="margin:12px 0">{q.prompt}</p>
      {q.options.map((opt, n) => {
        let style = ''
        if (picked !== null) {
          if (n === q.answer) style = 'border-color:var(--accent);color:var(--accent)'
          else if (n === picked) style = 'border-color:var(--bad);color:var(--bad)'
        }
        return (
          <div class="btns" key={opt} style="margin:8px 0">
            <button class="btn" style={style} onClick={() => choose(n)}>
              {opt}
            </button>
          </div>
        )
      })}
      {picked !== null && (
        <>
          <div class={`key`} style="margin-top:12px">
            <b>{picked === q.answer ? '答对了' : '解析'}</b>
            {q.explain}
          </div>
          <div class="btns">
            <button class="btn primary" onClick={next}>
              {i + 1 >= questions.length ? '完成' : '下一题'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function Pager({ lessonId }: { lessonId: string }) {
  const { prev, next } = neighborUnits(lessonId)
  if (!prev && !next) return null
  return (
    <div class="pager">
      <div>
        {prev && (
          <div class="card tap" onClick={() => navigate(`/lesson/${prev.unit.primary}`)}>
            <div class="muted">‹ 上一节 · {prev.unit.id}</div>
            <div class="ttl">{prev.unit.title}</div>
          </div>
        )}
      </div>
      <div style="text-align:right">
        {next && (
          <div class="card tap" onClick={() => navigate(`/lesson/${next.unit.primary}`)}>
            <div class="muted">下一节 · {next.unit.id} ›</div>
            <div class="ttl">{next.unit.title}</div>
          </div>
        )}
      </div>
    </div>
  )
}

export function LessonPage({ id }: { id: string }) {
  const meta = findLesson(id)
  const content = LESSONS[id]
  const where = findChapterOfLesson(id)
  if (!meta || !content) return <div class="card">这一课的正文还没上线。</div>

  return (
    <>
      <div class="topbar">
        <span class="back" onClick={() => navigate(where ? `/level/${where.chapter.id}` : '/')}>
          ‹ {where ? where.chapter.id : '返回'}
        </span>
        <h1 style="font-size:17px">{meta.lesson.title}</h1>
      </div>

      {where && (
        <div class="muted" style="margin:-4px 0 8px">
          {where.chapter.id} {where.chapter.title} · {where.unit.title}
          {where.isPrimary ? '' : ' · 延伸阅读'}　{id}
        </div>
      )}

      <div class="lesson">
        <div class="goal">本课目标：{content.goal}</div>
        {content.blocks.map((b, i) => (
          <BlockView key={i} b={b} />
        ))}
      </div>

      <div style="height:20px" />
      <Quiz key={id} questions={content.quiz} lessonId={id} />
      <Pager lessonId={id} />
    </>
  )
}
