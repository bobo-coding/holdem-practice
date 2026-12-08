# CLAUDE.md

移动端网页版德州扑克教学 + 练习（Preact + Vite + TypeScript），纯静态、无后端、进度存 localStorage。
面向**练习型玩家**：核心 7 章（C1–C7，28 节，覆盖 55 课）是主线，附录 A–E（61 课）按需选读。
大纲与章节映射见 `docs/curriculum.md`，架构与目录见 `docs/architecture.md`。

## 命令

这台机器可能没有全局 pnpm，用 `npx --yes pnpm@10 <cmd>` 代替 `pnpm <cmd>`。

```bash
pnpm dev          # 本地开发 http://localhost:5173
pnpm build        # tsc --noEmit + scripts/check.ts + vite build
pnpm check        # 内容与数据完整性校验
pnpm precompute   # 重新生成 src/data/ 下的预计算数据（Push/Fold 约 2 分钟）
```

## 结构要点

- 课正文：`src/content/l0.ts … l10.ts`（按原级别分文件），汇总在 `src/content/lessons.ts`。
- 课元数据：`src/data/curriculum.ts`（原 11 级 116 课，课 id 与标题）。
- 章节层：`src/data/chapters.ts`（核心章 → 单元 → primary + merged 课；附录每课一个单元）。
- 练习目录与课→练习映射：`src/data/drills.ts`（纯 `.ts`，check 脚本也会 import，不要放 JSX）。

## 规则

1. **核心 7 章优先。** 新增内容先问「是否属于核心路径」；不是就进附录。
2. **附录不进主线**：不进首页主进度条、不进核心章的上一节/下一节链条（附录排在全部核心单元之后）。
3. **永远不要重新编号课 id**（如 `L1-03`），也不要改小测题 id（如 `L1-03-q1`）。正文交叉引用、进度 key、错题本都依赖它们。新课只能追加新 id。
4. **每课必须在 `src/data/chapters.ts` 恰好出现一次**（某单元的 primary 或 merged），`pnpm check` 会校验。
5. **小测答案位置必须均衡**：每个位置作为正确答案的占比 ≤ 45%（Spot 题库 ≤ 60%）。新写的题要自己打乱选项；依赖顺序的选项（「两者都…」「以上都…」）放末位。可参考 `scripts/shuffle-quiz.ts`。
6. 小测答对 2/3 以上才把课标记为完成；已完成的课不会因重做没过而降级。
7. **提交前必须 `pnpm build` 与 `pnpm check` 都通过。**
8. **课程正文中的数字必须来自 `src/data/` 的预计算数据，并由 `scripts/check.ts` 核对**；不写无来源的精确数字。

## 内容正确性

范围表（`src/data/ranges.ts`）以及其它带数字的预计算表，必须标注：
- `conditions` —— 适用条件（人数 / 筹码深度 / ante / 抽水环境）
- `nature` —— `consensus`（共识标准）或 `simplified`（简化近似）
- `caveat` —— 简化的代价，`simplified` 时必填

不标注来源与假设的精确数字不进表。给不出精确值就写经验区间并说明。
