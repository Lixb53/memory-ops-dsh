# 数据契约

> 契约 = **不可随意改**的那部分：列顺序、类型枚举、状态路径、字段语义、目录布局。
> 改任何一条都要同时改 `schema.ts`、单测、本文与 [`impact.md`](impact.md)。

## 1. 目录布局

```
~/.memory-ops/                     ← 真相源；默认根，可用 MEMORY_OPS_ROOT 覆盖
├── personal/                      ← 个人域（domain = personal）
│   ├── INBOX.md                   ← 记录流：五列表格（唯一会「满」的文件）
│   ├── identity / principles / preferences / patterns / goals
│   ├── index.md                   ← L1 索引：我能查什么 + 该读哪个文件
│   └── misses/<日期>-<slug>.md    ← 未命中草稿（人确认后才算条目）
├── work/<project>/                ← 工作域（domain = work/<project>）
│   ├── index.md                   ← frontmatter: parent / aliases / branches
│   ├── _shared/                   ← 全分支可见（只收 mechanism / convention）
│   ├── <branch>/                  ← 分支目录，如 V2.1.25-dev（单线项目用 main）
│   │   └── issues/ ...            ← 条目（≤80 行/篇）
│   └── <未落分支的条目>            ← unscoped：待归类，界面标黄
├── archive/                       ← 归档（非删除）
└── .state/                        ← 运行时，git 忽略
    ├── events.jsonl               ← append-only 事件流
    └── misses.json                ← 未命中记录（五态）
```

**默认根与平台**：`os.homedir()/.memory-ops`（不是 `process.env.HOME`——Windows 上后者常为 `undefined`，
换掉会改变真实库位置）。目录遍历跳过 `.DS_Store` / `.gitignore` / `README.md`。

**为什么必须建分支目录**（即使单线项目）：两套目录规则意味着每个读取方先要问「这个项目是哪一类」，
分类判错的表现是**静默读错**（把别人的记忆当自己的），不是读不到。单线项目多一层 `main/` 的代价，
换来「判错只剩项目名认错」这一种可能。

## 2. frontmatter 字段

解析器只认三种形态（**不引入 js-yaml**）：`key: value`、`key: [a, b]`、`key:` + `- item` 块列表。
以下字段是代码**实际读取**的（`store.ts:132-167`）：

| 字段 | 类型 | 缺省 / 容错 | 语义 |
|---|---|---|---|
| `id` | string | 无 → 由路径派生 | 稳定标识；路径改名时靠它保住引用 |
| `title` | string | 文件名（去 `.md`） | 展示名 |
| `kind` | string | `—` | 知识类型：mechanism / convention / architecture / mapping / contract / unscoped |
| `scope` | string | `—` | 作用域备注（人读） |
| `layer` | `l0`/`l1`/`l2` | `—` | L0 常驻 / L1 索引 / L2 详情 |
| `status` | 7 态之一 | **`active`**（老数据无 frontmatter 时的值，见下） | 可信度状态 |
| `confidence` | number | `null` | 置信基线；缺失时由 UI 用 `STATE_CONFIDENCE` 兜底 |
| `pinned` | bool | `false` | 是否进系统提示词（仅个人域生效） |
| `created` / `updated` | ISO 日期 | `—` | 创建 / 更新 |
| `last_cited` | ISO 日期 | 无 → 用 `updated`/`created` 兜底算到期 | 最后被引用时间（**到期退役的唯一依据**） |
| `refuted_at` | ISO 日期 | 无 | 被驳回时间（30 天静默期的起点） |
| `refuted_reason` | string | `—` | 驳回理由（驳回必填） |
| `superseded_by` | string | `—` | 被哪条取代 |
| `tags` | string[] | `[]` | 检索用 |
| `evidence` | 对象数组 | `[]` | G2/G3/G4 必填的证据；G1 可空 |
| `anchor` | 对象或对象数组 | 归一为单个对象 | 锚点：`path` / `symbol` / `hash` |
| `origin` | `G1`–`G4` | `—` | 写入来源闸门 |
| `branch` | string | 无 | 分支自述（**路径优先**，见 §3） |
| `as_of` | ISO 日期 | 无（新条目必填，缺则拒写） | **事实何时成立**（valid time）；允许未来（计划/生效日） |
| `observed_at` | ISO 日期 | 无（新条目必填；捕获通道自动填 `now`） | **何时得知**（observation time）；不得晚于写入时刻 |
| `temporal` | `explicit` / `inferred` | 老条目兜底为 `inferred` | 标记时间轴是显式给出还是由 `created` 推断；`inferred` 由 `repairMeta` 逐步补齐为显式（QT14） |

**`status` 缺省是 `active` 而不是 `confirmed`**：真实库里大量手写笔记没有 frontmatter，
它们是 G1（用户直述），把它们判成「待确认」等于让用户去确认自己写过的东西。
`active` 不在 7 态枚举内，`canHumanTransition` 对它走「按自动表兜底放行」，
由修补作业（`repairMeta`）纠正为合法值。**别在界面上把 `active` 当作「未知状态」展示**，
它表示「还没被字段修补过」。

**`anchor` 的两种形态都要认**：序列化写块列表（解析回来必然是数组），手写可能是裸对象；
只认对象会把「写进去的锚点读不出来」，锚点校验与展示全失效（§17.4）。

## 3. 作用域派生（路径优先）

| 派生 | 规则 |
|---|---|
| 域键 `domain` | `personal` → `personal`；`work/<p>/**` → `work/<p>`；否则首段 |
| 展示名 | `个人域` / `工作域 · <p>` |
| 项目 | `work/<project>/...` 的第二段；`personal` 下为 `null` |
| 分支 | **路径优先**：`work/<p>/<branch>/` 推出；推不出才读 `branch` 字段 |
| 分支复合值 | 含 `/`、`,`、`、` → 视为无法归属单一分支 → 按项目级共享（`null`），**不猜** |
| `unscoped` | 条目不在任何分支目录下（老扁平布局/漏建目录）；与 `branch === null` **不等价**（后者可能是有意共享 `_shared`） |
| 可见性 | 见 [`state-machines.md §7`](state-machines.md#7-可见性判定作用域) 与 R17 |

## 4. INBOX 表格（R20）

```markdown
| 日期 | 类型 | 内容 | 状态 | 去向 |
|---|---|---|---|---|
| 2026-11-21 | 待办 | 修桥的 Origin 校验 | open | — |
```

- **列顺序即契约**：`INBOX_COLUMNS = ['日期','类型','内容','状态','去向']`，增删列要改序列化、解析、单测、本文。
- **类型枚举固定 5 个**：`想法 计划 问题 待办 决策`（多了就不填）。
- **状态按类型不同**：见 [`state-machines.md §2`](state-machines.md#2-inbox-状态机按类型分)。
- 正文禁裸 `|`，序列化转义 `\|`；空值统一 `—`。
- **满 80 行写不进**：先流转或清空。这是唯一会「满」的东西。
- **行号定位**：`lineIndex` 由解析得到；批量删行**从大行号往小删**，否则行号漂移。

## 5. 事件流（`.state/events.jsonl`）

```json
{"at":"2026-11-21T08:00:00.000Z","session":"s-1","kind":"cite","ids":["personal.principles.zh-en"],"query":"中文"}
```

| 字段 | 说明 |
|---|---|
| `at` | ISO 时间（自动补） |
| `session` | 会话标识（用于跨会话计数与冻结） |
| `kind` | `recall` / `cite` / `miss` / `write` / `status` / `archive` / `adopt` …（自由字符串，但三率只认前面几个） |
| `ids` | 涉及的条目 id |
| `query` | 检索词或状态迁移 `A → B` |

**v10 扩展：`recall` 事件（R36）** —— 只加字段，不改既有字段：

| 新增字段 | 说明 |
|---|---|
| `t` | 本次检索的**时点**（默认 `now`；历史回放时不同） |
| `terms[]` | 归一化词项 |
| `hits[]` | 每条 `{ id, path, reason, score, tokens }`（`tokens` = 注入量） |
| `filtered[]` | 被时间轴排除的 `{ id, axis: 'asOf' \| 'observedAt' }` |
| `injected` | 本次注入合计 tokens |
| `scope` | 作用域视图（project / branch / cwd） |

**v10 新增 `adopt` 事件**：`{ ids, adopt: 'cited'|'human'|'unobserved', by: 'system'|'human', used?, window: '24h' }`，
用于回填采纳三态（R37）。窗口固定 24h（QT12）；窗口长度写进事件，日后可重算。
**不新增文件、不新增表**——召回记录是事件流的派生视图（`recallLog` 读它）。

**append-only**：历史不改。三率按 30 天窗口从事件流回算，不存冗余计数。

## 6. 未命中记录（`.state/misses.json`）

```json
{"at":"…","lastAt":"…","session":"s-1","query":"部署流程","hits":0,"count":3,
 "state":"observing","scope":"work/sz-web","drafts":[],"sessions":["s-1","s-2"],
 "draftPath":null,"verifyAt":null}
```

| 字段 | 语义 |
|---|---|
| `count` | 被问过几次（可来自同一会话） |
| `sessions` | 出现过的会话集合；**「3 个会话都在问」≠「一个会问 3 次」**，两个数分开显示 |
| `hits` | 草稿落库后，同 query 再检索命中的次数（验证期用）；`≥3` → `verified` |
| `state` | 五态之一（缺省 `observing`） |
| `verifyAt` | 进验证期的时间；剩余天数 = `MISS_VERIFY_DAYS(7) − 已过天数` |
| `drafts` / `draftPath` | 草稿 id 与落库路径（界面显示**路径**而不是行号：草稿是独立 md，不是 INBOX 行） |
| `dismissedUntil` | （v10 新增，可选）用户判断「不需要」后的静默截止时间；30 天内不再提示（R34/Q15） |

**v10 的兼容承诺**：新增字段全部**可选**。旧记录没有 `dismissedUntil` 时按「未 dismiss」处理；
`verifying` 超期（>7 天未达 3 次命中）由 `missExpire` 退回 `should-fill` 并保留 `count`/`sessions`（R34），
不删记录、不重置计数。

## 7. 其它不可变项

| 项 | 值 | 理由 |
|---|---|---|
| `FILE_LINE_LIMIT` | 80 | 单文件硬上限（R6） |
| `FILE_TOKEN_SOFT_LIMIT` | 1200 | 只提示，不自动拆 |
| `RESIDENT_TOKEN_BUDGET` | 1024 | 常驻前缀总预算（R2） |
| `PINNED_MAX_TOKENS` | 256 | 仅置顶段（R3） |
| `STALE_AFTER_DAYS` / `RETIRE_AFTER_DAYS` | 90 / 134 | R13 |
| `REJECT_SILENCE_DAYS` | 30 | R11 |
| `STALE_WEIGHT` | 0.4 | R14 |
| `REINFORCE_MIN_SESSIONS` | 3 | R10 |
| `MISS_VERIFY_DAYS` | 7 | R21 |
| `TRUNCATE_CHARS` | 46 | 通用长文本截断口径（两端一致）；**置顶段用 40**（`pinned.ts` 的兜底截断），两者不是同一常量 |
| `EMPTY_VALUE` | `—` | 空值统一显示，与 `0` 区分（R28） |
| 路径校验 | 拒绝空 / 绝对路径 / `..` 穿越 | 写入口的第一道闸 |

**行数口径**：`overLineLimit` 用物理行数（`split('\n')` 的项数，含末尾空项）；
展示与「减重前后对比」用内容行数（去掉末尾空项）。两种口径混用会显示「压缩后变长了一行」（`compactBody` 注释）。