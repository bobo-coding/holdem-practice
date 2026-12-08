import { navigate } from '../lib/router'
import { load } from '../lib/storage'
import { RangeTrainer } from '../features/RangeTrainer'
import { CalcDrill } from '../features/CalcDrill'
import { TextureDrill } from '../features/TextureDrill'
import { SpotTrainer } from '../features/SpotTrainer'
import { RangeReadDrill } from '../features/RangeReadDrill'
import { PushFoldDrill } from '../features/PushFoldDrill'
import { SessionLog } from '../features/SessionLog'
import { NashLookup } from '../features/NashLookup'
import { GENERATORS, type GeneratorId } from '../data/generators'
import { CATALOG } from '../data/drills'

export function DrillsPage() {
  const p = load()
  return (
    <>
      <div class="topbar">
        <h1>练习</h1>
      </div>

      {CATALOG.map((d) => {
        const s = p.drills[d.statId]
        const rate = s && s.attempts ? Math.round((s.correct / s.attempts) * 100) : null
        return (
          <div
            key={d.id}
            class={`card${d.ready ? ' tap' : ''}`}
            style={d.ready ? '' : 'opacity:.5'}
            onClick={() => d.ready && navigate(`/drills/${d.id}`)}
          >
            <div class="row">
              <b>{d.name}</b>
              <span class={`tag${rate !== null ? ' on' : ''}`}>
                {d.id === 'nash'
                  ? '查表'
                  : d.id === 'session'
                  ? `${new Set(p.sessions.map((x) => x.date)).size} / 30 天`
                  : d.ready
                    ? rate !== null
                      ? `${rate}% · ${s!.attempts} 题`
                      : '开始'
                    : '未上线'}
              </span>
            </div>
            <div class="muted">
              {d.level} · {d.desc}
            </div>
          </div>
        )
      })}
    </>
  )
}

export function DrillPage({ id }: { id: string }) {
  const entry = CATALOG.find((d) => d.id === id.split('?')[0])
  const isCalc = id in GENERATORS
  return (
    <>
      <div class="topbar">
        <span class="back" onClick={() => navigate('/drills')}>
          ‹ 练习
        </span>
        <h1 style="font-size:17px">{entry?.name ?? '练习'}</h1>
      </div>
      {id === 'rfi' ? (
        <RangeTrainer />
      ) : id === 'texture' ? (
        <TextureDrill />
      ) : id === 'spot' ? (
        <SpotTrainer />
      ) : id === 'readrange' ? (
        <RangeReadDrill />
      ) : id === 'pushfold' ? (
        <PushFoldDrill />
      ) : id === 'nash' ? (
        <NashLookup />
      ) : id === 'session' ? (
        <SessionLog />
      ) : isCalc ? (
        <CalcDrill id={id as GeneratorId} />
      ) : (
        <div class="card">这个训练还没上线。</div>
      )}
    </>
  )
}
