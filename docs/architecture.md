# 技术架构

## 约束
- 移动端网页优先（竖屏、单手操作）
- 纯静态：无后端、无数据库、无账号
- 进度存客户端
- Serverless 部署（Cloudflare Pages / GitHub Pages / Vercel 静态）

## 栈
| 层 | 选型 | 理由 |
|---|---|---|
| 构建 | Vite | 静态产物，零配置 |
| 语言 | TypeScript | 题库/范围表需要类型约束 |
| UI | Preact + hooks | 3KB，移动端首屏快 |
| 路由 | hash 路由（自写 ~30 行） | 静态托管无需 rewrite 规则，子路径部署也不会 404 |
| 样式 | 原生 CSS + CSS 变量 | 无运行时开销 |
| 存储 | localStorage | 见下 |
| 内容 | TS 模块（题库/课程/范围表） | 编译期校验，随包发布，天然离线 |

依赖只有 `preact` + 构建期 `vite / typescript / @preact/preset-vite`。

## 存储：为什么不是 cookie
cookie 单域名上限约 4KB，且每次请求都会带上。本项目需要存：
- 116 课的完成状态与小测分数
- 错题本（间隔重复，条目会累积到几百条）
- 每日训练打卡、技能雷达五维统计

这些量级会突破 4KB。方案：

- **localStorage**，key: `holdem.progress.v1`（单 JSON blob，带 schema 版本号，便于迁移）
- **导出/导入进度码**：把 JSON 压缩成 base64 字符串，用户可复制到另一台设备粘贴导入 —— 保持零后端的前提下解决跨设备
- 写入做 debounce，避免 drill 每题一次同步写

## 目录结构
```
holdem-practice/
├── CLAUDE.md                 # 协作规则（课 id 不改、章节优先、提交前校验）
├── docs/                     # curriculum.md 大纲与章节映射、architecture.md
├── index.html
├── vite.config.ts
├── scripts/
│   ├── check.ts              # 内容与数据完整性校验（pnpm check，build 时也跑）
│   ├── poker.ts              # 预计算共用的牌力评估
│   ├── precompute-*.ts       # flops / postflop / pushfold / strength / river 预计算
│   └── shuffle-quiz.ts       # 一次性：打乱小测选项，均衡答案位置
├── src/
│   ├── main.tsx
│   ├── app.tsx               # hash 路由挂载
│   ├── styles.css
│   ├── lib/
│   │   ├── router.ts         # hash 路由
│   │   ├── storage.ts        # 进度读写 + 导入导出
│   │   ├── range.ts          # 范围记法解析 → 169 格
│   │   ├── board.ts          # 牌面分类
│   │   └── icm.ts            # ICM（Malmuth-Harville）
│   ├── content/
│   │   ├── types.ts          # Block / Question / LessonContent
│   │   ├── lessons.ts        # 正文总表 LESSONS
│   │   └── l0.ts … l10.ts    # 按原级别分文件的课程正文 + 小测
│   ├── data/
│   │   ├── curriculum.ts     # 原 11 级 116 课元数据（课 id、标题、出师标准）
│   │   ├── chapters.ts       # 章节层：核心 7 章 28 单元 + 附录 A–E
│   │   ├── drills.ts         # 练习目录 CATALOG + 课 → 练习映射 LESSON_DRILL
│   │   ├── ranges.ts         # 范围表（带来源与假设标注）
│   │   ├── spots.ts          # Spot Trainer 题库
│   │   ├── readspots.ts      # 范围推断题
│   │   ├── generators.ts     # 计算题运行时生成
│   │   └── flops / postflop / pushfold / strength / river.ts   # 预计算数据
│   ├── features/             # RangeGrid、RangeTrainer、SpotTrainer、TextureDrill、CalcDrill、
│   │                         # RangeReadDrill、PushFoldDrill、NashLookup、RiverTables、SessionLog、Cards、RangePainter
│   └── pages/
│       ├── Home.tsx          # 核心 7 章 + 折叠的附录
│       ├── Level.tsx         # 章节页（/level/:章id；旧 L0–L10 显示去向提示）
│       ├── Lesson.tsx        # 课程正文 + 小测 + 上一节/下一节
│       ├── Drills.tsx        # 练习目录与各练习入口
│       └── Me.tsx            # 进度、错题本、导入导出
└── package.json
```

## 章节层
章节（`src/data/chapters.ts`）是课之上的一层导航，不改动课本身：

- **核心 7 章（C1–C7）**：28 个学习单元，吸收 55 课。每个单元一个主线课（primary）+ 若干并入课（merged，「延伸阅读」）；主线课完成即算单元完成。首页主进度 = 已完成核心课 / 55。
- **附录 A–E**：61 课，每课一个单元，首页默认折叠，不计入主进度。
- **课 id 永不改**：正文约 545 处「L1-03」式交叉引用、`localStorage` 里的进度 key、错题 id（`L1-03-q1`）都依赖它。重组只动 `chapters.ts`，不迁移进度。
- 上一节 / 下一节按 `flatUnitOrder()`（核心按章内顺序，再附录）；并入课的前后节就是它所在单元的前后单元。
- `pnpm check` 校验每课恰好出现在一个单元里、核心 7 章 28 单元、附录 5 章、主线课都有正文。

## 内容数据模型
见 `src/content/types.ts`：
```ts
LessonContent { goal, blocks: Block[], quiz: Question[] }   // 以课 id 为 key 存在 LESSONS 里
Block    = h | p | list | key | warn | table | range | replay | flops | turns | blockers | pushfold | river
Question { id, tag, prompt, options[], answer, explain }
```
题目带 `tag`，错题本按 tag 聚合。小测答对 2/3 以上才把该课标记为完成；答案位置须均衡（`pnpm check` 校验每个位置 ≤ 45%）。

## 部署
`pnpm build` → `dist/` 纯静态。推荐 Cloudflare Pages（免费、全球边缘、自动 HTTPS）。
后续要离线可用再加 `vite-plugin-pwa`（一次性改动，不影响架构）。
