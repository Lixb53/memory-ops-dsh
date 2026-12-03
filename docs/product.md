# 记忆库 · 完整设计说明（v10）

> **版本**：本文描述 **v10 目标形态**。v9 是当前线上基线（三栏工作台，2026-11-21）。
> v9 与 v10 的差异见 §二（重构的诊断与取舍属过程文档，已随落地清理）。
> v9 的机制细节（数据契约、状态机、三率、置顶）在 v10 中**全部保留**，只在工作面与可操作性上升级。
>
> 本文是**设计真相源**。代码与之冲突时：先查 [`open-questions.md`](open-questions.md) 是否已登记；
> 未登记即为缺陷，改文档或改代码，不许两处并存。
>
> 章节号由外部引用反推（根 `README.md`、`packages/dsh-plugin/src/bridge.ts`、
> `packages/dsh-plugin/perf-report.md`），**删除章节前先 `grep` 引用者**。
>
> 规则编号 R1–R35 只在 [§九](#九规则矩阵r1r35) 定义一次，其余章节只引用。R34 / R35 已按确认单 SR1 / SR7 批准（2026-11）。

---

## 一、定位

**一句话**：你和 AI 共用的记忆库——你负责拍板与退役，agent 负责按索引取用，
两端共用同一份 Markdown 真相源（默认 `~/.memory-ops/`，可用 `MEMORY_OPS_ROOT` 覆盖）。

### 1.1 双受众：内容给 agent 用，界面给人用

| 受众 | 在产品里的角色 | 系统必须为它优化什么 |
|---|---|---|
| **agent** | 记忆的**读者与取用者**（主要消费者）：按索引拉取、命中才注入、按结果记账 | L0/L1/L2 索引、置顶推送、`cite`/`miss` 记账、证据可机读 |
| **人** | 记忆的**生产者与操作者**：录存、拍板、退役、维护 | 按「一件事怎么处置」组织的工作面、人话文案、一手可判断的读数 |

**第一性假设（v10 修订）**：
**消费者是 agent，但界面必须为人设计；且主要信息由人来录存。**
早期把这句话简写成「读者主要是 agent，不是人」，结果界面是按索引结构组织的——
人要在五个分区与四张表之间自己拼出「我现在该干什么」（v10 重构的诊断 D1–D6）。
v10 的修订是给这句话加上后半句，而不是否掉前半句。

由此推出四条设计后果：

1. **内容结构按 agent 取用优化**：分层、索引、置顶、记账 → R1 / R16（不变）。
2. **界面按人的操作优化**：工作面、判定句、主操作唯一、人话文案 → v10（新增）。
3. **主生产通道是人**：G1（用户直述）只能由人产生；agent 写入一律 G2–G4 且必须带 evidence → **R35（新增）**。
4. **信息先可读，再谈省**：界面上的每个读数都要能直接支持一个动作（关掉 / 确认 / 归档 / 补库），
   不展示「只有作者看得懂」的内部字段（枚举原文、路径、层级缩写）。
5. **取用可审计、时间可解释**：每次召回留痕（命中什么、注入多少、是否被采纳），
   每条记忆带**双时间轴**（`asOf` 事实何时成立 / `observedAt` 何时得知）→ **R36–R39（v10 新增）**。
   这一条解决的是「一条记忆没被用到」的第三种可能：不是不相关，而是**在你问的那个时间点上它本就不该可见**。

### 1.2 界面三原则（以人为主）

| 原则 | 具体判据 | 反面 |
|---|---|---|
| **人话优先** | 展示态用中文短句与业务词；`observed` / `l2` / `work/<project>` 这类内部值需翻译或折叠到次级信息 | 直接把 frontmatter 字段铺在列表里 |
| **一手可判断** | 每个读数旁边有一个可执行动作；没有动作的读数不占主位 | 一屏 4 个 KPI，看完不知道点哪 |
| **扫读优先** | 一屏内能完成「先做什么」的判断；判断失败时要给原因（R28/R31），不是空 | 需要展开三处才能拼出一个结论 |

> 「视觉以人为主」不等于「加装饰」。它约束的是**信息组织与文案**——排版、间距、配色仍归 UI 设计（[`ui.md §0`](ui.md#0-与-ui-设计的分工)）。

**它不是**：笔记软件、向量知识库、单条一文件的 KV 库、自动总结机。每一条「不是」都有对应的
被拒绝方案与理由（§十八）。

---

## 二、当前真实状态

本节回答「现在到底有什么」。**只写代码里成立的事**，不写计划。

### 2.1 已落地

| 能力 | 状态 | 证据 |
|---|---|---|
| 数据契约 schema v2（INBOX 五列 / 5 类型 × 状态 / 可信度 7 态） | ✅ | `packages/core/src/schema.ts` |
| 存储：原子写 + 文件锁 + append-only 事件流 | ✅ | `packages/core/src/store/io.ts`、`store.ts` |
| 检索：子串 + 词边界，无向量库；命中记 `cite`、未命中记 `miss` | ✅ | `packages/core/src/search.ts`、`actions/read.ts` |
| 作用域：项目父子 + 分支前缀 + `_shared` 准入 | ✅ | `packages/core/src/scope.ts`、`project.ts` |
| 未命中五态流水线 + 草稿人确认 | ✅ | `packages/core/src/actions/misses.ts`、`store.ts:383` |
| 隐私闸门（9 类模式，拒写 + 审计 + 脱敏） | ✅ | `packages/core/src/privacy.ts` |
| 维护作业五项（锚点 / 减重 / 复盘 / 爬升 / 修补），纯函数、按需触发 | ✅ | `packages/core/src/maintenance.ts` |
| HTTP 桥 **48 条** exact 路由 + 2 个 agent 工具 | ✅ | `packages/dsh-plugin/src/bridge.ts`、`tools.ts` |
| 置顶注入（个人域、≤256 tokens、按会话冻结） | ✅ | `core/src/pinned.ts`、`dsh-plugin/src/pinned-cache.ts` |
| 主面板 v9 三栏工作台 + 5 分区 | ✅ | `dsh-plugin/src/client/v9/`、`panel.ts` |
| 单测：core 266 + 插件 **135**（本次 grep 计数；README 称 143，差异见 Q16） | ✅ 可执行 | 根 `package.json` 脚本、`packages/*/test/` |

### 2.2 未迁移 / 未完成（诚实清单）

| 项 | 现状 | 影响 |
|---|---|---|
| 会话记忆 tab / 右侧快速捕获 / `/remember` | 仍是 v7 结构，未套 v9 三栏 | 三个表面与主面板的视觉/交互不一致 |
| 维护作业面板 | 仍是 v7 组件（`client/panes/maintenance.ts`），v9 只做了入口与容器 | 悬停/展开样式与 v9 不一致 |
| 桥的 Content-Type / Origin 校验 | 未实现（`bridge.ts` 目前只做回环校验 + 方法校验 + 体限长） | 列为下一轮第一优先（见 `open-questions.md` Q11） |
| `docs/` 文档 | **本文就是补上的那一份**（此前仓库只有 README 与 perf-report 引用它） | 之前 README 的「以 docs/ 为准」无对象 |
| `design/brief.md`（v9 契约） | 未随仓库保留，本文 [`ui.md`](ui.md) 承接其硬规则 | 界面规则此前只存在于实现与量测脚本 |

### 2.3 已知与文档不一致处（登记在 open-questions，不在此处辩解）

| 冲突 | 以谁为准 |
|---|---|
| 能力数 30（`actions.ts` 头注释）vs **34**（`bridge.ts` ROUTES 实测） | **34**（可数出来），注释待改 |
| 「预算 256」（根 README）vs `RESIDENT_TOKEN_BUDGET = 1024` | 两层：总预算 1024 / 置顶段 256 |
| 「重复≥2 → observed」无常量 | 设计意图成立，实现只有 reinforced 阈值 3 → Q5 |
| 常驻前缀「286」（根 README §信息架构）vs 361 / 索引层 286 | 286 是**索引层体积**，361 才是常驻前缀 |

### 2.4 v10 目标与 v9 的差异（摘要）

| 维度 | v9 | v10 |
|---|---|---|
| 表面 | 4 表面（1 v9 + 3 v7） | 1 工作台 + 3 投递口（R33） |
| 左轨 | 5 个任务分区 tab | 4 工作面 + 常驻账本条 |
| 成本 | 顶条一个数 + 库健康页三层 | 顶条一个数 + **账本抽屉**（三行，行级可关，R29） |
| 可信度 | 状态徽标 | 徽标 + **证据链时间线**（R30） |
| 可见性 | 空态一句话 | **三条原因 + 改正动作**（R31） |
| 维护 | 5 个按钮（v7 面板） | **本周三件事**（≤3 卡，带影响预估，R32） |
| 未命中 | 五态无超期出口 | 五态 + **超期退回** + dismiss（R34） |
| 召回 | 只记 `cite`/`miss` | **召回审计**（理由/注入量/采纳三态）+ **双时间轴**（R36–R39） |

完整诊断与取舍的过程文档已随落地清理；结论以 §二 的差异表与代码为准。

### 2.5 生成式差异是怎么来的

v10 的每一处变化都对应一条诊断（D1–D6），
而每条诊断都能指到代码行号或实测报告。**这不是「换个界面」，是把已有机制接到用户能看见的动作上。**

---

## 三、三条产品主张

### 3.1 成本可见（R1 / R2 / R3 / R6）

**给谁**：agent 付费（每请求），人做决策（关哪行、删哪个 skill）。所以数字必须能拆到「可关的行」（§12.5）。

每条记忆显示体积、token、所属层、被引用次数。顶栏第一格是**常驻前缀 tokens / 请求**，
不是「笔记数」。没有这个数字，用户永远会问「为什么不能多存一点」。

三个数字必须分清（[`README.md §3`](README.md#3-三个-token-数字必须分清混用会优化错对象)）：
**常驻前缀**（每请求付费）/ **索引层体积**（按需加载）/ **全库 tokens**。
混用会让人去删索引表优化一个根本不产生每请求成本的数字——这个事故真实发生过（§17.7）。

### 3.2 可信度分级（R7–R12 / R35）

**给谁**：人拍板（这是唯一能提升可信度的角色），agent 引用（它只能读、只能提草稿）。

| 层 | 装什么 | 写入条件 | 展示 |
|---|---|---|---|
| 事实 | 你说过的话 | 你说了才写（G1） | 绿色 |
| 原则 | 你定的规矩 | 你确认才写 | 绿色 |
| **推断** | 从对话总结的模式 | **先问你，确认才落档**（G2–G4 必须带 evidence） | 琥珀「待确认」 |

关键机制：**自动表与人表分开**。系统凭什么自己相信（逐级、不跳级、跨会话计数），
与人能不能用（人可直接确认任何未归档条目），是两个问题，混用会把人的判断力排在计数器后面（§17.3）。

### 3.3 到期退役（R13–R15）

**给谁**：人（机器只能提醒，退役必须人点头）。所以「待你处理」队列是界面入口，不是后台任务。

90 天未引用 → `stale` 标灰；134 天 → 进「待你处理」，给两个出口：归档，或再留 90 天。
`stale` **不排除只降权 0.4**——待复核不等于错，排除会让用户搜不到自己确认过的东西。

---

## 四、信息架构与检索

### 4.1 三层

```mermaid
flowchart TB
  subgraph L0["L0 常驻层 · 每个请求付费"]
    A1["skill descriptions + 目录框架 171 + 置顶注入"]
  end
  subgraph L1["L1 索引层 · 按需加载"]
    B1["我能查什么 + 该读哪个文件 + 记录规则<br/>index.md / frontmatter title / tags"]
  end
  subgraph L2["L2 详情层 · 命中才读"]
    C1["单文件 2–16 KB 的正文与台账"]
  end
  A1 -->|"命中触发词"| B1
  B1 -->|"命中具体条目"| C1
  C1 -->|"被引用则更新 lastCitedAt"| A1
```

- **L0 只放索引与 description**，不放正文。放正文 = 每请求付费一次正文。
- **L1 只在需要时加载**，决定「该读哪个文件」。
- **L2 命中才读**，单文件 2–16 KB。

### 4.2 检索策略（R16）

1. 先在**索引层**（`index.md`、frontmatter `title`/`tags`）匹配 → 决定该读哪个文件；
2. 再在**详情层**正文里匹配 → 返回命中行上下文；
3. **每次检索都记账**：命中记 `cite`，未命中记 `miss`。

词项归一：小写、去空白；CJK 按子串，拉丁词按词边界。同分排序时 `stale` 降权 0.4（R14）。
**搜到 ≠ 用到**：只有 `cite` 才计入命中率（§17.10）。

### 4.3 为什么没有向量库（R16 / §十八）

knowledge 用 2.4 MB sqlite + 常驻进程换检索，30 天命中率 62% 已够用；
向量库会把常驻成本拉回老路，而且它必然引入一个常驻进程——那正是 §三 要防的东西。

---

## 五、角色

| 角色 | 能做什么 | 不能做什么 | 依据 |
|---|---|---|---|
| **人** | 确认 / 驳回 / 归档 / 再留 90 天 / 补库 / 改 Markdown / 改置顶 | 把 `confirmed` 降回 `hypothesis`；跳过驳回静默期；手改自动口径 | R9 / R11 / R25 |
| **agent** | `memory_recall`（记账）/ `memory_write`（草稿或条目） | 无 evidence 写 G2–G4；替人确认；改状态机；**写 `origin=G1`（R35）** | R12 / R35 / `tools.ts` |
| **插件 host 半体** | 注册桥、工具、置顶段；读 skill 目录算成本 | 只能有一个 `memory-ops:pinned-rules` 注册点（重名抛错） | `pinned.ts:38` |
| **插件 client 半体** | 4 个表面、5 分区、四态展示 | 自己算三率/常驻前缀（口径在 core） | R25 / `v9/view-model.ts` |
| **维护作业** | 出计划：锚点 / 减重 / 复盘 / 爬升 / 修补；**被人触发后**按 `apply:true` 落盘（降级 stale/missing、写回减重、按自动表推进、补字段） | 自己决定何时跑；改结构；自动拆节；`apply` 之外改状态 | R26 / §11.3 |
| **系统时钟** | 到期、静默期、验证期判定 | 读墙钟做隐式决策（调用方注入 `now()`） | `stats.ts` |

---

## 六、对象

| 对象 | 形态 | 标识 | 约束 |
|---|---|---|---|
| 记忆条目 | 单篇 Markdown + frontmatter v2 | 相对路径（去 `.md`、`/`→`.`），可被 `id:` 覆盖 | ≤80 行；可带锚点 |
| INBOX 记录流 | 固定五列表格 | 行号（从 1 起，含表头偏移） | 五列顺序即契约；满 80 行写不进 |
| 未命中记录 | `misses.json` 一项 | query + scope | 五态；`count` 与 `sessions` 分开 |
| 事件流 | `events.jsonl` | append-only | 历史不改 |
| 置顶条目 | 条目上的 `pinned: true` | 条目 id | 每请求付费，≤256 tokens |
| 索引层文件 | `index.md` | 路径 | 只放「该读哪个」 |
| `_shared` 目录 | `work/<project>/_shared/` | 分支名 | 只收 mechanism / convention |
| 草稿 | `personal/misses/<日期>-<slug>.md` | 路径 | 人确认才落库 |
| 锚点 | 条目 → 文件 + symbol + 12 位 sha256 | — | 只回答「文件变过没有」 |
| **召回记录** | `events.jsonl` 里的 `recall` 事件（扩展字段）+ `adopt` 事件 | `at` + `session` | append-only；含命中理由、注入量、采纳三态（R36） |
| **双时间轴** | 条目 frontmatter 的 `as_of` / `observed_at` | — | 新条目必填；老条目兜底标 `temporal: inferred`（R38） |

目录布局见 [`data-contract.md §1`](data-contract.md#1-目录布局)。

---

## 七、数据契约

### 7.1 INBOX 五列（不可随意改）

```markdown
| 日期 | 类型 | 内容 | 状态 | 去向 |
```

- 类型枚举固定 5 个：`想法 计划 问题 待办 决策`。
- 状态：按类型不同（决策/想法无 `todo`，见 R20 与 [`state-machines.md §2`](state-machines.md#2-inbox-状态机按类型分)）。
- 正文禁止裸 `|`，序列化时转义 `\|`。
- 批量删行**从大行号往小删**，否则行号漂移。

### 7.2 写入三条硬约束（R23）

1. **原子写**：`tmp + rename`，避免 agent 与 UI 同时写出现半行。
2. **文件锁**：跨进程 `<file>.lock` 的 `O_EXCL` 独占，写前获取、写后释放；超时报 `conflict`。
3. **只追加**：`events.jsonl` append-only；条目本身可改，但历史不改。

> 为什么不用数据库（§十八）：Markdown 真相源可读、可 git、可手改。
> 单条一文件或 sqlite 会让「人可审」变成「人要装工具才能审」。

### 7.3 frontmatter v2 关键字段

`title / date / status / layer / kind / scope / branch / tags / pinned / origin / evidence / anchor / supersededBy / refutedAt / id / as_of / observed_at / temporal`。
手写解析器只认 `key: value`、`key: [a, b]`、`key:` + `- item` 列表——**不引入 js-yaml**（§十八）。
逐字段语义见 [`data-contract.md §2`](data-contract.md#2-frontmatter-字段)。

**v10 新增的两个时间字段（R38）**：

| 字段 | 含义 | 允许未来？ | 缺省 |
|---|---|---|---|
| `as_of` | 事实**从何时起成立**（valid time） | ✅ 允许（计划、生效日、合同期） | 写入时必填（人/agent 显式给）；缺则拒写 |
| `observed_at` | **何时得知**（observation time） | ❌ 不得晚于写入时刻 | 写入时必填；捕获通道自动填 `now` |
| `temporal` | `explicit` / `inferred` | — | 老条目无前两者时由 `created` 兜底并标 `inferred` |

### 7.4 身份与作用域派生（摘要）

- `id`：`frontmatter.id` 优先，否则路径去 `.md` 后 `/`→`.`。
- 域：`personal` → 「个人域」；`work/<project>/**` → 「工作域 · <project>」。
- 分支：**路径优先，frontmatter 兜底**；复合值（含 `/`、`,`）视为项目级共享，不猜。
- `unscoped`（还没落分支目录）与 `branch === null`（有意共享）**不等价**，界面必须分开显示。
  → [`data-contract.md §3`](data-contract.md#3-作用域派生路径优先)

---

## 八、能力与范围

### 8.1 能力清单（v9 基线 34 条路由，读 8 / 写 26）

| 组 | 路由 | 组 | 路由 |
|---|---|---|---|
| 读 | `snapshot` `overview` `inbox` `search` `detail` `misses` `health` `index` | 记忆写 | `writeBody` `setStatus` `confirm` `reject` `undoReject` `archive` `keep` `batchArchive` `deleteEntry` `reclassifyEntry` |
| 记录流写 | `capture` `captureBatch` `updateInbox` `deleteInbox` `batchInboxState` `promoteInbox` | 未命中 | `missDraft` `missConfirm` `missBatchDraft` `missDelete` |
| 维护 | `verifyAnchor` `compact` `review` `promote` `repairMeta` | 其他/诊断 | `export` `sessionMemory` `healthCheck`(GET) |

> **口径**：路由数以 `bridge.ts:58` 的 `ROUTES` 键数为准（34）。`actions.ts` 头注释写的「30 条」
> 是旧数，已登记 [`open-questions.md` Q2](open-questions.md)。逐条参数见 [`api.md`](api.md)。

### 8.3 v10 新增能力（+14 条路由，34 → 48）

| 路由 | 回答的问题 | 对应变化 | 规则 | 批次 |
|---|---|---|---|---|
| `bill` | 这 457 tokens 由哪三行组成，关掉哪行省多少 | S2 账本 | R29 | v10.0 |
| `evidence` | 这条为什么被相信（事件时间线 + 计数来源） | S3 证据链 | R30 | v10.0 |
| `whyNotVisible` | 我明明记得，为什么看不到 | S4 解释器 | R31 | v10.0 |
| `rhythm` | 这周该做哪三件，各能省多少 | S5 节律 | R32 | v10.0 |
| `missExpire` | 验证期超期了怎么处置 | S6 输入侧闭合 | R34 | v10.0 |
| `missDismiss` | 用户判断「不需要」的软删（不删计数） | S6 输入侧闭合 | R34 | v10.0 |
| `recallLog` | 最近召回记录：命中了什么、注入多少、是否采纳 | **S7 召回审计** | R36 | v10.1 |
| `recallDetail` | 某次召回的逐条命中：理由 / 分数 / 注入量 / 采纳 | S7 | R37 | v10.1 |
| `recallAdopt` | 人手动标「采纳 / 没用到」 | S7 | R37 | v10.1 |
| `whyNotRecalled` | 这条为什么没被捡回来（四类原因） | S7 + 双时间轴 | R39 | v10.1 |
| `deleteEntry` | 「彻底删除」某条记忆（不可恢复） | 只给人用：必填理由、留 `delete` 事件、不做批量、agent 不可调用 | — | v10.2 |
| `reclassifyEntry` | 「归类 / 移动」：把条目搬进分支目录 | 可见性诊断的治病动作；`_shared` 走准入闸门（需 knowledgeKind） | — | v10.2 |

> 旧 34 条**一条不删**（v10.0 / v10.1 期间兼容旧界面）。新增路由只读或只做显式动作，不做隐式写。
> `search` 增加两个参数（`at` 时点、`includeTemporalFiltered`），不新增路由。

agent 侧只暴露 2 个工具：`memory_recall` / `memory_write`（见 [`api.md §3`](api.md#3-agent-工具)）。

### 8.2 明确不做

| 拒绝 | 理由 |
|---|---|
| 向量检索 / embedding 常驻进程 | 子串 + 词边界够用，向量库把常驻成本拉回老路 |
| per-record 存储（单条一文件） | 人可审变成「要装工具才能审」 |
| 自动提取并直接写库 | 只生成草稿，人确认才落；挡掉无法审计的臆想 |
| 引入 js-yaml / 数据库 | Markdown 必须裸眼可审、git 可管 |
| 常驻定时器 | 破「零常驻成本」，维护改按需触发 |
| 客户端缓存层 / 整树 memo | 收益小于 stale 风险（`perf-report.md` §3.2） |
| 多用户与权限体系 | 单用户本地库；桥只有回环校验，无角色概念 |

---

## 九、规则矩阵（R1–R35）

> **读法**：R1–R28 的「代码落点」是**现有实现**（v9 可执行）；R29–R39 的落点标 `v10 ·` 的是**设计目标**，
> 尚未实现。R34 / R35 已按确认单 SR1 / SR7 **批准**（2026-11），不再是待确认项。
> 实现后把 `v10 ·` 换成真实文件路径。任何「目标是已实现」的写法都是缺陷。

| 编号 | 规则 | 阈值 / 常量 | 代码落点 |
|---|---|---|---|
| **R1** | 第一指标是常驻前缀 tokens/请求 = skill descriptions + 框架 171 + 置顶注入 | 框架 171 | `core/actions/constants.ts`、`read.ts` overview |
| **R2** | 三个 token 数字分列，各自带 billing 与超预算建议，不得互相冒充 | L0 1024 / L1 2048 | `read.ts` budget |
| **R3** | 置顶段 ≤256；超预算跳过整条并写明跳过数，不截断半句；全放不下时至少留一条（**标题截到 40 字**，与通用截断 `TRUNCATE_CHARS=46` 不是同一常量） | 256 / 40 | `pinned.ts:121-160` |
| **R4** | 置顶默认只注入个人域；工作域默认不注入 | `includeWork=false` | `pinned.ts:96` |
| **R5** | 置顶排除 `rejected`，保留 `stale` | — | `pinned.ts:96-112` |
| **R6** | 单文件 80 行硬上限；1200 tokens 只提示不自动拆 | 80 / 1200 | `schema.ts:153-156` |
| **R7** | 七态置信基线 0.3/0.5/0.7/0.9/0/0.4/0 | `STATE_CONFIDENCE` | `schema.ts:77` |
| **R8** | 自动迁移逐级不跳级；仅 hypothesis/observed 可自动推进；confirmed 不许被自动回改 | `STATE_TRANSITIONS` | `schema.ts:97`、`:283` |
| **R9** | 人可对任何未归档未驳回条目直接确认；不能把 confirmed 降回 hypothesis | `HUMAN_STATE_TRANSITIONS` | `schema.ts:131` |
| **R10** | 自动 `reinforced` 需跨会话引用 ≥3 次且无反驳 | 3 | `schema.ts:277` |
| **R11** | 驳回 30 天静默；撤销驳回走 `undoReject`，落到 `reinforced`（0.7，不是原态） | 30 天 | `schema.ts:259`、`needsDecision`、`actions/memory.ts` undoReject |
| **R12** | G1–G4 四闸门，仅 G1 可无 evidence | `ORIGIN_NEEDS_EVIDENCE` | `schema.ts:145` |
| **R13** | 90 天 → stale；134 天 → retire，出口：归档 / 再留 90 天 | 90 / 134 | `schema.ts:254`、`expiryOf` |
| **R14** | stale 不排除只降权 0.4，仍可检索 | 0.4 | `schema.ts:268` |
| **R15** | 「待你处理」= hypothesis + observed + 静默期 rejected + stale | — | `needsDecision` |
| **R16** | 索引层定位 + 详情层正文；每次检索记账（cite / miss）；搜到≠用到 | — | `search.ts`、`stats.ts:113` |
| **R17** | 作用域二维单向：子读父、父不读子；分支前缀继承、反向不成立；`_shared`/`*` 全分支；识别失败默认 show | `-` / show | `scope.ts` |
| **R18** | `_shared` 只收 mechanism/convention；architecture/mapping/contract 拒写；unscoped 留项目根标黄 | — | `schema.ts:191`、`errors.ts:105` |
| **R19** | 项目解析 exact→prefix、长别名优先、remote 优先；失败必须给 reason 与 knownProjects | — | `project.ts` |
| **R20** | INBOX 五列固定、5 类型；决策/想法无 todo；非法状态要回该类型支持哪些状态 | `KIND_STATES` | `schema.ts:48`、`inbox.ts` |
| **R21** | 未命中五态；草稿必须人确认；验证期 7 天；期内命中 ≥3 转 verified | 7 / 3 | `schema.ts:286`、`store.ts:383` |
| **R22** | 未命中排序三档（frequency/recent/breadth）实现只有一处，UI 不自排 | 默认 frequency | `misses.ts` |
| **R23** | Markdown 唯一真相；原子写 + 文件锁 + append-only；删行从大往小 | — | `store.ts` 头 |
| **R24** | 隐私闸门 9 类模式，拒写 + 审计（首尾各 6 字）+ 脱敏文本可重存 | 9 类 | `privacy.ts` |
| **R25** | 能力与口径只有一份实现（core）；三率口径写死一处；分母 0 返回 null | — | `actions.ts` 头、`stats.ts` |
| **R26** | 维护按需触发、无常驻定时器；默认 `apply:false` 只出计划，`apply:true` 才落盘；拆节永远只建议 | `apply` 缺省 false | `maintenance.ts` 头、`actions.ts` 维护签名 |
| **R27** | 失败 7 类 kind；UI 按 kind 展示；blocked 必须带 masked | 7 类 | `errors.ts` |
| **R28** | 读不到 ≠ 没有：resident.state 三态；`—` 只表示算不出来 | — | `read.ts` overview、`view-model.ts` |
| **R29** | 账本可拆到行，每行给「tokens / 被引用次数 / 关掉省多少」；置顶注入是**唯一**可由本产品直接关闭的行；框架行不可关 | 三行 | v10 `bill`（§12.5） |
| **R30** | 每条记忆必须能回答「为什么相信它」：来源 / 证据 / 引用计数 / 复核时间四要素在界面上可读；缺一显示「未取证」 | — | v10 `evidence` |
| **R31** | 看不到必须给三种原因之一（分支不匹配 / 父子未声明 / 未归类）+ 改正动作，**禁止只显示空** | 三种 | v10 `whyNotVisible` |
| **R32** | 节律页至多 3 件，每件带影响预估与一键动作；没有就写「这周不用管」，不许凑数 | 3 | v10 `rhythm` |
| **R33** | 入口只投递不管理：投递口只调同一动作并回执深链，不得各自实现写路径与回执 | — | v10 `register.ts` |
| **R34** | 验证期必须有出口：超 7 天未达 3 次命中 → 退回 `should-fill` 且保留计数；`dismiss` 不删计数（**已批准 SR1**） | 7 天 | v10 `missExpire` |
| **R35** | **G1 只属于人**：用户直述通道（捕获 / 手改 Markdown）才可写 `origin=G1`；agent 工具 `memory_write` 传 `G1` 一律拒收（缺省按 G2，必须带 evidence）（**已批准 SR7**） | — | v10 `tools.ts` 校验 |
| **R36** | 每次召回必须留痕（append-only）：query / terms / 作用域 / 时点 t / 命中明细（id · reason · score · 注入 tokens）/ 注入合计；被时间轴排除的 id 一并记录。**不只记 cite** | — | v10 `recallLog` |
| **R37** | 每条命中必须带 **reason**（index / body / pinned / explicit）与 **score**；**采纳三态** `cited`（客观 cite）/ `human`（人工判断，带 `used: true\|false`）/ `unobserved`（未观测到，≠ 没用到） | 三态 | v10 `recallDetail` / `recallAdopt` |
| **R38** | 每条记忆**必带双时间轴**：`as_of`（事实成立，可未来）+ `observed_at`（得知，≤ 写入时刻）；检索默认只返回 `as_of ≤ t` 且 `observed_at ≤ t`；老条目缺字段按 `created` 兜底并标 `temporal: inferred`，由 `repairMeta` 逐步补齐 | — | v10 `temporal` |
| **R39** | **未召回必可解释**：四类原因之一——`not-matched` / `temporal-filtered` / `scope-filtered` / `state-excluded`，每类给改正动作；禁止只显示「没有结果」 | 四类 | v10 `whyNotRecalled` |

---

## 十、状态

| 状态机 | 全集 | 详见 |
|---|---|---|
| 可信度 | hypothesis / observed / reinforced / confirmed / rejected / stale / archived | [`state-machines.md §1`](state-machines.md#1-可信度状态机) |
| INBOX（按类型） | open / todo / done / dropped（决策·想法无 todo） | [`state-machines.md §2`](state-machines.md#2-inbox-状态机按类型分) |
| 未命中 | observing / should-fill / drafting / verifying / verified | [`state-machines.md §3`](state-machines.md#3-未命中流水线r16r21r22) |
| 到期分级 | fresh / stale / retire / unknown | [`state-machines.md §4`](state-machines.md#4-到期分级r13) |
| 锚点校验 | fresh / stale / missing / unverifiable | [`state-machines.md §5`](state-machines.md#5-锚点校验结论) |
| 失败分类 | not-found / invalid-state / blocked / conflict / invalid-input / io / unknown | [`state-machines.md §6`](state-machines.md#6-失败分类r27) |
| 召回采纳 | cited / human / unobserved（三态，**不设 0/1 布尔**） | [`state-machines.md §8`](state-machines.md#8-召回采纳三态) |
| 时间轴过滤 | visible / temporal-filtered（asOf 未生效 | observedAt 当时未知） | [`state-machines.md §9`](state-machines.md#9-时点可见性) |

---

## 十一、状态机与维护

### 11.1 唯一合法路径

```mermaid
flowchart TB
  H["hypothesis"] -->|"跨会话重复≥2"| O["observed"]
  O -->|"跨会话重复≥3 且无反驳（R10）"| R["reinforced"]
  R -->|"人确认（R9）"| C["confirmed"]
  H -->|"人可直接确认（R9）"| C
  O -->|"人可直接确认（R9）"| C
  C -->|"人驳回（R11）"| RJ["rejected · 30 天静默"]
  RJ -->|"撤销 undoReject（R11）"| R
  C -->|"锚点失效 / 90 天未引用（R13）"| S["stale · 降权 0.4（R14）"]
  S -->|"复核通过"| C
  S -->|"134 天（R13）"| AR["archived"]
  C -->|"归档"| AR
  AR -->|"恢复"| C
```

完整泳道图见 [`flows/memory-lifecycle.mmd`](flows/memory-lifecycle.mmd)。

### 11.2 隐私闸门与锚点

- **隐私闸门（R24）**：捕获与写入前一律检测；命中即**拒写并留审计**，给出脱敏后的建议文本。
  检测口径保守优先：宁可误报不漏报（云厂商密钥前缀、PEM 私钥、大陆身份证、内网 IP、`password=`/`token=`/`secret=` 赋值）。
  审计只留首尾各 6 字——留痕但不留原文。
- **锚点**：条目可带 `anchor: {path, symbol, hash}`。校验只回答两件独立的事：
  「这个文件自我写下之后变过没有」（整文件 sha256 前 12 位）与「符号还在不在」。
  为什么取整文件指纹而不是片段哈希：片段哈希对缩进/换行/注释敏感，一次格式化会把全库记忆打成 stale，
  那种告警很快会被无视。校验默认只出报告；`apply: true` 时把 `stale` / `missing` 降级为 `stale`，
  `unverifiable` 保持原状（读不到不是证据）。

### 11.3 维护作业（R26）

三件「本该定时跑、但改成按需触发」的事。**不做常驻定时器**的理由与拒绝 embedding 常驻进程同源：
定时器要一直活着、要能后台写盘、要在插件卸载时干净退出，换来的只是「不用手动点一下」。

| 作业 | 回答的问题 | 默认（`apply: false`） | 显式执行（`apply: true`） |
|---|---|---|---|
| `verifyAnchor` | 我引用的代码符号还在吗 | 每条：fresh / stale / missing / unverifiable + 依据 | 仅 `stale` / `missing` 的条目迁到 `stale`；`unverifiable` **不降级**（缺数据不是证据）；不可迁移的进 `failed` |
| `compact` | 超 80 行的文件怎么减重 | 机械减重结果（只做不改语义的三件事）+ 拆节建议 | 把减重结果写回正文；**拆节仍只建议** |
| `review` | 这周记忆库发生了什么 | 周复盘，**以行动项结尾**（否则会变成没人看的周报） | 无（纯读） |
| `promote` | 该把哪条升上去 | 爬升候选清单 | 按自动表推进 `hypothesis/observed → observed/reinforced` |
| `repairMeta` | 老条目缺字段怎么办 | 待补 frontmatter 清单 | 写回缺失字段（不猜语义，只补结构性字段） |

「只出计划」= **默认行为**（`apply` 缺省 `false`），不是「永远不能执行」：
每条维护作业都要求调用方显式传 `apply: true` 才会写盘，而界面把它绑在一个二次确认的按钮上。
拆节（`splitSuggestionsOf`）**没有** apply 通道——拆分是不可逆的结构变更，永远只建议。

### 11.4 自动爬升（R8 / R10）

口径：跨会话重复 ≥2 → `observed`；≥3 且无反驳 → `reinforced`。
三个刻意限制：

1. 只从 `hypothesis` / `observed` 起跳（`AUTO_PROMOTABLE_STATES`），`confirmed` 是人的板；
2. **必须来自不同会话**——同一会话里问三次不等于被反复验证；
3. 永远不许跳级。

**阈值落定（Q5）**：observed 的判据 = **同一条被 ≥2 个不同会话引用**；reinforced = ≥3 且无反驳。
代码目前只有 reinforced 的常量（`REINFORCE_MIN_SESSIONS = 3`），**observed 常量尚未实现**——
实现时补 `OBSERVE_MIN_SESSIONS = 2` 与单测（待办 T6）；在此之前 observed 只能由人显式推进或维护计划推进。

### 11.5 未命中流水线（系统的输入侧，R16 / R21 / R22）

「命中率是结果，未命中才是输入」。五态：`observing → should-fill → drafting → verifying → verified`。

- 草稿**必须人点确认才落库**——自动写库会产生无法审计的臆想。
- 验证期 7 天，期内同一 query 命中 ≥3 次 → `verified`（不再提示）。
- 排序三档（`frequency` 默认 / `recent` / `breadth`）实现只有一处（core），UI 不得自行排序：
  早先固定按频率、注释写着「排序口径只该有一处」——那条原则对，但结论错了：
  **口径应该可切换，实现应该只有一处**。
- 每项记 `count`（问过几次）与 `sessions`（几个会话在问）两个数：前者可能只是一次困惑，
  后者才说明是共性问题。

泳道图见 [`flows/miss-pipeline.mmd`](flows/miss-pipeline.mmd)。

### 11.6 stale 的降权（R14）

`stale` 在检索里乘 0.4 权重，仍可检索。为什么是降权不是排除：
待复核不等于错，排除会让用户搜不到自己确认过的东西——那比搜到一条过期条目更糟。

### 11.7 维护里程碑编号

代码注释里出现的两个编号：**M3 = 锚点校验**、**M5 = 每周复盘**。
M1/M2/M4 未在代码或本文出现，不臆造；新增里程碑先在此登记再引用。

### 11.8 双时间轴与召回审计（v10 · R36–R39）

**要解决的问题**：一条记忆没被用到，人们通常只想到「不相关」。实际有三种，而第三种最难自查——
**它在那一刻本就不该可见**：事实还没生效（`asOf` 在未来），或者你那时还不知道它（`observedAt` 晚于提问时刻）。

```mermaid
flowchart TB
  subgraph ENTRY["一条记忆（R38）"]
    E1["asOf：事实何时成立（可未来）"]
    E2["observedAt：何时得知（≤ now）"]
    E3{"两字段齐?"}
    E4["写入即拒：kind=invalid-input（新条目）"]
    E5["老条目：以 created 兜底，标 temporal=inferred"]
  end

  subgraph QUERY["在时点 t 检索"]
    Q1["t = now（默认）或显式历史时点"]
    Q2{"asOf ≤ t ?"}
    Q3{"observedAt ≤ t ?"}
    Q4["可见并参与打分"]
    Q5["temporal-filtered（asOf 未生效）"]
    Q6["temporal-filtered（当时还未知）"]
  end

  subgraph EXPLAIN["未召回的四类解释（R39）"]
    X1["not-matched：词项未命中"]
    X2["temporal-filtered：时间轴排除"]
    X3["scope-filtered：分支 / 父子 / 未归类"]
    X4["state-excluded：rejected / archived"]
    X5["每条给改正动作：换词 / 改 asOf / 换作用域 / 改状态"]
  end

  E1 --> E3
  E2 --> E3
  E3 -->|"缺"| E4
  E3 -->|"老数据"| E5
  E3 -->|"齐"| Q2
  Q1 --> Q2
  Q2 -->|"否"| Q5
  Q2 -->|"是"| Q3
  Q3 -->|"否"| Q6
  Q3 -->|"是"| Q4
  Q5 --> X2
  Q6 --> X2
  X1 --> X5
  X2 --> X5
  X3 --> X5
  X4 --> X5
```

**三条硬约束**：

1. **不新增存储**：召回记录写进 `events.jsonl`（`recall` 事件扩展字段 + `adopt` 事件），
   append-only 天然满足可审计；不建第二张表、不建第二个库（§十八）。
2. **采纳不猜**：三态 `cited` / `human` / `unobserved`。没有观测到不等于没用到——
   把「未观测」写成「没采纳」是造假数据（R28 同源：`—` 不是 0）。**窗口已定 24h**：
   会话内出现 `cite` 即 `cited`；会话结束 24h 内无 `cite` → `unobserved`（QT12）；窗口长度写进事件，日后可重算。
3. **`asOf` 允许未来**：计划、生效日、合同期天然有「还没生效」的阶段；
   用「禁止未来」来简化过滤，会把真实场景排除掉。

**召回记录字段**（`recall` 事件扩展，见 [`data-contract.md §5`](data-contract.md#5-事件流stateeventsjsonl)）：

| 字段 | 说明 |
|---|---|
| `t` | 本次检索的**时点**（默认 now；显式历史回放时不同） |
| `terms[]` | 归一化词项 |
| `hits[]` | 每条 `{ id, path, reason, score, tokens }`；`tokens` = 注入量 |
| `filtered[]` | 被时间轴排除的 `{ id, axis: 'asOf' \| 'observedAt' }` |
| `injected` | 本次注入合计 tokens |
| `adopt` | 由后续 `adopt` 事件回填：`cited` / `human` / `unobserved` |

**为什么这构不成第二个知识库**：召回记录只增不改、只被读来回答「用过什么/为什么没用」，
不参与检索打分，也不产生新的检索能力。它是**审计日志**，不是知识。

---

## 十二、成本口径

```mermaid
flowchart TB
  subgraph PER["每请求付费 · per-request"]
    P1["skill descriptions"]
    P2["目录框架 171"]
    P3["置顶注入 ≤256（R3）"]
  end
  subgraph ONCE["按需付费 · on-demand"]
    O1["L1 索引层文件（本机实测 286）"]
  end
  subgraph NEV["不直接付费"]
    N1["L2 详情层正文"]
    N2["全库 tokens"]
  end
  P1 --> K["residentTokens（预算 1024）"]
  P2 --> K
  P3 --> K
  K -.->|"对比但不合并"| I["indexTokens"]
  O1 --> I
  I -.->|"对比但不合并"| T["totalTokens"]
  N1 --> T
  N2 --> T
```

**四个数的关系**（R1/R2）：

| 数 | 公式 | 本机基准 | 备注 |
|---|---|---|---|
| `residentTokens` | 框架 171 + catalog + **当前置顶注入（≤256）** | 457（示例：171+190+96）；**361 是不含置顶的底价** | 无置顶时 = 361；`perf-report.md` 夹具 652 含置顶 |
| 预算 | `RESIDENT_TOKEN_BUDGET` | 1024 | 常驻前缀总预算 |
| 置顶段预算 | `PINNED_MAX_TOKENS` | 256 | 仅置顶段 |
| `indexTokens` | 所有 `layer: l0` 文件之和 | 286 | 索引层，按需 |
| `totalTokens` | 所有条目之和 | 随库变 | 全库 |

> 361 与 286 都是**本机实测快照**，不是常量。换机器装不同 skill 即变。
> 文档写公式，数字只作基准示例（[`open-questions.md` Q4](open-questions.md)）。

### 12.5 账单（Bill）：从「三个数字」到「可关的行」（v10 · R29）

v9 只告诉你「常驻前缀 361」。v10 把它拆成三行，每行回答四个问题：

| 行 | tokens（本机） | 被引用次数（30 天） | 关掉省多少 | 能不能关 |
|---|---|---|---|---|
| 框架 `<available_skills>` | 171 | — | 0（关掉就没了目录） | ❌ 不可关 |
| skill descriptions | 190 | — | 删 skill / 缩短 description 才降 | ⚠️ 可减 |
| 置顶注入 | **当前 96（预算 256）** | 每条各自计数（R16） | 关掉某条置顶 = 该条 token 立即消失 | ✅ **唯一可关** |

> `skill descriptions` 那一行会**再拆到每个 skill**（一行一个 skill + 它的 tokens，按降序）：这块通常是常驻前缀里最大的一块（本机 423 / 652），只报总数看不出该停用谁。数据取自 `overview.resident.items` 的 catalog 桶，不新增第二个成本数字。

**三条硬约束**：

1. 账单只拆 `residentTokens`，**不引入第二个「主要成本数字」**——顶条第一格永远是它；
2. 被引用次数把 R1 与 R16 接起来：一条置顶规则 30 天 0 引用，说明它可能不该占预算，
   这是「置顶是唯一推送通道」第一次有反馈回路；
3. 「每千次请求 ≈ tokens」只是换算展示，**不做月度账单**——请求量不可知、单价随模型变，
   给了就是假精确（取舍：不做假精确）。

账单在界面上是**常驻**的：顶条第一行 + 任意页可拉出的抽屉（一个数字 + 「其中 96 当前可关」）。
它**在库为空时也不消失**——每请求成本是「每个请求都要付」的，库空只是没内容可管，框架 171 照付；早先空库把整页换成空态、连账本一起吞掉，已修。
**注意**：361 是「不含置顶」的底价，账单三行之和（示例 171+190+96=457）才是 `residentTokens`——
把 256 当成「可关量」会让三行之和永远对不上顶条（这一点 critic 抓到过，已修）。
它不藏在库健康页里——那是 v9 的错。

---

## 十三、指标

三率 + 未命中验证率的口径与目标见 [`README.md §6`](README.md#6-三率口径写死在-corestorestatsts两端共用)。
两条纪律：

1. **口径只有一处实现**：`store/stats.ts` 的 `summarize` 是纯函数，入参显式、零 IO，任何口径改动被单测锁住。
2. **分母 0 → `null`**：`—` 表示算不出来，`0` 表示真的是零（R25/R28）。

`counts.stale` 只数 `stale`，`expireRate` 的分子含 `archived`——两个同名不同义的口径，
不允许「顺手统一」（`stats.ts:127-135` 明示）。

---

## 十四、一致性与单一实现

### 14.1 为什么必须有 core（R25）

INBOX 状态流转与统计口径一旦两端各写一份，三个月后数字必然对不上。
组件不共享（React / Vue 无法互通），逻辑必须共享。所以：

- 能力层只有一份实现（`core/src/actions.ts` 组合根 + 领域模块），host 桥与 agent 工具都调它；
- 三率只有一处（`store/stats.ts`）；路径与身份派生只有一处（`store/paths.ts`）。

### 14.2 依赖方向

```
schema.ts（纯常量与判定） ← parse.ts ← store（paths/io/types/stats） ← actions（read/inbox/memory/misses） ← bridge/tools
```

`core` 零运行时依赖；store 的子模块彼此不循环；`actions.ts` 只做组合根。

### 14.3 「口径分叉」是本项目最常见的事故类型

「口径分叉」的共同形态是：**两处各算一份，三个月后对不上**。
已登记的类型包括：三率、常驻前缀、未命中排序、INBOX 类型×状态校验、INBOX 行号定位。
新增任何计算前先问：这是不是口径？是，就回到 core，不要放在组件里。

### 14.4 遇到新口径时的动作

1. 在 `core` 里实现一次（纯函数优先，入参显式、零 IO）；
2. 加单测锁住口径，注释写明「为什么不是另一个算法」；
3. 组件只消费结果，不重算；若必须复刻（例如浏览器包体积原因），
   加一条测试同时跑两份实现并断言相等（`test/v9-view.test.mjs` 就是这么盯 `estimateTokens` 的）。

---

## 十五、交互表面（v10）

**1 个工作台 + 3 个投递口**（v9 是 4 个都能管理的表面）。硬规则与逐页职责见 [`ui.md`](ui.md)。

| # | 表面 | 扩展点 | 角色 | 版本 |
|---|---|---|---|---|
| 1 | **工作台**（唯一能管理的地方） | `sidebar.panellist` + `main` | 4 工作面 + 账本条 + 检视栏 | v10 |
| 2 | 会话内嵌条 | `conversation.view` | **只读摘要**：本会话相关 3 条 + 「去工作台」 | v10（替代 v7 tab） |
| 3 | 输入框命令 | `inputTriggers.registerSource` + overlay | **只投递**：一句话记账，回执 + 深链（R33） | v10 |
| 4 | 右键/快速捕获 | `sidebarRightTabs` + `sidebar.right.pane.tab` | **只投递**：选中文本 → 记一条 | v10 |

**为什么收掉「4 个表面都能管理」**（结构性变化 S1）：
三个 v7 表面是双版本的根源，每加一条能力要在两种结构里各实现一次回执与四态；
而用户 80% 的操作最终都要回到工作台。投递口保留，管理收拢——少一处口径，多一层刻意摩擦。

**R33 的判据**：投递口只能调同一个投递动作 + 回执深链，**不得出现第二处可编辑列表**。

> 表内「v10」= 目标形态，**尚未实现**（现状见 §2.1「v9 已落地」与 §2.2「未迁移」）。

---

## 十六、错误与四态

### 16.1 七类失败（R27）

`not-found` / `invalid-state` / `blocked` / `conflict` / `invalid-input` / `io` / `unknown`。
UI 依 `kind` 决定展示，**不解析 error 字符串**；`blocked` 必须带 `masked`（脱敏文本），
`conflict` 提示「稍后重试」，`invalid-state` 要提示合法路径而不仅是「非法」。
分类靠**错误信息模式匹配**，集中在一个函数里——改造 throw 点风险大收益低（`errors.ts` 头）。

### 16.2 读到的三态（R28）

`ok`（数字可信）/ `empty`（读到了但确实为空）/ `error`（没读到）。
不区分三态时，「读不到」会伪装成「没有」——用户会以为 171 就是全部，或者以为记忆库坏了。

### 16.3 四态可达

空 / 载 / 错 / 成在界面上必须都能出现且能区分。载态**骨架与占位语义已定义**（`ui.md §8`：
保留上一次读数并标「刷新中」，不得把顶条清成 `—`），实现待做（Q9）。
载 / 错的区分判据：`—` = 读不到或算不出；「刷新中」= 有旧值、正在刷新。

---

## 十七、事故记录

> 每条都能在代码注释里找到出处。写在这里是为了「别再犯同样的错」，不是为了追责。

| # | 事故形态 | 教训 | 出处 |
|---|---|---|---|
| 17.1 | 把 cwd 末段当项目名 → 库里有数据却渲染「当前项目还没有相关记忆」 | 失败要**可解释**：成功说凭什么，失败说试过什么（失败看起来像成功最危险） | `project.ts` 头 |
| 17.2 | 34 个能力共用一个 `guard()`，任何异常都压成同一段字符串 | 错误必须分类，否则 UI 无法驱动 warn/err 语义 | `errors.ts` 头 |
| 17.3 | 用自动表校验人的「确认」，`hypothesis → confirmed` 每次被拒；两个入口，其中一个还不显示错误 | 自动表与人表必须分开；人的判断力不能排在计数器后面 | `schema.ts:107-130` |
| 17.4 | 锚点序列化成数组、读取只认对象 → 写进去的锚点读不出来，校验全失效 | 序列化round-trip 必须被测试覆盖 | `paths.ts` `normalizeAnchor` |
| 17.5 | `_shared` 当垃圾桶：23 条记忆全挂「所有分支可见」，老分支读到它没有的架构结论 | 准入按「是否随版本变化」判定，写入时强校验，不靠人记得 | `schema.ts:161-193` |
| 17.6 | 扁平 `issues/` 让子模块与分支串味，读到别人的结论被当成事实 | 读错比读不到危险，作用域要二维且单向 | `scope.ts` 头 |
| 17.7 | 顶栏第一格显示「索引层 286」，卡片却挂「361」；按它优化去删索引表，一分钱每请求成本没省 | 三个 token 数字不可混用 | `read.ts` overview |
| 17.8 | 只给 `resident.state` 分了三态，没推广到全部能力 | 三态洞察要推广：读不到 ≠ 没有 | `errors.ts:17` 引用 |
| 17.9 | `overview` 把异步 `skills.list()` 同步当数组用，异常被吞 → 常驻前缀恒等于 171 | 异步接口的失败不能静默降级成「一个数」 | `bridge.ts:61-77` |
| 17.10 | 命中率用「搜到」计数 → 虚高到接近 100%；cite 可能引用不在 recall 集合的条目 → 比值 >1 | 只在 `cite` 时算命中，并 `Math.min(1, …)` 封顶 | `stats.ts:113-121` |
| 17.11 | 每个分区各自取数 → 顶条显示 8、中栏显示 5（不同时刻的数据） | 一次取齐、一处刷新 | `perf-report.md §3.1` |

---

## 十八、不做什么（反设计清单）

| 拒绝 | 理由 | 若违反会失去什么 |
|---|---|---|
| 向量检索 | 常驻成本 | 第一指标失效 |
| 单条一文件 | 人可审 | 用户必须装工具才能看自己的记忆 |
| 自动提取直接写库 | 可审计性 | 无法分辨哪条是人的判断 |
| js-yaml / 数据库 | 裸眼可审 | Markdown 变成「需要环境才能读」 |
| 常驻定时器 | 零常驻成本 | 「不做第二个 knowledge」的根据没了 |
| 客户端缓存层 | 改完看不到更难查 | 数据新鲜度不可预期 |
| 多用户/权限 | 单用户本地库 | 引入账户体系 = 换产品 |
| 批量删除 / agent 自主删除 | 可追溯、可复核 | 历史断开、锚点失效无法复核——所以**不做批量、不给 agent**；只留「人手动删单条」这个逃生口（写理由 + 留 `delete` 事件，不可恢复） |

---

## 十九、验收要点

| # | 验收项 | 回指 |
|---|---|---|
| A1 | 顶栏第一格 = `residentTokens`；`indexTokens` 与全库 tokens 单列；三者不相等时不合并 | R1/R2 |
| A2 | skill description 加长 200 tokens → `residentTokens` 上升；只加长 L1 文件 → 不变 | R1/R2 |
| A3 | 置顶超 256 → 段落出现「另有 N 条未注入」，被跳过条目整条缺失 | R3 |
| A4 | 工作域条目 `pinned: true` 未开 `includeWork` 时不出现 | R4 |
| A5 | 置顶条目改 `rejected` 后下一请求不注入；改 `stale` 仍注入 | R5 |
| A6 | 82 行文件 → 标超限；减重后按「内容行」口径降 1 行 | R6 |
| A7 | 七态徽标置信度与 `STATE_CONFIDENCE` 逐一对齐 | R7 |
| A8 | `hypothesis` 自动迁 `confirmed` → `invalid-state`；人迁 → 成功 | R8/R9 |
| A9 | 同会话引用 3 次不进 `reinforced`；3 个会话各 1 次进入 | R10 |
| A10 | 驳回 30 天内进「待你处理」，31 天后消失；撤销驳回 → `reinforced`（0.7） | R11/R15 |
| A11 | `memory_write` origin=G2 无 evidence → 拒写 | R12 |
| A12 | `lastCitedAt` 91 天前 → 标灰；134 天前 → 进「待你处理」并给两个出口 | R13 |
| A13 | `stale` 仍可检索，同分时排在后位 | R14 |
| A14 | 命中写 `cite`、未命中写 `miss`；一次 recall 记一次 | R16 |
| A15 | 主仓条目在子模块可见；子模块条目在主仓不可见；分支前缀单向 | R17 |
| A16 | `architecture` 写进 `_shared` → 拒写且 kind=`invalid-input` | R18 |
| A17 | 错误 cwd 打开面板 → 显示别名与推荐，不是「没有记忆」 | R19 |
| A18 | 决策类型点「开始」→ 拒并列出 open/done/dropped | R20 |
| A19 | 未确认草稿不在正式条目；确认后验证期 7 天，命中 3 次转 verified | R21 |
| A20 | 三档排序结果各不相同且与 count/sessions 一致 | R22 |
| A21 | 并发写同一文件 → 后到者 `conflict`，无半行 | R23/R27 |
| A22 | 含 `sk-` 密钥的捕获 → 拒写、审计首尾 6 字、给脱敏入口 | R24 |
| A23 | 0 引用 → 命中率 `—`；有 recall 无 cite → `0%` | R25/R28 |
| A24 | `apply:false` 时四种锚点结论皆出且无条目被改；`apply:true` 只把 stale/missing 降级，`unverifiable` 不动 | R26 |
| A25 | skill 服务不可用 → `resident.state = error`，顶栏 `—` 而不是 171 | R28/R2 |
| A26 | 账本三行之和 = 顶条 `residentTokens`；关掉一条置顶后两者同时下降 | R29 |
| A27 | 任一条目详情可见「来源 / 证据 / 引用计数 / 复核时间」四要素；缺一显示「未取证」而非空白 | R30 |
| A28 | 分支不匹配时库页给三种原因之一 + 改正按钮；父子未声明给「声明 parent」入口（需人确认） | R31 |
| A29 | 无到期 / 无锚点失效 / 无积压时节律页显示「这周不用管」，不出现填充卡 | R32 |
| A30 | 三个投递口写入后都回执「已投递 + 去工作台」，且全站不存在第二处可编辑列表 | R33 |
| A31 | 验证期超 7 天未达 3 次命中 → 退回 `should-fill` 且 `count`/`sessions` 保留；dismiss 后 30 天不再提示 | R34 |
| A32 | agent 调 `memory_write` 传 `origin=G1` → 拒收（kind=`invalid-input`）；人通道捕获后条目 `origin=G1`；agent 缺省写入为 G2 且无 evidence 被拒 | R35 |
| A33 | 一次 `memory_recall` 后 `recallLog` 出现一条：query / terms / 作用域 / t / 命中明细 / 注入合计齐全，且**不可编辑**（append-only） | R36 |
| A34 | `recallDetail` 的每条命中都带 `reason`（index/body/pinned/explicit）与 `score`；无 `reason` 的命中不出现（不许「凭空命中」） | R37 |
| A35 | 新写入条目缺 `as_of` 或 `observed_at` → 拒写 `invalid-input`；老条目在详情里显示 `temporal: inferred` 与兜底来源 | R38 |
| A36 | 以 `at = 过去时点` 检索：只返回 `as_of ≤ at` 且 `observed_at ≤ at`；被排除条目在 `whyNotRecalled` 里标 `temporal-filtered` 并指出是 `asOf` 还是 `observedAt` | R38/R39 |
| A37 | `whyNotRecalled` 四类原因齐全、每类给出改正动作；召回记录里 `cited` / `human` / `unobserved` 三态可区分 | R37/R39 |
| A38 | 详情页「彻底删除」：理由为空 → 确认键禁用且服务端拒；删除后文件消失、检索与置顶不再命中、事件流多一条 `delete`（带 id + 理由） | R25/R28 |
| A39 | 未归类条目可「归类 / 移动」：搬进 `work/<project>/<branch>/` 后 id 不变、`unscoped` 变 false、事件流多一条 `move`；搬 `_shared` 缺 knowledgeKind 被拒 | R31 |

---

## 二十、已落定的口径（QT 全部按推荐批准，2026-11）

本文不再保留「待确认」列表；下列值已生效，来源是 `confirmation.md` 的 QT1–QT15。

| 口径 | 落定值 | 落点 |
|---|---|---|
| 两层预算 | 常驻前缀总预算 1024 / 置顶段 256 | §12 |
| 三率是否进门禁 | **不进门禁**，只作观察目标（命中率 >60% / 确认率 >70% 记录在 `README.md §6`） | §13 |
| `missRate` | 不设目标，只展示 | §13 |
| 验证期出口 | 超 7 天未达 3 次 → 退回 `should-fill`（R34） | §11.5 |
| 维护 `apply` | 默认 `false`，`true` 才落盘；拆节永远只建议（R26） | §11.3 |
| 删除条目 | 默认只归档（R13 两个出口不变）；**人**可在详情页对单条「彻底删除」（必填理由、不可恢复、留事件） | §十八 |
| 数字写法 | 公式 + 本机实测括注（361 = 不含置顶的底价） | `README.md §3` |
| 路由计数 | 以 `bridge.ts` ROUTES 为准：v9 = 34，v10 = 48 | §8.1 |
| 三率/能力数的旧口径 | 以代码实测为准，注释与 README 待改 | — |
| 视图分支 | 删除是**物理出口**（删文件），不进状态机与流程图；撤销分支已补 | `flows/memory-lifecycle.mmd` |
| 四件套 | 不升级；UI 设计另行承接（`ui.md §0`） | — |
| 锚点降级 | `verifyAnchor({apply:true})` 保留自动降级，界面二次确认并列受影响条目 | §11.2 / `ui.md §7` |
| 采纳窗口 | 24h（会话内 `cite` 即 `cited`；24h 内无 `cite` → `unobserved`） | `state-machines.md §8` |
| `asOf` 未来 | 允许；检索按 `t` 过滤（R38） | §11.8 |
| 老数据兜底 | `created` 兜底 + `temporal: inferred`，由 `repairMeta` 逐步补齐 | §七 / `data-contract.md §2` |
| 召回保留 | 事件流永久 append-only；界面展示最近 **50** 次 | `ui.md §12` / `api.md §2.7` |

**唯一仍开放的**：本文件与代码的差异（`open-questions.md §3` 的实测项 + §4 的数字冲突）——
它们不是待拍板口径，是待验证事实。

---

## 二十一、置顶条目：唯一的「推送」通道

记忆库一直是**拉取**模型：`memory_recall` 由模型主动调用，命中才注入。
但有一类条目——「思考与回答一律使用中文」——它的价值恰恰在于**不依赖模型想起来去查**：
实测 promote 之后 11 个会话、3 次 recall，命中它的只有 2 次。靠检索生效的原则，等于没有生效。

所以 `pinned: true` 的个人域条目走另一条路：注册成 system prompt 段落，每个请求都在。
**这是推送，代价是每请求都付费，因此必须有硬预算。**

### 21.1 四条硬约束

1. **只放个人域**（默认）：工作域置顶按分支变化，塞进所有会话就是 `_shared` 老坑的重演
   （一个分支的架构结论套到另一个分支上就是错的）。要跨分支生效，写进个人域。
2. **预算 256，超了跳过整条**，不截断正文——半句话的原则比没有原则更危险；
   跳过的条数必须写进段落（静默丢弃会让人以为全都注入了）。
3. **排除 `rejected`，保留 `stale`**：被驳回的条目已不再被信任，注入它就是让模型照错的做；
   待复核不等于已证伪，拿掉一条仍在用的原则，代价比多付几十 token 大。
4. **单一注册点**：段落名 `memory-ops:pinned-rules` 全局只能注册一次（重名抛错）；
   排序值 10 = 「先知道你是谁(0) → 再知道必须守什么(10) → 最后才是能调什么(1000)」。
   名字与文案改动不进入模型可见文本，但会作废 KV cache，所以措辞固定。

### 21.2 按会话冻结（策略 A）

宿主同步求值段落 `text`，而 `store.scan()` 是 async，所以必须先缓存（`pinned-cache.ts`）：
同步读内存、异步刷新。每个会话在**第一次组装时快照一次**，之后本轮对话内不再变——
会话中途改置顶，新会话生效、老会话保持一致（避免 KV cache 作废，实测单次 20–57 万 tokens）。

**冷启动不能冻结空串**：进程刚起、首次 scan 未回来时 `text` 为空，此时若冻结空串，
该会话永远拿不到内容。所以只有「已经读到过快照」才允许冻结；未就绪时返回空串并继续后台读。

### 21.3 与总览的关系

置顶段自身的 token 估算并入 `residentTokens`（`bridge.ts` 的 `pinnedTokens`）。
报低了比不报更有害——那个数字是产品第一指标。