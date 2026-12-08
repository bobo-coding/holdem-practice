/**
 * 章节层：课之上的一层导航。
 *
 * 核心 7 章把 55 课吸收为 28 个学习单元，5 个附录（A–E）收纳其余 61 课，每课一个单元。
 * 课 id（如 L1-03）永不改：正文交叉引用、进度 key、错题 id 都依赖它。
 * 每课必须在这里恰好出现一次（作为某单元的 primary 或 merged），pnpm check 会校验。
 */
import { findLesson } from './curriculum'

export interface Unit {
  id: string
  title: string
  /** 主线课 id：完成它即算本单元完成 */
  primary: string
  /** 并入本单元的课 id，作为「延伸阅读」 */
  merged: string[]
}

export interface Chapter {
  id: string
  title: string
  track: 'core' | 'appendix'
  blurb: string
  units: Unit[]
}

type UnitSpec = [title: string, lessons: string[]]

function core(id: string, title: string, blurb: string, specs: UnitSpec[]): Chapter {
  return {
    id,
    title,
    track: 'core',
    blurb,
    units: specs.map(([t, [primary, ...merged]], i) => ({
      id: `${id}-${String(i + 1).padStart(2, '0')}`,
      title: t,
      primary: primary!,
      merged,
    })),
  }
}

function appendix(id: string, title: string, blurb: string, lessons: string[]): Chapter {
  return {
    id,
    title,
    track: 'appendix',
    blurb,
    units: lessons.map((l, i) => ({
      id: `${id}-${String(i + 1).padStart(2, '0')}`,
      title: findLesson(l)?.lesson.title ?? l,
      primary: l,
      merged: [],
    })),
  }
}

/** 'L7', 3, 5 → ['L7-03', 'L7-04', 'L7-05'] */
const span = (level: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${level}-${String(from + i).padStart(2, '0')}`)

export const CORE_CHAPTERS: Chapter[] = [
  core('C1', '入门：规则、牌型、位置', '一手牌怎么进行、谁大谁小、为什么位置值钱。', [
    ['牌桌与行动顺序', ['L0-01']],
    ['牌型大小', ['L0-02']],
    ['位置', ['L0-03']],
    ['下注结构与完整一手牌走读', ['L0-04', 'L0-08']],
  ]),
  core('C2', '翻前：位置范围', '按位置开池，面对加注知道该 3bet、跟注还是弃牌。', [
    ['起手牌与范围矩阵', ['L1-01', 'L1-02']],
    ['各位置开池范围', ['L1-03']],
    ['面对开池：3bet / 跟注 / 弃牌', ['L1-04', 'L1-05', 'L1-07']],
    ['4bet 与盲注防守', ['L1-06', 'L1-08']],
    ['翻前常见漏洞', ['L1-12']],
  ]),
  core('C3', '扑克数学：赔率与胜率', 'Outs、底池赔率、EV —— 每个跟注和诈唬背后的那笔账。', [
    ['Outs 与底池赔率', ['L2-01', 'L2-02']],
    ['胜率、隐含赔率与 EV', ['L2-03', 'L2-04', 'L2-05']],
    ['诈唬盈亏平衡与弃牌权益', ['L2-06', 'L3-13']],
  ]),
  core('C4', '翻牌：牌面、c-bet、尺度', '读懂牌面、判断谁有范围优势，决定下不下注、下多大。', [
    ['牌面结构', ['L3-01']],
    ['范围优势与 c-bet（含有位/无位差异）', ['L3-02', 'L3-03', 'L3-05']],
    ['下注尺度', ['L3-04']],
    ['面对 c-bet 与过牌加注', ['L3-06', 'L3-10']],
    ['听牌与半诈唬', ['L3-07']],
  ]),
  core('C5', '转河：多街规划', '提前规划街数，转牌继续还是收手，河牌价值与诈唬。', [
    ['街数规划与转牌变化', ['L3-11', 'L4-01', 'L0-05']],
    ['二枪、转牌尺度与延迟 c-bet', ['L4-02', 'L4-03', 'L4-04']],
    ['河牌价值下注与诈唬', ['L4-07', 'L4-08', 'L2-08']],
    ['河牌面对大注与加注', ['L4-09', 'L4-10']],
  ]),
  core('C6', '读牌与剥削', '逐街收窄对手范围，按对手类型偏离基准策略。', [
    ['逐街收窄范围', ['L5-01', 'L5-02']],
    ['对手类型、统计与尺度泄漏', ['L5-03', 'L5-04', 'L5-06']],
    ['组合计数与阻断牌', ['L2-09', 'L4-06']],
    ['GTO 基准与剥削调整', ['L6-06', 'L6-07', 'L6-08']],
  ]),
  core('C7', '常见漏洞与复盘', '把学过的东西变成习惯：找漏洞、复盘、改进。', [
    ['翻后常见漏洞汇总', ['L3-14', 'L4-14']],
    ['复盘流程', ['L9-07']],
    ['找漏洞与改进循环', ['L10-03', 'L10-07']],
  ]),
]

export const APPENDIX_CHAPTERS: Chapter[] = [
  appendix('A', '赛制专项', '锦标赛（ICM、Push/Fold）与现金局深度打法，按你玩的赛制选读。', [
    'L0-07',
    'L1-09',
    'L1-10',
    ...span('L7', 1, 12),
    ...span('L8', 2, 8),
  ]),
  appendix('B', '进阶翻前/翻后', 'Squeeze、慢打、多人底池、浮牌等核心路径之外的专题。', [
    'L1-11',
    'L3-08',
    'L3-09',
    'L3-12',
    'L4-05',
    'L4-11',
    'L4-13',
    'L8-01',
  ]),
  appendix('C', 'GTO 进阶', '均衡、无差异点、solver 读法与节点锁定。', [
    ...span('L6', 1, 5),
    ...span('L6', 9, 12),
    'L2-07',
    'L4-12',
    'L5-09',
  ]),
  appendix('D', '心态、资金与工具', '方差、资金管理、tilt、HUD 与数据库、训练计划。', [
    'L2-10',
    'L5-05',
    'L5-07',
    'L5-08',
    'L5-10',
    ...span('L9', 1, 6),
    'L9-08',
    'L10-01',
    'L10-02',
    'L10-04',
    'L10-05',
    'L10-06',
    'L10-08',
  ]),
  appendix('E', '术语速查', '中英对照术语表，随时查。', ['L0-06']),
]

export const CHAPTERS: Chapter[] = [...CORE_CHAPTERS, ...APPENDIX_CHAPTERS]

export function lessonsOfUnit(unit: Unit): string[] {
  return [unit.primary, ...unit.merged]
}

export const CORE_LESSON_IDS: string[] = CORE_CHAPTERS.flatMap((c) => c.units.flatMap(lessonsOfUnit))
export const CORE_LESSON_COUNT = CORE_LESSON_IDS.length

export function findChapter(id: string): Chapter | undefined {
  return CHAPTERS.find((c) => c.id === id)
}

export function findChapterOfLesson(
  lessonId: string,
): { chapter: Chapter; unit: Unit; isPrimary: boolean } | undefined {
  for (const chapter of CHAPTERS)
    for (const unit of chapter.units)
      if (lessonsOfUnit(unit).includes(lessonId))
        return { chapter, unit, isPrimary: unit.primary === lessonId }
  return undefined
}

/** 全部单元的线性顺序：核心按章内顺序，再附录。用于上一节 / 下一节 */
export function flatUnitOrder(): { chapter: Chapter; unit: Unit }[] {
  return CHAPTERS.flatMap((chapter) => chapter.units.map((unit) => ({ chapter, unit })))
}

/** 一课所在单元的前后单元（merged 课按其所在单元计算） */
export function neighborUnits(lessonId: string): {
  prev?: { chapter: Chapter; unit: Unit }
  next?: { chapter: Chapter; unit: Unit }
} {
  const order = flatUnitOrder()
  const i = order.findIndex((x) => lessonsOfUnit(x.unit).includes(lessonId))
  if (i < 0) return {}
  return { prev: order[i - 1], next: order[i + 1] }
}
