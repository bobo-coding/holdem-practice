/**
 * 练习目录（纯数据，不含 JSX，供页面与 scripts/check.ts 共用）。
 * id 是路由 /drills/:id；statId 是进度存储里的 key —— 两者都不要改。
 * level 标签用章节编号（C1–C7 核心章，附录 A–E）。
 */
import { LEVELS } from './curriculum'

export const RFI_DRILL = 'rfi-6max-100bb'

export interface DrillEntry {
  id: string
  /** 统计用的 drill id，与存储里的 key 一致 */
  statId: string
  name: string
  desc: string
  level: string
  ready: boolean
}

export const CATALOG: DrillEntry[] = [
  {
    id: 'rfi',
    statId: RFI_DRILL,
    name: '翻前范围训练器',
    desc: '随机位置 + 手牌，判断开池或弃牌',
    level: 'C2 翻前',
    ready: true,
  },
  {
    id: 'odds',
    statId: 'odds',
    name: '赔率闪卡',
    desc: '限时计算跟注所需的最低胜率',
    level: 'C3 数学',
    ready: true,
  },
  {
    id: 'ev',
    statId: 'ev',
    name: 'EV 计算题',
    desc: '诈唬 EV、盈亏平衡弃牌率、跟注 EV',
    level: 'C3 数学',
    ready: true,
  },
  {
    id: 'combo',
    statId: 'combo',
    name: 'Combo 计数',
    desc: '数组合、算阻断牌的影响',
    level: 'C6 读牌',
    ready: true,
  },
  {
    id: 'texture',
    statId: 'texture',
    name: 'Board Texture 分类',
    desc: '牌面归类 + 谁有范围优势（真实模拟数据）',
    level: 'C4 翻牌',
    ready: true,
  },
  {
    id: 'spot',
    statId: 'spot',
    name: 'Spot Trainer',
    desc: '完整局面多选 + 解析，覆盖翻后与深筹码',
    level: 'C4–C5 · 附录A/B',
    ready: true,
  },
  {
    id: 'readrange',
    statId: 'readrange',
    name: '范围推断题',
    desc: '在矩阵上画出对手范围，按组合数算重合度',
    level: 'C6 读牌',
    ready: true,
  },
  {
    id: 'freq',
    statId: 'freq',
    name: 'GTO 频率题',
    desc: 'MDF、诈唬占比、平衡需要的诈唬组合数',
    level: 'C6 · 附录C',
    ready: true,
  },
  {
    id: 'exploit',
    statId: 'exploit',
    name: '剥削调整题',
    desc: '给出对手统计，选择偏离均衡的方向',
    level: 'C6 剥削',
    ready: true,
  },
  {
    id: 'pushfold',
    statId: 'pushfold',
    name: 'Push/Fold 训练',
    desc: '3–15bb 单挑纳什表，SB 全下 / BB 跟注',
    level: '附录A 赛制',
    ready: true,
  },
  {
    id: 'nash',
    statId: 'nash',
    name: 'Push/Fold 纳什表（查表）',
    desc: '按 ante、动作、深度查范围，或直接输入手牌查阈值',
    level: '附录A 赛制',
    ready: true,
  },
  {
    id: 'icm',
    statId: 'icm',
    name: 'ICM 决策题',
    desc: '筹码折算奖金、泡沫期跟注所需胜率',
    level: '附录A 赛制',
    ready: true,
  },
  {
    id: 'session',
    statId: 'session',
    name: 'Session 日志',
    desc: '记录每次上桌：时长、盈亏、A/B/C 自评、tilt、离桌方式',
    level: 'C7 · 附录D',
    ready: true,
  },
]

export const DRILL_IDS: string[] = CATALOG.map((d) => d.id)

/** 一课对应的练习 id；查不到返回 undefined（页面回退到 /drills） */
function drillRule(lessonId: string): string | undefined {
  const [level, nStr] = lessonId.split('-')
  const n = Number(nStr)
  switch (level) {
    case 'L0':
      if (n === 6) return undefined // 术语表：回退到练习目录
      if (n === 7) return 'pushfold' // 现金局 vs 锦标赛
      return 'rfi'
    case 'L1':
      return 'rfi'
    case 'L2':
      if (n === 4 || n === 5 || n === 6 || n === 8) return 'ev'
      if (n === 7) return 'freq'
      if (n === 9) return 'combo'
      return 'odds'
    case 'L3':
      return n <= 2 ? 'texture' : 'spot'
    case 'L4':
      return n === 6 ? 'combo' : 'spot'
    case 'L5':
      return 'readrange'
    case 'L6':
      return n >= 6 && n !== 10 && n !== 12 ? 'exploit' : 'freq'
    case 'L7':
      return [5, 6, 7, 9].includes(n) ? 'icm' : 'pushfold'
    case 'L8':
      return 'spot'
    case 'L9':
      return 'session'
    default:
      return undefined
  }
}

/** 课 id → 本课相关练习 id。check 会校验所有值都在 CATALOG 里 */
export const LESSON_DRILL: Record<string, string> = Object.fromEntries(
  LEVELS.flatMap((l) => l.lessons)
    .map((l) => [l.id, drillRule(l.id)] as const)
    .filter((x): x is readonly [string, string] => !!x[1]),
)

export function drillPathFor(lessonId: string): string {
  const d = LESSON_DRILL[lessonId]
  return d ? `/drills/${d}` : '/drills'
}
