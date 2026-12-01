# 接口契约

> 两个入口：**HTTP 桥**（给界面）与 **agent 工具**（给模型）。两者都调同一份 `core/actions.ts`（R25）——
> 桥不含业务逻辑，工具也不含。改能力时两条入口同时生效，改传输层时不要碰语义。

## 1. 桥的基本约束

| 项 | 约束 |
|---|---|
| 前缀 | `/api/dsh-memory-ops`（与包名对齐，避免与其他插件撞名） |
| 路由 | **每条能力一条 exact 路由**，不用宽 prefix；未知路径落到宿主 fallback，不会被静默吞成 200 |
| 方法 | 读也用 `POST`（参数在体里）；只有 `healthCheck` 用 `GET` |
| 围栏 | 只接受回环（`127.0.0.1` / `::1` / `::ffff:127.0.0.1` / `127.*`） |
| 体限长 | 2 MB（超出 → 500「请求体过大」） |
| 响应头 | `content-type: application/json; charset=utf-8`、`cache-control: no-store`、`nosniff`、`X-Frame-Options: DENY` |
| 状态码 | 成功 200；**业务失败（`ok:false`）→ 400**；异常 → 500；非回环 → 403；方法不符 → 405 |
| 安全边界 | **不提供任何执行命令的端点**（少一个写入口 = 少一个攻击面） |

**失败体**：`{ ok: false, error: string, kind?: ActionFailureKind, hint?: string, masked?: string }`。
`kind`/`hint`/`masked` 是**可选新增字段**，旧消费方只读 `ok`/`error` 依然可用（R27）。

> 已知缺口：桥目前**没有 Content-Type / Origin 校验**（只有回环 + 方法 + 体限长），
> 列为下一轮第一优先（[`open-questions.md` Q11](open-questions.md#2-已按推荐落定q1q22)）。

## 2. 路由表（48 条）

### 2.1 读（8）

| 路由 | 参数 | 说明 |
|---|---|---|
| `snapshot` | `project?` `domain?` `cwd?` `branch?` | 全量 + 作用域解析；`cwd` 给了就带 `resolution`（凭什么判定） |
| `overview` | 桥内部填 `skillDescriptions` / `skillsError` / `pinnedTokens` | KPI + 三段预算 + 三层 + 三率；`resident.state` 三态（R28） |
| `inbox` | `domain?` `state?` `kind?` | 记录流全量 + 吞吐统计 + 类型×状态矩阵 |
| `search` | `query`（必填）`project?` `cwd?` `branch?` `session?` `record?=true` `at?` `includeTemporalFiltered?` | 索引层 → 详情层；`record` 默认记账；**`at` = 查询时点（默认 now，R38）**；`includeTemporalFiltered` 返回被时间轴排除的条目（供解释用，不参与打分） |
| `detail` | `path`（必填） | 单条详情（正文 + frontmatter + 锚点）；`citeWeeks` = 近 8 周每周 cite 次数（末格最近 7 天，全 0 = 真没被引用，界面据此不画柱） |
| `misses` | `sort?='frequency'`（`frequency`/`recent`/`breadth`） | 五态流水线 + 统计；排序实现只有一处（R22） |
| `health` | 无 | 驳回静默 / 待复核 / 超行三项体检 |
| `index` | `domain?` | L0/L1 索引清单（`layer` 为 l0/l1 或路径以 `index.md` 结尾） |

### 2.2 记录流写（6）

| 路由 | 参数 | 语义 |
|---|---|---|
| `capture` | `content` `kind?='想法'` `domain?='personal'` `session?='plugin'` | 追加一行；隐私闸门命中 → 拒写 + `masked` |
| `captureBatch` | `text` `kind?` `domain?` `session?` | 按行批量捕获，返回 `accepted` / `blocked` / `total` |
| `updateInbox` | `domain?` `lineIndex` `patch` `session?` | 先读当前行拿类型再判状态合法性（R20） |
| `deleteInbox` | `domain?` `lineIndexes[]` `session?` | **从大行号往小删**（R23） |
| `batchInboxState` | `domain?` `lineIndexes[]` `state` `session?` | 批量流转；非法类型/状态要报清单 |
| `promoteInbox` | `domain?` `lineIndex` `target?` `session?` | 把一行流转成正式条目 |

### 2.3 记忆写（10）

| 路由 | 参数 | 语义 |
|---|---|---|
| `writeBody` | `path` `body` `session?` | 写正文，保留 frontmatter；过隐私闸门 |
| `setStatus` | `path` `status` `reason?` `session?` | 走**人表** `canHumanTransition`（R9）；`rejected` 必须给 reason |
| `confirm` | `path` `session?` | 等价 `setStatus(confirmed)` |
| `reject` | `path` `reason` `session?` | 记 `refuted_at` / `refuted_reason`；30 天静默（R11） |
| `undoReject` | `path` `session?` | **落到 `reinforced`（0.7）**，不是回到原态 |
| `archive` | `path` `reason?='到期退役'` `session?` | 移到 `archive/` |
| `keep` | `path` `session?` | 再留 90 天（重置最后引用时间） |
| `batchArchive` | `paths[]` `reason?='批量退役'` `session?` | 返回 `archived` 与 **`failed` 计数**（部分失败必须报出来） |
| `deleteEntry` | `path` `reason` | **彻底删除**：删文件本体，只留 `delete` 事件（id + 理由）；理由为空直接拒；不可恢复，不做批量 |
| `reclassifyEntry` | `path` `project?` `branch?` `knowledgeKind?` `reason?` | **归类 / 移动**：搬到 `work/<project>/<branch>/`（`project` 空 = `personal/`）；id 不变，留 `move` 事件；`_shared` 需 `knowledgeKind` |

### 2.4 未命中（4）

| 路由 | 参数 | 语义 |
|---|---|---|
| `missDraft` | `query` `type?='问题'` `session?` | 生成草稿（**不落正式条目**，R21） |
| `missConfirm` | `query` `content` `type?='问题'` `domain?='personal'` `session?` | 人确认草稿 → 落库 + 进 7 天验证期 |
| `missBatchDraft` | `queries[]` `type?` `session?` | 批量起草 |
| `missDelete` | `query` | **硬删**一条未命中记录（v9 语义保留；v10 起界面默认走 `missDismiss`） |

### 2.5 维护（5）

| 路由 | 参数 | 默认行为 → `apply:true` |
|---|---|---|
| `verifyAnchor` | `baseDir?=''` `apply?=false` `session?` | 只出报告 → 仅 stale/missing 降级为 stale（`unverifiable` 不动） |
| `compact` | `paths[]` `apply?=false` `session?` | 只出减重结果与拆节建议 → 写回减重结果（拆节仍只建议） |
| `review` | `days?=7` | 周复盘（纯读），**以行动项结尾** |
| `promote` | `apply?=false` `session?` | 只出候选 → 按自动表推进 |
| `repairMeta` | `apply?=false` `paths[]` `session?` | 只出待补清单 → 写回结构性字段 |

> **R26 的准确读法**：默认 `apply:false` 是**叙事默认**（点开就是报告）；
> 写盘必须显式 `apply:true`。界面上它绑在二次确认按钮，不是「永远不执行」。

### 2.6 其他与诊断（3）

| 路由 | 参数 | 说明 |
|---|---|---|
| `export` | `format?='markdown'` `domain?` | 导出 Markdown |
| `sessionMemory` | `query?` `project?` `sessionId?` `cwd?` | 会话侧记忆视图 |
| `healthCheck` | **GET** | `{ ok, root, routes: 34 }`（`routes` 是实时键数） |

### 2.7 v10 新增（14 条，34 → 48）

| 路由 | 参数 | 语义 | 写？ | 批次 |
|---|---|---|---|---|
| `bill` | `domain?` | 账本三行（框架 / skill / 置顶）+ 每行 30 天引用次数 + `closable` 标记 + `pinnedEntries` 逐条明细；三行之和 = `overview.kpi.residentTokens`（R29） | 只读 | v10.0 |
| `evidence` | `path` | 某条目的时间线（写入 / 引用 / 状态迁移 / 复核）+ 四要素齐备性（R30） | 只读 | v10.0 |
| `whyNotVisible` | `path?` `cwd?` `branch?` | 三条诊断（分支 / 父子 / 未归类）+ 改正动作描述（R31） | 只读 | v10.0 |
| `rhythm` | 无 | 本周 ≤3 件（到期 / 锚点 / 积压）+ 每件 `impact` 与 `costOfInaction`（R32） | 只读 | v10.0 |
| `missExpire` | `query?` `apply?=false` `session?` | 把超期未验证的 `verifying` 退回 `should-fill`（R34），保留验证记录 | 默认只读 | v10.0 |
| `missDismiss` | `query` `until?` | 软删：标 `dismissedUntil`（默认 30 天），**不删计数**（R34） | 写 | v10.0 |
| `recallLog` | `limit?=50` `session?` `since?` | 最近召回记录：query / 命中明细 / 注入合计 / 采纳分布（R36；默认 50 条，QT15） | 只读 | v10.1 |
| `recallDetail` | `at` `session` | 某次召回的逐条命中：`reason` / `score` / 注入量 / 采纳三态（R37） | 只读 | v10.1 |
| `recallAdopt` | `ids[]` `adopt: cited\|human` `used?` | 人手动标采纳（写 `adopt` 事件；`unobserved` 由系统窗口回填） | 写 | v10.1 |
| `whyNotRecalled` | `path?` `query?` `at?` | 四类原因（`not-matched` / `temporal-filtered` / `scope-filtered` / `state-excluded`）+ 改正动作（R39） | 只读 | v10.1 |
| `setPinned` | `path` `pinned?=true` `session?` | 账本的唯一开关：关闭 / 打开一条置顶；只改布尔字段，不刷新 `updated` | 写 | v10.1 |
| `declareParent` | `project` `parent` `apply?=false` `session?` | 在 `work/<project>/index.md` 声明 `parent`（结构变更，必须显式 `apply:true`） | 默认只读 | v10.1 |
| `deleteEntry` | `path` `reason` | 彻底删除一条记忆：`fsp.unlink` 文件 + 事件流写 `delete`；理由必填（空 → 拒），不可恢复，不做批量 | 写 | v10.2 |
| `reclassifyEntry` | `path` `project?` `branch?` `knowledgeKind?` `reason?` | 归类 / 移动：`atomicWrite` 到目标目录 + `unlink` 原文件 + 写 `move` 事件；id 由 frontmatter 固定，搬家不变 | 写 | v10.2 |

**兼容性**：旧 34 条路由名称、方法、参数**一律不变**；新增路由只读或需显式动作。`deleteEntry` 属破坏性写，只允许界面（人）调用。
`bill` / `evidence` / `whyNotVisible` / `recallLog` 若底层数据缺失（如旧库无 `last_cited`、无 `recall` 明细），
必须返回 `—` 与原因，不得返回 0（R28）。

**接口计数**：`healthCheck` 的 `routes` 字段返回实时键数（v9 = 34，v10 = 46）。

## 3. agent 工具

### 3.1 `memory_recall`

| 参数 | 必填 | 默认 | 说明 |
|---|---|---|---|
| `query` | ✅ | — | 检索词，可空格分隔多个 |
| `project` | — | 全部 | 限定 `work/<project>` |
| `limit` | — | 5 | 返回条数上限 |

**行为**：命中 → 返回条目路径 / 标题 / tokens / 片段，并 `appendEvent({kind:'cite'})`；
未命中 → `appendEvent({kind:'miss'})` 并入流水线。
输出 schema：`matched` / `total` / `text`（`text` 是给模型读的渲染块）。

### 3.2 `memory_write`

| 参数 | 必填 | 默认 | 说明 |
|---|---|---|---|
| `mode` | ✅ | — | `inbox`（速记进记录流）/ `entry`（落正式条目） |
| `content` | ✅ | — | 正文 |
| `title` | — | slug | `mode=entry` 时的标题 |
| `kind` | — | `想法` | inbox 类型（想法/计划/问题/待办/决策） |
| `domain` | — | `personal` | `personal` 或 `work/<project>` |
| `path` | — | 自动生成 | `mode=entry` 的相对路径 |
| `origin` | — | `G2` | `G1`–`G4` 闸门（R12）。**`G1` 只属于人**：agent 传 `G1` 一律拒收（R35） |
| `evidence` | — | — | **`G2`–`G4` 必填**，缺失即拒收 |

输出：`ok` / `blocked` / `path` / `message` / `masked`，`required: [ok, message]`。
被隐私闸门拦下时 `blocked: true` 并给 `masked`（模型可建议用户用脱敏版本重存）。

## 4. 客户端的三个数从哪来

界面**不自己算口径**（R25）：

| 界面读数 | 来源 |
|---|---|
| 常驻前缀 / 索引层 / 全库 | `overview.kpi.residentTokens` / `indexTokens` / `tokens` |
| 三率 | `overview.kpi.hitRate / confirmRate / expireRate`（`null` → 显示 `—`） |
| 待办三段 | `snapshot.queue`（待拍板 / 流转中 / 待补库）+ `misses` |
| 记忆条目数 | `snapshot.entries` **去掉 INBOX**（`*.INBOX` 是记录流那张表） |

`v9/view-model.ts` 是这些读数的唯一投影点（纯函数、可单测）；组件只负责画。