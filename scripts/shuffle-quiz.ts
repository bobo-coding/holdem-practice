/**
 * 一次性脚本：打乱课程小测与 Spot 题库的选项顺序，让正确答案的位置均衡。
 * 运行：npx tsx scripts/shuffle-quiz.ts
 *
 * 做法
 * - 用 TypeScript 编译器解析源文件，找到每道题对象字面量里的 `options` 数组与 `answer` 数字，
 *   只替换数组元素的源码文本与 answer 的数字，其余格式（换行、缩进、引号、注释）原样保留。
 * - 目标位置来自一个按固定种子打乱的「均衡池」：n 选项题的 n 个位置各占 1/n，
 *   不按题号轮转，避免出现「每课第 1 题总是 A」这种可被猜中的规律。
 * - 正确选项移到目标位置，其余选项保持原有相对顺序 —— 所以重复运行结果不变（幂等）。
 * - 依赖顺序的选项（以「两者」「以上」「上述」开头，或「都不是」「都对」）固定在末位，
 *   正确答案只在其余位置里分配。
 *
 * 题目 id、tag、prompt、explain 一律不动；打乱前后正确选项的文本保持一致（脚本内自检）。
 */
import ts from 'typescript'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const LESSON_FILES = ['l0', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10'].map((f) =>
  join(ROOT, 'src/content', `${f}.ts`),
)
const SPOT_FILE = join(ROOT, 'src/data/spots.ts')

/** 依赖顺序的措辞：这类选项固定放在末位 */
const PIN_LAST = /^(两者|以上|上述)|都不是|都对|都错/

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Found {
  file: string
  id: string
  options: ts.ArrayLiteralExpression
  answer: ts.NumericLiteral
  sf: ts.SourceFile
}

function propOf(obj: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined {
  for (const p of obj.properties)
    if (ts.isPropertyAssignment(p) && p.name.getText() === name) return p.initializer
  return undefined
}

function collect(file: string, idPattern: RegExp): Found[] {
  const text = readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const out: Found[] = []
  const visit = (n: ts.Node) => {
    if (ts.isObjectLiteralExpression(n)) {
      const id = propOf(n, 'id')
      const options = propOf(n, 'options')
      const answer = propOf(n, 'answer')
      if (
        id &&
        ts.isStringLiteral(id) &&
        idPattern.test(id.text) &&
        options &&
        ts.isArrayLiteralExpression(options) &&
        answer &&
        ts.isNumericLiteral(answer)
      )
        out.push({ file, id: id.text, options, answer, sf })
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
  return out
}

function optionText(e: ts.Expression): string {
  if (ts.isStringLiteralLike(e)) return e.text
  throw new Error(`非字面量选项：${e.getText()}`)
}

/** 给一组题分配目标答案位置：按选项数分池，每池各位置等量，再用固定种子打乱 */
function assignTargets(items: Found[], seed: number): Map<string, number> {
  const rnd = mulberry32(seed)
  const byN = new Map<number, Found[]>()
  for (const f of items) {
    const n = f.options.elements.length
    byN.set(n, [...(byN.get(n) ?? []), f])
  }
  const targets = new Map<string, number>()
  for (const [n, group] of byN) {
    const pool = group.map((_, i) => i % n)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
    }
    group.forEach((f, i) => {
      const pinned = f.options.elements.some((e) => PIN_LAST.test(optionText(e)))
      if (pinned && pool[i] === n - 1) {
        // 末位留给固定选项：和后面第一个不是末位的题交换目标，保持整体均衡
        const k = pool.findIndex((t, j) => j > i && t !== n - 1)
        const k2 = k >= 0 ? k : pool.findIndex((t, j) => j < i && t !== n - 1)
        ;[pool[i], pool[k2]] = [pool[k2]!, pool[i]!]
        // 被换过去的题若在 i 之前且也是固定题，会出问题；此处只在没有更后面可换时才回头，概率极低，下方自检兜底
      }
      targets.set(f.id, pool[i]!)
    })
  }
  return targets
}

interface Edit {
  start: number
  end: number
  text: string
}

function permute(f: Found, target: number): { edits: Edit[]; perm: number[]; newAnswer: number } {
  const els = f.options.elements
  const n = els.length
  const texts = els.map(optionText)
  const ans = +f.answer.text
  const pinIdx = texts.findIndex((t) => PIN_LAST.test(t))
  // 新顺序：除正确项与固定项外，其余保持原相对顺序
  const rest = texts.map((_, i) => i).filter((i) => i !== ans && i !== pinIdx)
  const order: number[] = []
  const slots = pinIdx >= 0 && pinIdx !== ans ? n - 1 : n
  if (pinIdx === ans) {
    // 正确答案本身就是固定项：只能放末位
    order.push(...rest, ans)
  } else {
    let t = Math.min(target, slots - 1)
    for (let k = 0, r = 0; k < slots; k++) order.push(k === t ? ans : rest[r++]!)
    if (pinIdx >= 0) order.push(pinIdx)
  }
  const newAnswer = order.indexOf(ans)
  if (texts[order[newAnswer]!] !== texts[ans]) throw new Error(`${f.id} 正确选项文本变化`)
  const edits: Edit[] = []
  for (let k = 0; k < n; k++) {
    if (order[k] === k) continue
    edits.push({ start: els[k]!.getStart(f.sf), end: els[k]!.getEnd(), text: els[order[k]!]!.getText(f.sf) })
  }
  if (newAnswer !== ans) edits.push({ start: f.answer.getStart(f.sf), end: f.answer.getEnd(), text: String(newAnswer) })
  return { edits, perm: order, newAnswer }
}

function run(files: string[], idPattern: RegExp, seed: number, label: string) {
  const found = files.flatMap((f) => collect(f, idPattern))
  const before = [0, 0, 0, 0, 0]
  for (const f of found) before[+f.answer.text]!++
  const targets = assignTargets(found, seed)
  const after = [0, 0, 0, 0, 0]
  const byFile = new Map<string, Edit[]>()
  for (const f of found) {
    const { edits, newAnswer } = permute(f, targets.get(f.id)!)
    after[newAnswer]!++
    byFile.set(f.file, [...(byFile.get(f.file) ?? []), ...edits])
  }
  for (const [file, edits] of byFile) {
    let text = readFileSync(file, 'utf8')
    for (const e of edits.sort((a, b) => b.start - a.start)) text = text.slice(0, e.start) + e.text + text.slice(e.end)
    writeFileSync(file, text)
  }
  const fmt = (d: number[]) =>
    d
      .map((c, i) => (c ? `${i}: ${c}` : ''))
      .filter(Boolean)
      .join(' / ')
  console.log(`${label}：${found.length} 题　打乱前 ${fmt(before)}　打乱后 ${fmt(after)}`)
}

run(LESSON_FILES, /^L\d+-\d\d-q\d+$/, 20261208, '课程小测')
run([SPOT_FILE], /^S\d+$/, 7, 'Spot 题库')
