# 记忆库 · 核心设计提取（Core Design Extract）

> **v9 基线提取物**（2026-11）。本文件描述的是 v9 已实现的行为与规则（R1–R28），
> 用于给 v10 重构提供「不能动的底线」。v10 目标形态与新增规则（R29–R34）见 [`docs/product.md`](../../docs/product.md)
> 与 [`docs/refactor-v10.md`](../../docs/refactor-v10.md)；两者的差异登记在 [`docs/impact.md`](../../docs/impact.md)。
>
> 性质：**逆向提取**，不是新需求。来源 = 本仓库代码与注释（唯一真相源），
> 不是 `README.md` 的叙述。凡「代码里没有、只能从 README/注释故事推断」的，
> 一律不进本文件正文，进 [`confirmation.md`](confirmation.md) 待确认。
>
> 判级：**M（单系统 / 多视图）**。本次裁剪：不出可交互原型（理由是既有产品的设计说明，
> 无人要开发新界面；v9 原型与 `perf-report.md` 覆盖界面契约）。若需升级为四件套，见文末。

---

## 一、需求概述

**一句话**：一个**人机共读**的记忆系统——人负责拍板与退役，agent 负责按索引取用，
两端共用同一份 Markdown 真相源（`~/.memory-ops/`）。

**第一性假设**（决定了后面每一条规则）：**读者主要是 agent，不是人**。
所以这个产品的优化目标不是「存了多少字」，而是「每次请求为记忆付了多少 token」，
以及「agent 能不能在没人提醒的情况下取到正确的那条」。

**它拒绝成为什么**：第二个重型知识库。防线是三条机制同时生效——
成本可见（R1–R6）、可信度分级（R7–R12）、到期退役（R13–R15）。
去掉任何一条，产品会退化成「只能不断长大、从不收缩」的语料堆。

**输入口径**：本文件只提取「代码里已经成立的行为」；代码与文档打架的地方，
不替任何一方辩护，列进确认单第 3 节。

---

## 二、范围

### 2.1 在范围内（本次提取覆盖）

| 层 | 内容 | 代码落点 |
|---|---|---|
| 数据契约 | INBOX 五列 / 5 类型 × 状态机 / frontmatter v2 / 可信度 7 态 | `packages/core/src/schema.ts` |
| 存储 | 原子写、文件锁、append-only 事件、行号删行 | `packages/core/src/store.ts`、`store/io.ts` |
| 取用 | 三层信息架构 L0/L1/L2、检索记账、置顶推送 | `actions/read.ts`、`search.ts`、`pinned.ts` |
| 作用域 | 项目父子 + 分支前缀 + `_shared` 准入 | `scope.ts`、`project.ts` |
| 输入侧 | 未命中五态 → 草稿 → 验证期 | `actions/misses.ts`、`store.ts:383` |
| 治理 | 隐私闸门、错误分类、三率口径 | `privacy.ts`、`actions/errors.ts`、`store/stats.ts` |
| 维护 | 锚点校验 / 减重 / 复盘 / 爬升计划 / 字段修补 | `maintenance.ts` |
| 表面 | 4 个宿主表面、5 分区、v9 三栏工作台 | `packages/dsh-plugin/src/client/` |

### 2.2 不在范围内（明确不做，防止默认扩权）

| 拒绝 | 依据（代码处） |
|---|---|
| 向量检索 / embedding 常驻进程 | `search.ts` 文件头：子串 + 词边界足够，向量库把常驻成本拉回老路 |
| per-record 存储（单条一文件） | `store.ts` 头：会让人可审变成「要装工具才能审」 |
| 自动提取并直接写库 | `actions/misses.ts` 头：草稿必须人确认，挡掉无法审计的臆想 |
| 引入 js-yaml / 数据库 | `store.ts` 头：Markdown 必须能裸眼审、git 管 |
| 常驻定时器 | `maintenance.ts` 头：破「零常驻成本」主张，维护改按需触发 |
| 客户端缓存层 / 整树 memo | `perf-report.md` §3.2：收益小于 stale 风险 |
| 多用户与权限体系 | 提取结论：全库在 `~/.memory-ops/`，core 与 bridge 均无用户/角色概念（`bridge.ts` 只有回环 + 方法 + 体限长；**Origin / Content-Type 校验尚未实现**，见 `docs/open-questions.md Q11`）——见 `review.md` §3 |

### 2.3 本次未验证（不写成已验证）

宿主内嵌渲染（WebView2 实际宽高与主题变量）、焦点流与读屏、CWV 数字、
连点两次的真实写入次数——均见 `perf-report.md` §五，本次提取未重跑。

---

## 三、功能需求

### 3.1 四张表

#### 表一 · 角色

| 角色 | 能做什么 | 不能做什么 | 依据 |
|---|---|---|---|
| **人**（你） | 确认/驳回/归档/再留 90 天；补齐未命中；改 Markdown；改置顶 | 不能把 `confirmed` 降回 `hypothesis`；不能跳过驳回静默期；不能手改自动化口径 | `HUMAN_STATE_TRANSITIONS`、`pinned.ts` |
| **agent**（模型侧） | `memory_recall` 检索（记账）、`memory_write` 草稿/条目（G2–G4 必须带 evidence） | 不能无 evidence 写入 G2–G4；不能替人确认；不能直接改状态机 | `schema.ts:145`、`actions/memory.ts` |
| **插件 host 半体** | 注册 4 个表面、注册 2 个工具、把置顶条目注入系统提示词段 | 只能有一个 `memory-ops:pinned-rules` 注册点（重名抛错） | `pinned.ts:38`、`index.ts` |
| **插件 client 半体** | 渲染 5 分区、走桥读能力、四态展示 | 不得自己算口径（三率/常驻前缀只在 core） | `v9/view-model.ts` 头 |
| **维护作业**（纯函数） | 出锚点报告、减重计划、周复盘、爬升计划、字段修补计划 | 不改结构、不自动拆文件、不自动改状态 | `maintenance.ts` |
| **系统时钟** | 判定到期分级、静默期、验证期 | 只能由调用方注入 `now()`，不读墙钟做隐式决策 | `stats.ts` 入参 `nowMs` |

#### 表二 · 对象

| 对象 | 形态 | 稳定标识 | 关键约束 |
|---|---|---|---|
| 记忆条目 | 单篇 Markdown + frontmatter v2 | 相对路径即 id | ≤80 行；锚点可校验 |
| INBOX 记录流 | 一张固定五列表格 | 行号 | 五列顺序即契约；禁裸 `\|`；满 80 行写不进 |
| 未命中记录 | `misses.json` 一行 | query + scope | 五态；记 count 与 sessions 两个数 |
| 事件流 | `events.jsonl` | append-only | 只追加，历史不改；cite/recall/miss 记账 |
| 置顶条目 | 条目上的 `pinned: true` | 条目 id | 每请求付费；个人域默认 |
| 索引层 | `index.md` + frontmatter title/tags | 路径 | 只放「该读哪个文件」 |
| `_shared` 目录 | `work/<project>/_shared/` | 分支名 | 只收 mechanism/convention |
| 草稿 | `personal/misses/<日期>-<slug>.md` | 路径 | 人确认才落库 |
| 锚点 | 条目 → 文件 + symbol + 12 位 sha256 | — | 只回答「文件变过没有」 |

#### 表三 · 状态

| 状态机 | 全集 | 合法路径 | 依据 |
|---|---|---|---|
| 可信度（frontmatter `status`） | `hypothesis / observed / reinforced / confirmed / rejected / stale / archived` | 见 §3.2 | `schema.ts:97`、`:131` |
| INBOX（按类型分） | `open / todo / done / dropped` | 待办·计划·问题：四态全开；决策·想法：`open → done / dropped`（无 todo） | `schema.ts:48` |
| 未命中流水线 | `observing / should-fill / drafting / verifying / verified` | 线性推进；`verifying` 期 7 天，期内命中 ≥3 次转 `verified` | `misses.ts` 头、`store.ts:383` |
| 到期分级 | `fresh / stale / retire / unknown` | 按最后引用时间：<90 fresh / ≥90 stale / ≥134 retire / 日期读不到 unknown | `schema.ts:346` |
| 锚点校验 | `fresh / stale / missing / unverifiable` | 三个独立事实：文件变没变、符号在不在、能不能读 | `maintenance.ts` |
| 失败分类 | `not-found / invalid-state / blocked / conflict / invalid-input / io / unknown` | 由错误信息模式归类；`blocked` 额外带 `masked` | `actions/errors.ts` |
| 读到三态 | `ok / empty / error` | 不许把 error 显示成 0 或「没有」 | `actions/read.ts` overview |

#### 表四 · 规则

| 编号 | 规则（可执行、可判断） | 阈值 / 常量 | 代码落点 |
|---|---|---|---|
| **R1** | 第一指标是**常驻前缀 tokens / 请求** = skill descriptions + 目录框架（171）+ 置顶注入；不是索引层体积，也不是全库 tokens | 框架 171；catalog 实测 190 | `actions/constants.ts`、`read.ts` overview |
| **R2** | 三个 token 数字必须分列且各自带 `billing`（per-request / on-demand）与超预算建议，不得互相冒充 | L0 预算 1024；L1 预算 2048 | `read.ts` budget 三段 |
| **R3** | 置顶注入段预算 256 tokens（含头尾骨架）；超预算的条目**跳过并写明跳过条数**，禁止截断半句；一条都放不下时至少保留一条（标题截断到 40 字） | `PINNED_MAX_TOKENS = 256` | `pinned.ts:121-160` |
| **R4** | 置顶默认只注入个人域；工作域置顶按分支变化，默认不注入（需要时显式开 `includeWork`） | `includeWork = false` | `pinned.ts:96` |
| **R5** | 置顶条目排除 `rejected`，保留 `stale`（待复核 ≠ 已证伪） | — | `pinned.ts:96-112` |
| **R6** | 单文件 80 行硬上限；超 1200 tokens 只提示不自动拆 | 80 / 1200 | `schema.ts:153-156` |
| **R7** | 七态各有置信基线 0.3 / 0.5 / 0.7 / 0.9 / 0 / 0.4 / 0，UI 徽标与 stepper 只读这个表 | `STATE_CONFIDENCE` | `schema.ts:77` |
| **R8** | **自动**迁移只能逐级、不跳级，且只有 `hypothesis`、`observed` 可被自动推进；`confirmed` 是人的板，任何自动逻辑不许往回改 | `STATE_TRANSITIONS`、`AUTO_PROMOTABLE_STATES` | `schema.ts:97`、`:283` |
| **R9** | **人**可对任何未归档、未驳回的条目直接确认（含 `hypothesis → confirmed`）；但不能把 `confirmed` 降级回 `hypothesis` | `HUMAN_STATE_TRANSITIONS` | `schema.ts:131` |
| **R10** | 自动进入 `reinforced` 需**跨会话**引用 ≥3 次且无反驳（同会话问三次不算） | `REINFORCE_MIN_SESSIONS = 3` | `schema.ts:277` |
| **R11** | 驳回后 30 天静默，期内进「待你处理」；撤销驳回走 `undoReject`，**落到 `reinforced`（0.7），不是回到原态** | `REJECT_SILENCE_DAYS = 30` | `schema.ts:259`、`needsDecision`、`actions/memory.ts` |
| **R12** | 写入来源四闸门 G1–G4，**仅 G1（用户直述）可无 evidence**；G2/G3/G4 缺 evidence 拒写 | `ORIGIN_NEEDS_EVIDENCE` | `schema.ts:145` |
| **R13** | 90 天未引用 → `stale` 标灰；134 天 → 进「待你处理」，两个出口：归档，或再留 90 天 | 90 / 134 | `schema.ts:254`、`expiryOf` |
| **R14** | `stale` **不排除、只降权 0.4**，仍可检索并排在同分条目之后 | `STALE_WEIGHT = 0.4` | `schema.ts:268` |
| **R15** | 「待你处理」= `hypothesis` + `observed` + 静默期内 `rejected` + `stale`，四类同队列 | — | `needsDecision` |
| **R16** | 检索无向量库：先索引层定位，再详情层正文；**每次检索都记账**（命中 `cite`、未命中 `miss`），搜到 ≠ 用到 | — | `search.ts` 头、`stats.ts:113` |
| **R17** | 作用域二维且单向：子模块可读父项目、父不可读子；条目分支是会话分支的「前缀 + `-`」时可见，**反向不成立**；`_shared` / `*` 全分支可见；分支识别不出来时默认 `show` | `BRANCH_SEPARATOR = '-'`、`UNKNOWN_BRANCH_POLICY = 'show'` | `scope.ts` |
| **R18** | `_shared` 只准入 `mechanism` / `convention`；`architecture` / `mapping` / `contract` 写入即拒；`unscoped` 留项目根并标黄催办 | `SHARED_ALLOWED_KINDS` | `schema.ts:191-212`、`errors.ts:105` |
| **R19** | 项目解析顺序 `exact → prefix`，同分**长别名优先**，git remote 判定优先于路径；失败必须给出 `reason` 与 `knownProjects`，不得渲染成「没有记忆」 | — | `project.ts` |
| **R20** | INBOX 五列顺序即契约、类型枚举固定 5 个；决策与想法无 `todo`；非法状态必须回「该类型支持哪些状态」，不得只报「非法」 | `KIND_STATES` | `schema.ts:48`、`actions/inbox.ts` |
| **R21** | 未命中五态线性推进；草稿**必须人确认才落库**；验证期 7 天，期内命中 ≥3 次转「已验证生效」 | `MISS_VERIFY_DAYS = 7`、`hits >= 3` | `schema.ts:286`、`store.ts:383` |
| **R22** | 未命中排序三档（`frequency` / `recent` / `breadth`）**实现只有一处**，UI 不得自行排序 | 默认 `frequency` | `actions/misses.ts` |
| **R23** | 唯一真相是 Markdown；写入必须「tmp + rename」原子落盘 + 跨进程文件锁 + 事件流 append-only；批量删行从大行号往小删 | — | `store.ts` 头三约束 |
| **R24** | 隐私闸门：捕获与写入前检测 9 类敏感模式，命中即**拒写** + 审计（只留首尾各 6 字）+ 返回脱敏文本供重存 | 9 类模式 | `privacy.ts` |
| **R25** | 能力与口径只有一份实现（core），host 桥与 agent 工具共用；三率口径写死一处，分母为 0 返回 `null` 而不是 `0` | hitRate/confirmRate/expireRate/missRate | `actions.ts` 头、`stats.ts:121-139` |
| **R26** | 维护按需触发，无常驻定时器；默认 `apply:false` 只出计划，`apply:true` 才落盘（锚点仅降 stale/missing）；拆节永远只建议 | `apply` 缺省 false | `maintenance.ts` 头、`actions.ts` 维护签名 |
| **R27** | 失败按 7 类 `kind` 分类，UI 依 `kind` 决定展示（`blocked` 必须带 `masked`、`conflict` 提示稍后重试），不得解析错误字符串 | 7 类 | `actions/errors.ts` |
| **R28** | 读不到 ≠ 没有：skill 目录读到三态 `ok / empty / error`；`—` 只表示算不出来，空态才显示 `0` | — | `read.ts` overview、`v9/view-model.ts` 头 |

### 3.2 可信度状态机（唯一合法路径）

```
hypothesis ──跨会话重复≥2──> observed ──跨会话重复≥3且无反驳──> reinforced ──人确认──> confirmed
     │                          │                                  │
     └── 人可直接确认 ───────────┴──────────────────────────────────┘   （R9：不必等机器爬升）
任意态 ──人驳回──> rejected（30 天静默，撤销走 undoReject）          （R11）
任意态 ──锚点失效 / 90 天未命中──> stale（降权 0.4，仍可检索）        （R13/R14）
stale ──复核通过──> confirmed
任意态 ──> archived（出口：归档）
```

**两条表必须分开**（`STATE_TRANSITIONS` 与 `HUMAN_STATE_TRANSITIONS`）：
自动表管「系统凭什么自己相信」，人表管「人能不能用」。混用过的后果是
界面在 `hypothesis` 上提供「确认」按钮却每次都返回「非法状态迁移」——
用户看到的是「点了没反应」，合理怀疑记忆库坏了（`schema.ts:107-130` 记录了这次事故）。

### 3.3 信息架构与成本口径（R1/R2）

```
L0 常驻层   每请求付费 = skill descriptions(190) + 目录框架(171) + 置顶注入(≤256)
   ↓ 命中触发词
L1 索引层   按需加载：我能查什么 + 该读哪个文件（index.md / title / tags）
   ↓ 命中具体条目
L2 详情层   命中才读：单文件 2–16 KB
```

三个数字**不可混用**：常驻前缀（每请求，361 基准）· 索引层体积（按需，实测 286）·
全库 tokens。混用会让人「优化错对象」——去删索引表省不下一分每请求成本
（`actions/read.ts` overview 注释记录了顶栏第一格曾显示 286、卡片挂 361 的事故）。

### 3.4 表面与分区

4 个宿主表面：侧栏记忆面板（`sidebar.panellist` + `main`）、会话记忆 tab（`conversation.view`）、
右侧栏快速捕获（`sidebarRightTabs`）、`/remember`（`inputTriggers`）。

5 分区按「用户要干的事」组织：`today`（我现在该做什么）· `capture`（记一条）·
`todo`（待办：拍板 / 流转 / 补库）· `memory`（全库台账）· `health`（库健康：成本 / 维护）。

v9 三栏工作台：导航 / 工作面 / 检视三个区域，`T0` 每页恰好 1 个；其余 3 个表面仍 v7。
（具体布局尺寸属视觉规格，交 UI 设计，不在本文。）

---

## 四、验收要点

| # | 验收项（可检查） | 回指 |
|---|---|---|
| A1 | 顶栏第一格显示的是 `residentTokens`（每请求），旁边另列 `indexTokens` 与全库 tokens；三者不相等时不报警、不合并 | R1、R2 |
| A2 | 把 skill description 加长 200 tokens，`residentTokens` 立即上升；只加长某篇 L1 索引文件，`residentTokens` 不变 | R1、R2 |
| A3 | 置顶条目总量超 256 tokens 时：注入段内出现「另有 N 条未注入」，被跳过的条目整条缺失（无半句残留） | R3 |
| A4 | 给工作域条目设 `pinned: true`，不配 `includeWork` 时系统提示词段里不出现它 | R4 |
| A5 | 把置顶条目改为 `rejected` 后下一请求不再注入；改为 `stale` 仍注入 | R5 |
| A6 | 造一个 82 行的文件：列表标超限，减重后行数按「内容行」口径下降 1 | R6 |
| A7 | 七态各自的徽标置信度与 `STATE_CONFIDENCE` 表逐一对齐 | R7 |
| A8 | 对 `hypothesis` 调自动迁移到 `confirmed` → 返回 `invalid-state`；调人迁移 → 成功 | R8、R9 |
| A9 | 同一会话内对同一条引用 3 次 → 不进入 `reinforced`；三个不同会话各 1 次 → 进入 | R10 |
| A10 | 驳回一条后：30 天内它在「待你处理」里；31 天后消失；撤销驳回 → `reinforced`（0.7） | R11、R15 |
| A11 | `memory_write` 用 `origin: G2` 且无 evidence → 拒写且返回 `blocked/unknown` 之外的明确 kind | R12 |
| A12 | 把条目的 `lastCitedAt` 设为 91 天前 → 标灰；设为 134 天前 → 进「待你处理」并给两个出口 | R13 |
| A13 | `stale` 条目仍能被检索命中，且在同分排序里排在后位 | R14 |
| A14 | 检索命中后 `events.jsonl` 出现 `cite`；未命中出现 `miss`；一次 `recall` 只记一次 | R16 |
| A15 | 主仓条目在子模块会话里可见；子模块条目在主仓会话里不可见；`V2.1.25-dev` 的条目在 `V2.1.25-dev-6594-6649` 会话里可见，反向不可见 | R17 |
| A16 | 把 `architecture` 类条目写进 `_shared` → 拒写，`kind = invalid-input`，hint 指明「必须落到具体分支」 | R18 |
| A17 | 用错误 cwd（项目名猜错）打开面板：显示「已试过的别名 + 你可能想要哪个」，而非「还没有相关记忆」 | R19 |
| A18 | 对一条「决策」类型 INBOX 行点「开始」→ 被拒并提示「决策支持 open / done / dropped」 | R20 |
| A19 | 未命中草稿未确认时不在正式条目里；确认后进入验证期，7 天内命中 3 次转 `verified`，剩余天数随日期递减 | R21 |
| A20 | 三条未命中分别按 `frequency` / `recent` / `breadth` 排序，顺序各不相同且与 counts/sessions 一致 | R22 |
| A21 | 并发两个写入同一文件：后到者收到 `conflict`（写锁超时），文件不出现半行 | R23、R27 |
| A22 | 捕获一段含 `sk-` 密钥与内网 IP 的文本：拒写、审计只留首尾各 6 字、界面给出「填入脱敏版本」入口 | R24 |
| A23 | 库里 0 条引用时命中率显示 `—`；有 recall 无 cite 时显示 `0%`（两者不同） | R25、R28 |
| A24 | 跑一次锚点校验（`apply:false`）：四种结论按事实出现且无条目被改；再跑 `apply:true`：只有 stale/missing 降级，`unverifiable` 不动 | R26 |
| A25 | 插件未注册 skill 服务时 `resident.state = error`（不是 `empty`），顶栏显示 `—` 而不是 `171` | R28、R2 |

---

## 五、需要指出的设计取舍（提取结论，不是建议）

这个产品的「核心设计」不在功能清单里，而在**这些被刻意拒绝的选项**上：

1. **不常驻**：向量库、定时器、缓存层全部拒绝。代价是每次都要真读盘、维护要人点一下；
   换来的是「没有后台进程在悄悄花钱」。这条是 R1 能成立的物理前提。
2. **两套状态表**：自动与人分开，看起来冗余，实则是「系统凭什么信」与「人能不能用」
   两个问题的唯一正确解（§3.2）。
3. **降权而非排除**：`stale` 可检索（R14）。排除会让用户搜不到自己确认过的东西，
   比搜到一条过期条目更糟。
4. **跳过而非截断**：置顶超预算跳过整条（R3）。半句话的原则比没有原则更危险。
5. **记账优先于排序**：未命中记 `count` 与 `sessions` 两个数（R22），
   因为「3 个会话都在问」与「一个会话问了 3 次」是不同事实。
6. **单一实现**：口径只在 core（R25）。组件不共享（React/Vue 不通），逻辑必须共享。

---

## 六、下一步（可选升级）

- 若要把本提取变成可交付研发的规格：升级为四件套（PRD 定稿 + 逐功能泳道图 +
  带规则角标的可交互原型 + 逐条评审），并跑 spec-kit 收敛。
- 若 `docs/product.md` 恢复：以它为准校对本文 §3.1 的阈值，差异回填确认单第 3 节。