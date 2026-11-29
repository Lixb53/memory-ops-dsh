# 变更影响分析 · v9 → v10 重构

> 对象：本次重构（[`refactor-v10.md`](refactor-v10.md)）。**代码尚未改动**——本表描述「若按设计实施，影响哪里」。
> 变更点编号用 **CH**（与 `confirmation.md` 的 CF、`refactor-v10.md` 的 S 分开）。
> 依据来源逐条标注；未调用 spec-kit converge / logicprobe（本机无该技能），
> 依据改为仓库内 `grep` + `check-docs.mjs` + 单测文件核对，见 §6。

## 1. 变更点清单

| # | 变更点 | 类型 | 依据 |
|---|---|---|---|
| CH1 | 工作面：5 分区 → 4 工作面 + 账本条（R33） | **修改** | `ui.md §2`、`refactor-v10.md S1` |
| CH2 | 3 个 v7 表面（会话 tab / 右侧捕获 / `/remember`）→ 投递口 | **修改（兼容性破坏）** | `register.ts`、`ui.md §1` |
| CH3 | 新增桥路由：`bill`/`evidence`/`whyNotVisible`/`rhythm`/`missExpire`/`missDismiss`/`recallLog`/`recallDetail`/`recallAdopt`/`whyNotRecalled`（34 → 44） | **新增** | `api.md §2.7` |
| CH4 | 未命中验证期出口（R34）：超期退回 `should-fill` + `missDismiss` 软删 | **修改（数据新增可选字段）** | `state-machines.md §3`、`data-contract.md §6` |
| CH5 | 规则矩阵 28 → 39 条（R29–R39；R34/R35 已按 SR1/SR7 批准生效） | **新增** | `product.md §九` |
| CH6 | 验收要点 25 → 37 条（A26–A37） | **新增** | `product.md §十九` |
| CH7 | 桥补 Content-Type / Origin 校验 | **新增（安全修复）** | `open-questions.md Q11` |
| CH8 | v7 组件与 `client/panes/*` 空模块删除（v10.2） | **删除** | `perf-report.md §3.3`、`ui.md §11` |
| CH9 | 第一性假设修订：消费者是 agent、**界面与录存以人为主**；新增 R35（G1 只属于人） | **修改 + 新增（兼容性破坏）** | `product.md §一`、`refactor-v10.md §二`、`tools.ts:174` |
| CH10 | **召回审计 + 双时间轴**（R36–R39）：`recall` 事件扩展、`adopt` 事件、条目必带 `as_of`/`observed_at`、检索按 `t` 过滤 | **新增 + 修改（兼容性破坏：写入参数变必填）** | `product.md §11.8`、`data-contract.md §2/§5`、`api.md §2.7` |

> CH8 是**计划中的删除**，不在本次文档交付范围；列在这里是因为文档承诺了最终形态。

## 2. 变更 × 影响 × 动作

| 变更点 | 受影响模块 | 受影响 API | 受影响数据表 | 受影响验收项 | 受影响测试用例 | 动作 | 影响类型 |
|---|---|---|---|---|---|---|---|
| CH1 | `client/v9/*`、`panel.ts`、`pane-nav.ts` | 无（读同一批路由） | 无 | A1/A2/A3/A6/A24 中与分区相关的部分 | `test/v9-view.test.mjs`（分区映射） | 改导航 + 映射 + 重跑量测 | 修改 |
| CH2 | `client/session-view.ts`、`capture-tab.ts`、`remember.ts` | `capture`（投递口统一调用） | 无 | **A30** | `test/wiring-ui.test.mjs` | 三表面降级为投递口；回执加深链 | 兼容性破坏 |
| CH3 | `actions/*`（新域）、`bridge.ts`、`client/api.ts` | +10 条 exact 路由（44） | 只读派生（不落新表） | **A26–A31、A33–A37** | 新增 `bill/evidence/visibility/rhythm/recall` 各 1 套 | 实现纯函数 + action + 路由 | 新增 |
| CH4 | `actions/misses.ts`、`store.ts`（misses 读写） | `missExpire`、`missDismiss`；`missDelete` 保留硬删 | `misses.json` +`dismissedUntil`（可选） | **A31** | `maintenance.test.ts` 验证期用例、`actions.test.ts` miss 用例 | 加出口分支 | 修改（向后兼容） |
| CH5 | `docs/product.md §九` | 无 | 无 | 全部（回指） | `docs/check-docs.mjs` | 文档 | 新增 |
| CH6 | `docs/product.md §十九` | 无 | 无 | A26–A37 | 同上 | 文档 | 新增 |
| CH7 | `bridge.ts` | 全部 44 条（统一前置校验） | 无 | 待定编号（**不预占 A32**，A32 已属 R35） | 新增 `test/bridge-security.test.mjs` | 校验收紧 + 单测 | 新增（安全） |
| CH8 | `client/panes/*`、`client/ui.ts`（v4 兼容） | 无 | 无 | — | `wiring-ui.test.mjs` 去掉对应断言 | 删代码（v10.2） | 删除 |
| CH9 | `tools.ts`（origin 校验）、`product.md §一` | `memory_write` 参数校验（`G1` 拒收） | 无 | **A32** | `test/host.test.mjs` | 收紧 G1 + 文档改述 | 兼容性破坏 |
| CH10 | `store.ts`（事件读写）、`actions/read.ts`（search）、`actions/*`（召回四路由）、`parse.ts`（frontmatter）、`client/api.ts` | `search` +`at`/`includeTemporalFiltered`；`recallLog`/`recallDetail`/`recallAdopt`/`whyNotRecalled`；`memory_write` +`as_of`/`observed_at` | `events.jsonl` 事件字段扩展（append-only）；frontmatter +`as_of`/`observed_at`/`temporal` | **A33–A37** | 新增 `test/recall.test.ts`、`test/temporal.test.ts`；`schema.test.ts` 加字段校验 | 事件 schema 扩展 + 检索加时点过滤 | 新增 + 兼容性破坏 |

**维护相关（跨 CH3/CH4）**：维护作业 `apply` 缺省 `false`、`apply:true` 才落盘、拆节永远只建议（R26）。
界面把 `apply` 绑在二次确认按钮上——这条语义在 `product.md §11.3`、`api.md §2.5`、`state-machines.md §5`、`ui.md §7` 四处一致。

## 3. 回归范围（按风险排序）

| 优先级 | 回归项 | 为什么 |
|---|---|---|
| P0 | 首屏不整体滚动 + T0 唯一 + 判定句 ≤20 字 | 导航与顶条都动了，最容易被破坏而无人发现 |
| P0 | 常驻前缀 = 三行之和（A26） | 账本引入新的加法，口径最容易分叉 |
| P0 | 时点过滤正确性（A36） | 过滤方向写反会让「历史回放」变成「全可见」或「全不可见」 |
| P0 | 作用域可见性（A15）+ 可见性解释（A28） | 解释器判错会把「读错」包装成「读不到」 |
| P1 | 召回留痕与采纳三态（A33/A34/A37） | 新事件 schema，边界多（无 cite / 人工标 / 窗口到期） |
| P1 | 未命中五态全路径（A19/A31） | 新增出口，边界多（超期 / dismiss / 再命中） |
| P1 | G1 / G2 通道（A11/A32） | 收紧 origin 校验后，人通道必须仍是 G1、agent 必须被拒 |
| P1 | 三投递口回执与撤销（A30） | 兼容性破坏点 |
| P2 | 节律三卡排序与空态（A29） | 新页面，空态最容易被填假内容 |
| P2 | 桥校验后旧客户端是否误伤 | 收紧校验可能拦掉自身请求 |

## 4. 需同步更新的文档

| 文档 | 改什么 | 状态 |
|---|---|---|
| 根 `README.md` | 「4 个表面 / 5 个分区」→「1 工作台 + 3 投递口」；`design/brief.md` 引用 → `docs/ui.md`；能力数 34 → 44；三率目标保持 | 待改（本次未动根 README） |
| `packages/dsh-plugin/perf-report.md` | v9 量测结论仍有效（§3.1 一次取齐），但需补 v10 新面板与召回视图的量测；`design/brief.md` 引用改指 `docs/ui.md` | 待改 |
| `packages/core/src/actions.ts` 头注释 | 「30 条能力」→ 以 `ROUTES` 实测为准 | 待改（代码注释） |
| 根 `README.md §信息架构` 的 286 | 标注「索引层体积，不是每请求成本」 | 待改 |
| `docs/manual.md` | 验证清单标注「v9 基线」，v10 目标另注 | 本轮已改 |
| `docs/` 自身 | 每次实施一项就划掉一项；未实施的不写「已实现」 | 持续 |

## 5. 影响类型汇总

| 类型 | 条目 |
|---|---|
| 新增 | CH3（10 路由）、CH5（11 规则）、CH6（12 验收）、CH7（安全校验）、CH10（召回审计 + 双时间轴） |
| 修改 | CH1（工作面）、CH4（未命中出口）、CH9（第一性假设与 G1 通道） |
| 删除 | CH8（v7 组件、v4 兼容组件） |
| 兼容性破坏 | CH2（三表面只投递）、CH9（agent 传 `G1` 被拒）、CH10（`as_of`/`observed_at` 写入变必填） |

**最不可逆的三项**：CH2（界面行为变化）、CH9（收紧写入通道）、CH10（新写入变必填）。
缓解：CH2 保旧入口 30 天（Q14）；CH9 可用「放开枚举」回退，但等于放弃 R35；
CH10 对老数据只兜底不拒绝，新写入强制——**回退需要同时回退数据契约**，代价最高。

## 6. 依据来源（不凭空推断）

**依据来源**：Q1–Q22 已按推荐落定（`open-questions.md §2`），其中 Q5（observed ≥2）与 Q18（should-fill ≥2 次且跨 ≥2 会话）为**已定值、常量未实现**，落在待办 T6；R34/R35 已按 SR1/SR7 批准，不再挂「待确认」。

| 结论 | 来源 |
|---|---|
| 4 表面 3 版本 | `client/register.ts` 的 `safe()` 注册点；`perf-report.md §六-2` |
| 34 条路由 | `bridge.ts:58` `ROUTES` 键数（脚本可数） |
| 维护是 v7 面板 | `client/panes/maintenance.ts` 头 + `perf-report.md §六-2` |
| 验证期只有一个出口 | `store.ts:383` 的 `hits >= 3`；`misses.ts` 无超期分支 |
| `missDelete` 目前是硬删 | `actions/misses.ts` `missDelete` → `store.deleteMiss` |
| 未命中字段 | `store/types.ts` `MissRecord` |
| 事件字段 | `store/types.ts` `MemoryEvent`（`at/session/kind/ids/query`） |
| 检索签名 | `actions/read.ts` `search({ query, project, cwd, branch, session, record })` |
| 测试已覆盖 apply 与 undoReject | `maintenance.test.ts:166/290/412/528`、`actions.test.ts:189-190` |
| 单测数 266 / 135 | 脚本 `grep -c`；与 `README.md` 的 143 不一致 → Q16 |

**未使用的工具（环境无此技能，如实说明）**：spec-kit converge、qa 回归范围、logicprobe 文档核验。
替代做法：`docs/check-docs.mjs`（链接 / 锚点 / 图源一致 / R 与验收覆盖 / 无视觉细节）+ 仓库 grep 行号。
这不等于独立评审：独立评审见 [`review/critique.md`](review/critique.md)。