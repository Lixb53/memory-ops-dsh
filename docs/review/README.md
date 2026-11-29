# 独立评审记录

> 本目录只放**独立评审**的原始报告，不放主代理自评（自评见 `check-docs.mjs` 的机器输出）。
> 规则：critic 只在 T1/T2/T3 命中时启动，**恰好一次**；返工后不复审，主代理按问题清单自查 + 重跑 C0。

## 本轮（v10 重构设计）

| 项 | 内容 |
|---|---|
| 触发条件 | **T2**：L 级产品设计定稿 + 变更影响分析（[`impact.md`](../impact.md)）+ 跨 PRD×流程图×验收一致性 |
| 输入 | 改动文件清单 + 锁定契约（`product.md §九 R1–R35` / `§十九 A1–A32` / `confirmation.md` 三节）+ 评审维度与输出格式；**不含**主代理自评、辩护、聊天摘要 |
| 冻结 | ⚠️ **流程失误**：评审期间用户追加了三条定调（不实现 UI / 去视觉细节 / R35），产物未冻结。报告已按改动后版本给出；R35/A32 的「越界」问题因此成立，处置见下 |
| 报告 | [`critique.md`](critique.md)（原文，未删改） |
| 复审 | **不二次复审**（规则：只跑一轮）。本轮新增功能（召回审计 R36–R39 + 双时间轴）在报告之后加入，**未经评审**——这一条必须如实写进交付说明 |

## 处置登记（逐条）

| critic 问题 | 处置 | 落点 |
|---|---|---|
| 一·1 高 R35/A32 越界锁定契约 | **改**：R34/R35 与 A31/A32 标「待确认（SR1/SR7）」；标题与全部引用统一为 R1–R39；脚本规则数随文档同步（不是单独放宽） | `product.md §九/§十九`、`confirmation.md` |
| 二·2 高 confidence 图与 R11/§11.2/A10 冲突 | **改**：撤销 → `reinforced`；锚点失效 → `stale`；product 内嵌与 `flows/confidence-states.mmd` 同步 | `product.md §11.1`、`flows/confidence-states.mmd` |
| 一·3 高 S/Q/C 一符多义 | **改**：确认单改 **SR / QT / CF**；impact 改 **CH**；open-questions 保留 **Q** 并在顶部声明约定 | `confirmation.md`、`impact.md`、`open-questions.md` |
| 一·4 中 R19/R25/R33/R35 无图 | **改**：新增 `flows/deliver-and-receipt.mmd`（R33）；`flows/README.md` 增「无图豁免」表（R19/R25/R35 + 理由） | `flows/README.md`、`flows/deliver-and-receipt.mmd` |
| 一·5 中 miss-pipeline 缺 R34/dismiss | **改**：图头补 R34；新增 `D1` dismiss 节点与静默回边；`X1 → S6` | `flows/miss-pipeline.mmd` |
| 一·6 中 impact C7 预占 A32 | **改**：「待定编号（不预占 A32）」 | `impact.md §2` |
| 一·7 中 R34 在 ui 无落点 | **改**：§1 投递口规矩 + §2 待补库段「超期退回 / dismiss」入口与回执，回指 R34 | `ui.md §1/§2` |
| 二·1 中 载/错同用 `—` | **改**：载态保留上次读数 + 标「刷新中」，并给出区分判据 | `ui.md §8`、`product.md §16.3` |
| 二·2 中 载态三处两种说法 | **改**：Q9 改为「骨架已定义、实现待做」；§16.3 同步 | `open-questions.md Q9`、`product.md §16.3` |
| 二·3 中 should-fill 阈值无值 | **改**：写明「阈值待定（Q18）」，并登记 Q18 与推荐值 | `state-machines.md §3`、`open-questions.md Q18` |
| 二·4 低 四态表列名重复 | **改** | `ui.md §8` |
| 三·1 高 维护作业「不能改状态」与 apply 矛盾 | **改**：角色行改为「默认不改；`apply:true` 被人触发后可改，范围受 R26/§11.3 限制」 | `product.md §五` |
| 三·2 中 agent 行缺 R35 | **改**：agent「不能做什么」补「写 `origin=G1`」 | `product.md §五` |
| 三·3 低 manual 仍 v9 口径、impact 未列 manual | **改**：manual 标「v9 基线 + v10 未实现」；impact §4 补 manual 行 | `manual.md`、`impact.md §4` |
| 四·1 高 missDelete 三语义 | **改**：`missDelete` 保留硬删；新增 **`missDismiss`**（软删）；api 2.4/2.7、refactor S6、impact CH3/CH4 统一 | `api.md`、`refactor-v10.md`、`impact.md` |
| 四·2 高 undoReject 无回边 | **改**：lifecycle 增 `驳回 → rejected → 撤销 → reinforced → 记账` 回边 | `flows/memory-lifecycle.mmd` |
| 四·3 中 X1 断头 | **改**：`X1 → S6`（再进一次补库） | `flows/miss-pipeline.mmd` |
| 四·4 中 维护执行边错接 INBOX 删行 | **改**：`M1`（apply 落盘 + 写事件）/ `E1`（不执行：不写事件）/ `E2`（证据链可见） | `flows/inbox-and-maintenance.mmd` |
| 四·5 中「断网不适用」豁免 | **改**：改「桥不可达 → `io`/`unknown` + 顶条 `—` + 重试」 | `ui.md §13` |
| 四·6 中 impact 缺 apply 语义 + recall X1 断头 | **改**：impact 增「维护相关」段；recall `X1` 接 `why-not-visible` | `impact.md §2`、`flows/recall-and-pinned.mmd` |
| 五·1 高 S1/S7 进正文未标待确认 | **改**：R34/R35、A31/A32 均标「待确认（SR1/SR7）」 | `product.md §九/§十九` |
| 五·2 高 QT5 与 SR2/QT11 矛盾 | **改**：QT5 改写为「默认只出报告，`apply:true` 才降级」，与 SR2/QT11 合并表述 | `confirmation.md` |
| 五·3 中 确认单 §五 写 QT1–QT9 | **改**：QT1–QT15 | `confirmation.md §五` |
| 五·4 中 CF1「docs/ 不存在」自相矛盾 | **改**：标「已失效（docs/ 本轮补齐）」，保留 `design/brief.md` 半条 | `confirmation.md CF1` |
| 五·5 中 QT2 推荐写验收但无验收项 | **改**：QT2 改为「暂不写入验收（只作观察目标）」 | `confirmation.md` |
| 数字附：361/256 混用、账单三行 ≠ 361 | **改**：账单三行 = 171 + 190 + **当前置顶 96**（示例）= 457；361 明确为「不含置顶的底价」；A26 表述随之成立 | `product.md §12.5`、`ui.md §3/§4`、`refactor-v10.md`、`flows/bill-breakdown.mmd` |
| 数字附：143 vs 135 | **改**：§2.1 与 architecture 改 135 并标 Q16，删掉「143 ✅」 | `product.md §2.1`、`architecture.md §5` |
| 数字附：「5 张图」错 | **改**：改「12 张源 / 8 块内嵌」（现 15 张源 / 10 块内嵌） | `README.md §4` |
| 数字附：40 vs 46 截断 | **改**：R3 注明 40 与 `TRUNCATE_CHARS=46` 不是同一常量 | `product.md R3`、`data-contract.md §7` |
| 越界附：prd.md 说 bridge 有 Origin 校验 | **改**：改为「只有回环 + 方法 + 体限长；Origin/Content-Type 未实现」 | `requirements/.../prd.md` |
| 越界附：ui 引用不存在的原型 | **改**：删「原型角标」表述，改为「UI 设计交付物须保留规则标注位」 | `ui.md §13` |
| 越界附：ui 取数表把 v10 路由当现行 | **改**：标注「v10 待实现」 | `ui.md §9` |
| 越界附：architecture 34 未注 39、missExpire 无模块 | **改**：34（v9）/ 39（v10）并注明；`actions/misses.ts`（v10 扩展）登记 `missExpire` | `architecture.md §2/§3` |

## 本轮之后新增、未经评审的部分（如实登记）

| 新增 | 依据 | 未经评审的事实 |
|---|---|---|
| R36–R39 + A33–A37（召回审计 / 双时间轴） | 用户定调：召回留痕、asOf+observedAt、时点过滤解释 | 报告之后加入，**未复审**；已用 `check-docs.mjs` 校验覆盖，不等于独立评审 |
| 新图 `recall-audit.mmd` / `temporal-visibility.mmd` / `deliver-and-receipt.mmd` | 同上 + critic 一·4 | 结构自检通过，解析级校验未跑（沙箱禁 npm） |
| `missDismiss` 拆分、`as_of`/`observed_at` 必填 | critic 四·1 + 用户定调 | 同上 |

**结论**：critic 给出的高优先项全部处置；新增功能未经独立评审。
若需要，请明确要求第二轮（对账模式，只查上轮问题 + 本轮新增），否则按规则不启动。

## 批准后的状态变更（2026-11，用户回「都按推荐」）

| 变更 | 依据 | 落点 |
|---|---|---|
| R34 / R35 **转正**（去掉「待确认（SR1/SR7）」） | 确认单 SR1 / SR7 获批准 | `product.md §九/§十九`、`confirmation.md` 顶部 |
| Q1–Q22 全部落定，`open-questions.md` 改为「已决 + 待办」形态 | 「都按推荐」 | `open-questions.md` 全文 |
| 采纳窗口 24h、召回保留 50 次、`asOf` 允许未来、老数据 `created` 兜底 | QT12–QT15 | `state-machines.md §8`、`data-contract.md §2/§5`、`api.md`、`ui.md §12` |
| observed 阈值 = 跨会话 ≥2；should-fill = 同 query ≥2 次且跨 ≥2 会话（**常量未实现**） | Q5 / Q18 | `product.md §11.4`、`state-machines.md §1.3/§3`、`flows/miss-pipeline.mmd` |
| 不做删除条目（只归档） | Q6 | `product.md §十八` |

**这不改变「只跑一轮」的结论**：批准是需求方决策，不是新的设计评审；实现待办（T6/T7 等）仍在 `open-questions.md §3`。