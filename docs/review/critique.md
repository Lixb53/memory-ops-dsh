# 独立评审原文 · v10 重构设计（critic / 只读）

> 报告原文，未删改。评审触发条件：**T2**（L 级产品设计定稿 + 变更影响分析 + 跨 PRD×流程图×验收一致性）。
> 评审期间产物被用户定调改动过（不实现 UI / 去视觉细节 / 新增 R35），报告已按改动后版本给出；
> 处置登记见 [`README.md`](README.md#处置登记)。**按规则只跑一轮，不二次复审。**

---

# 独立评审结论（只读）

> 行号基于我最后一次读取的文件快照。**注意：评审期间交付物被改动过**（`docs/product.md` 从 687 行变为 720 行，新增 §1.1/§1.2 与 R35/A32；`confirmation.md` 从 65 行变为 66 行，新增 S7；`check-docs.mjs` 的 R 校验从 34 扩到 35）。下列行号对应改动后的当前内容。

## 维度结论

- 规则可追溯：有缺陷（7 项，含 3 项高）
- 状态齐备：有缺陷（4 项）
- 角色权限：有缺陷（3 项，含 1 项高）
- 异常路径：有缺陷（6 项，含 2 项高）
- 确认单完整性：有缺陷（5 项，含 2 项高）

## 缺陷清单

### 一、规则可追溯

1. **高 · docs/product.md:344 / :666** · 新增 `R35`（G1 只属人）与 `A32`，突破锁定契约「R1–R34 / A1–A31」；同时 `:13`、`:303`「## 九、规则矩阵（R1–R34）」、`:305`「R29–R34」、`docs/README.md:84`、`refactor-v10.md:175`、`impact.md:15` 仍写 R1–R34，`check-docs.mjs:108-124` 却已静默放宽到 35。 · 建议：先退回确认单（`confirmation.md:18` S7 + `open-questions.md:33` Q17）的待确认态，未经批准不得改写锁定编号空间，也不得让自检脚本单独扩表。

2. **高 · docs/product.md:372-373 与 docs/flows/confidence-states.mmd:7-8**（内嵌块同源） · 图画「人驳回 / 锚点失效（R11）→ rejected」「30 天静默后可撤销 → hypothesis」，与 `product.md:320` R11（撤销落到 `reinforced` 0.7）、`:391`（锚点失效降 `stale`）、`:644` A10 三处冲突。 · 建议：图改为「锚点失效 → stale（R13/R14）」「撤销 → reinforced（R11）」，并在 `product.md §11.1` 与图源同步改一次（两处同时改，否则 check-docs 的块比对会双双漂移）。

3. **高 · 编号令牌一符多义（跨锁定契约）** ·
 - `S`：`confirmation.md:12-18` S1–S7 = 我自补规则；`refactor-v10.md:69-149` S1–S6 = 结构性变化；`product.md:283` 又用「S6 输入侧闭合」指 `missExpire`；
 - `Q`：`confirmation.md:26-36` Q1–Q11 与 `open-questions.md:17-33` Q1–Q17 同号不同义（例：confirmation Q4=验证期超期 vs open-questions Q4=361 写公式；confirmation Q8=能力数 vs open-questions Q8=验证期超期；confirmation Q11=verifyAnchor vs open-questions Q11=桥校验）；
 - `C`：`confirmation.md:44-51` C1–C8 = 冲突点；`impact.md:11-19` C1–C9 = 变更点。
 · 建议：三套前缀全部改名（如 SR/QT/CF 与 S/D/C 分离），并在 `open-questions.md:4` 重写「上游来源」计数（现写「S1–S6 / Q1–Q11 / C1–C8」，实际 S1–S7 / Q1–Q17）。

4. **中 · docs/flows/README.md:8-19 + 12 张 .mmd 全文** · R19（项目解析失败）、R25（单一实现）、R33（投递口只投递）、R35 在**任何流程图里都没有落点**；R33 恰是 v10 的主变化（`refactor-v10.md:69-81`），却无一张图覆盖投递/回执路径。 · 建议：补 `flows/deliver-and-receipt.mmd`（R33），或在 `flows/README.md` 显式登记「无图豁免 + 理由」，不能既无图又不声明。

5. **中 · docs/flows/miss-pipeline.mmd:2 vs flows/README.md:18** · 索引声明该图对应「R16/R21/R22/R34」，但图源规则头（`:2`）无 R34，R34 只以 `:45` 的无标号虚线出现；且**缺 dismiss 分支**（R34 的第二个出口在流程图中不存在）。 · 建议：图头补 R34，并为 dismiss 增加出口节点（接入 `dismissedUntil` 静默，`data-contract.md:128`）。

6. **中 · docs/impact.md:33 与 docs/product.md:666** · `impact.md` C7 写「需新增 A32」（指桥安全校验），而 `product.md` A32 实际是 G1 校验（R35）；同一编号两处不同内容。 · 建议：C7 的待补验收改为「待定编号，不预占 A32」。

7. **中 · docs/ui.md:1-289 全文** · R34 在界面契约里无落点：`ui.md` §2 待办表（`:51`）只给「确认·驳回·补库」，全文未出现 `dismiss` / 超期退回的交互与回执。规则表与验收有落点、界面无落点。 · 建议：在 `ui.md §2` 待补库段补「超期 → 退回 / dismiss（30 天静默）」的入口与回执，并回指 R34。

### 二、状态齐备

1. **中 · docs/ui.md:241 / :242** · 载态与错态的顶条都用 `—`（「载：顶条 `—`」「错：顶条 `—`」），而 R28/A25 把 `—` 定义为「算不出来」。载/错在同一位置同符号，第一指标位不可区分。 · 建议：为载态指定与 `—` 不同的占位语义（例如保留上一次读数并标注「刷新中」），并在 §8 写明区分判据。

2. **中 · docs/ui.md:241 vs docs/open-questions.md:25** · `ui.md` 已定义载态（骨架屏 + 顶条 `—`，标 🟡 待实现），`open-questions.md` Q9 仍写「加载态视觉未定义」；`product.md:592` 也照抄「未定义」。同一事实三处两种说法。 · 建议：Q9 改为「载态骨架已定义、实现待做」，`product.md §16.3` 同步。

3. **中 · docs/state-machines.md:92** · 未命中 `should-fill` 的触发写「累计次数越过阈值」，全文无该阈值（R21 只给 `7` 与 `hits>=3`）；`observing → should-fill` 不可判定。 · 建议：补常量或明确写「阈值待定（登记 Qn）」，不要留一个没有数值的「阈值」。

4. **低 · docs/ui.md:238** · 四态表表头为「状态 | v10 要求 | 状态」，两列同名，第三列实际是「实现状态」。 · 建议：改列名。

### 三、角色权限

1. **高 · docs/product.md:201 与 :401 / :404（同型问题见 requirements/core-design-extract/prd.md:80）** · 角色表写「维护作业**不能**…自动改状态」，但 §11.3 明写 `apply:true` 时 `verifyAnchor` 仅把 stale/missing **自动降级为 stale**、`promote` **按自动表推进**状态。谁有权改状态在两处相反。 · 建议：角色行改为「默认不改状态；`apply:true` 由人触发后可改，且范围受 R26/§11.3 限制」，与 `api.md:77-84`、`state-machines.md:128` 对齐。

2. **中 · docs/product.md:198** · 角色表 agent 行未纳入新增的 R35（「`memory_write` 传 `G1` 一律拒收」），只有 `api.md:134` 写了。主角色的「不能做什么」缺一条。 · 建议：补入 agent 行的「不能做什么」，或撤回 R35（见一·1）。

3. **低 · docs/manual.md:85-87** · 安装验证表仍是 v9 口径（4 表面 / 5 分区 / `routes: 34`），未标注「v9 基线」，`impact.md:51-58` 的待改清单也未列 `manual.md`。 · 建议：加「v9 现状」标注，并把 manual 补进影响表。

### 四、异常路径

1. **高 · docs/api.md:71 与 :102（`refactor-v10.md:158`、`impact.md:30` 为第三方口径）** · `missDelete` 在「2.4 未命中」写「删除未命中记录」，在「2.7 v10 新增」又写 `dismiss` 走 `missDelete` 的**软删**；`refactor-v10.md:158` 说它「从删除改为 dismiss，不删计数」。同一个动作三种语义，R34 的「不删计数」无法据此验收。 · 建议：把 v9 的硬删与 v10 的 dismiss 拆成两个明确动作（`missDelete` 保持删除、新增 `missDismiss`），或统一改写 2.4 并回指 R34。

2. **高 · docs/flows/memory-lifecycle.mmd:60 与 docs/product.md:373** · `undoReject`（R11 唯一的撤销出口）在生命周期图里没有回边：`H3 驳回 → S6` 之后没有任何「撤销 → reinforced」的边；而 confidence-states 图把撤销画成回到 `hypothesis`。撤销后落哪一态，图与规则相反。 · 建议：在 `memory-lifecycle.mmd` 增加 `rejected → reinforced（undoReject，R11）`，并与 `confidence-states.mmd:8` 同时改。

3. **中 · docs/flows/miss-pipeline.mmd:45** · 超期退回节点 `X1["退回 should-fill 并保留验证记录"]` 是终点，没有回到 `S6 should-fill` 或 `H1 补库清单` 的边 → 退回后流程断头。 · 建议：`X1 --> S6`（或 → H1），保证再进一次补库回路。

4. **中 · docs/flows/inbox-and-maintenance.mmd:48-49** · 「看过计划，决定执行」→ `S6`（批量删行）把维护 `apply` 落点错接到 INBOX 删行；「不执行」→ `H5` 成闭环，无「不写任何事件」的终点。 · 建议：执行边改为落到「写回/降级 + 写事件（R26）」，不执行边给终点。

5. **中 · docs/ui.md:287** · 「断网不适用：本地桥」把宿主桥不可达（端口不通、host 半体未起）这一真实失败面排除在异常路径之外；`api.md:19` 的 `io`/`unknown` 已有承载能力。 · 建议：改为「桥不可达 → `io|unknown` + 顶条 `—` + 重试」，不留「不适用」的豁免句。

6. **中 · docs/impact.md 全文（仅 :83 出现 apply）与 docs/flows/recall-and-pinned.mmd:48** · ① 题面要求 `apply` 语义在 product/ui/api/impact 四处一致，实际 `impact.md` 完全没有 `apply:false` 缺省语义陈述（product:335/407-409、api:77-84、ui:215、state-machines:128 一致，第四处缺失）；② 作用域不可见分支 `X1` 是终点，未接入 `whyNotVisible`（R31 的「必须给三种原因」在这里断头）。 · 建议：impact 增一行「C-维护：`apply` 缺省 false，UI 绑二次确认」；`X1 → why-not-visible.mmd`。

### 五、确认单完整性

1. **高 · requirements/core-design-extract/confirmation.md:8 与 docs/product.md:343-344 / :665-666** · 确认单 §一首句承诺「**不进 PRD 正文**，需你确认后才算规则」；但 S1 已成 `R34`（含验收 A31）、S7 已成 `R35`（含验收 A32），且正文未标「待确认」；`docs/README.md:84` 的规则维护约定也写「待定口径不写进正文」。 · 建议：把 R34/R35 在正文标「**待确认（S1/S7）**」并回指确认单，或把它们移出 §九/§十九，只留确认单。

2. **高 · confirmation.md:30（Q5）与 :13（S2）/ :36（Q11）** · Q5 的假设与推荐写「锚点失效**只出计划，人确认才落**」，S2 却已标「✅ 已核实（本轮修正）：`apply:true` 确实会自动降级」，Q11 又推荐「保留」。同一件事在同文件内两处结论相反。 · 建议：删掉或改写 Q5 的假设/推荐，与 S2/Q11 合并为一条。

3. **中 · confirmation.md:65** · §五写「我会把 **Q1–Q9** 的推荐值落进 PRD」，实际有 Q1–Q11（`:26-36`）。 · 建议：改为 Q1–Q11。

4. **中 · confirmation.md:44（C1）** · C1 断言「`docs/` 与 `design/` 目录**在仓库里不存在**」，而本交付正是 `docs/`；同一份锁定契约内事实自相矛盾（`prd.md:5` 也已引用 `docs/product.md`）。 · 建议：把 C1 标注为「已失效（docs/ 本轮补齐）」，保留 `design/brief.md` 那半条。

5. **中 · confirmation.md:27（Q2）** · 推荐「三率写入验收（A23 扩展）」，但 `product.md §十九`（`:635-666`）仍只有 A23 的 `—`/`0%` 判定，命中率 >60% / 确认率 >70% 未进入任何验收项（只在 `docs/README.md:75-76` 作为目标）。 · 建议：要么补 A33 一类验收（须先解一·1 的编号锁），要么把 Q2 改为「不写入验收」并说明。

### 附：数字口径核对（发现的不一致）

| 数字 | 出现处 | 结论 |
|---|---|---|
| 361 = 190+171「未含置顶」 | `docs/README.md:37`、`product.md:476`、`refactor-v10.md:20` | 与下一条冲突 |
| 「常驻 361 · **其中 256 可关**」 | `ui.md:59`、`product.md:503`、`refactor-v10.md:103` | **高 · 把置顶预算上限当成已注入量**；361 不含置顶，可关量应为「当前已注入的置顶 tokens」，通常不是 256 |
| 账单三行 171 / 190 / **≤256** | `product.md:491-493`、`ui.md:88-90`、`flows/bill-breakdown.mmd:7-9` | **高 · 与 A26（`product.md:660`「账本三行之和 = `residentTokens`」）自否**：171+190+256=617 ≠ 361；「tokens（本机）」列里放预算上限 |
| 286（索引层） | `README.md:38`、`product.md:456/479`、`flows/cost-layers.mmd:8` | 一致，未被冒充为每请求成本 |
| 1024 / 256 两层预算 | `README.md:37-39`、`data-contract.md:140-141`、`product.md:477-478` | 一致 |
| 34 / 39 路由 | `product.md:264/275`、`api.md:94/108`、`impact.md:28` | 一致；但 `architecture.md:12`、`:113`、`manual.md:87` 仍写 34 且未标 v9/v10 |
| 34 / 35 规则；31 / 32 验收 | `product.md:303` vs `:344`；`:665` vs `:666` | **高 · 锁定契约被突破**（见一·1） |
| 266 / 143 / 135 | `product.md:76`（143 ✅）、`architecture.md:141`（143）、`impact.md:84`（135）、`open-questions.md:32`（Q16 未定） | **中 · 143 被标「✅ 已落地」写成证据，同一交付里另有 135 且登记为未定** |
| 12 张图 / 8 内嵌块 / 「5 张」 | `README.md:58` 与 `:61`；`flows/` 实为 12 个 `.mmd`，`check-docs.mjs:70-74` 内嵌 8 块 | **中 · `docs/README.md:61`「5 张 mermaid 泳道图源文件」错**（应为 12 张源 / 8 块内嵌） |
| 40 字 / 46 | `product.md:312` R3「标题截到 40 字」 vs `data-contract.md:147` `TRUNCATE_CHARS = 46` | **低 · 两处截断口径无关联说明**，易被当成同一常量 |

### 附：越界表述（v9 现状写成 v10 已实现 / 引用不存在的载体）

- **中 · requirements/core-design-extract/prd.md:59** · 断言「`bridge.ts` 只有本地 Origin 校验」，与 `api.md:22`、`product.md:84`、`open-questions.md:27`（Q11「目前只有回环 + 方法 + 体限长」）相反——把未实现的安全校验写成已实现。
- **低 · docs/ui.md:285** · 「（原型里的角标就是示范）」：本轮不交付原型，引用了不存在的载体。
- **低 · docs/ui.md:251-254** · 取数表把 `bill` / `rhythm` / `evidence` 当现行请求写入，未标「v10 待实现」（`refactor-v10.md:173` 明确它们尚未落地）。
- **低 · docs/architecture.md:85-88** · 列了 `bill/evidence/visibility/rhythm` 四个 v10 模块，但 R34 的 `missExpire` 无模块落点；`:12/:113` 的「34 条」未注 v10 变 39。

## Keep（下轮不要破坏）

1. **`—` 与 `0` 的区分闭合**：`product.md:337` R28 + `:657` A23 + `api.md:106` + `data-contract.md:148` + `docs/README.md:76` 五处同口径，是全套文档里最扎实的一条。
2. **R 编号只在 `§九` 定义一次、别处只引用的写法**（`product.md:13`、`docs/README.md:84`），以及 `check-docs.mjs:108-124` 对「规则表 × 验收」的双向覆盖检查——扩表问题应靠收紧锁定，不是废掉这套机制。
3. **`apply` 语义在 product / api / state-machines / ui 四处的一致表述**（`product.md:335/407-409`、`api.md:83-84`、`state-machines.md:128`、`ui.md:215`）：叙事默认 false + 二次确认 + 拆节无 apply 通道，这条读法别动。
4. **`docs/ui.md §0` 的产品/UI 分工声明与 §12 评审清单**（`:12-25`、`:281-289`）：把「无权限 N/A」「断网」写成显式判定而非留白，方向正确（只需修正 `:287` 的「不适使用」措辞）。
5. **异常分类 7 类 kind 与 UI 按 kind 展示的约定**（`product.md:579-582`、`state-machines.md:132-142`）：`blocked` 必带 `masked`、`invalid-state` 要给合法路径，是本交付里可验收的少数硬规则。

## 总体结论：不可交付

（维度均分不掩盖失败维度：规则可追溯、角色权限、异常路径、确认单完整性四处存在**高**级缺陷，且「账本三行之和 ≠ 361」与「R35/A32 越界」会让 §十九 的 A26、A32 无法按锁定契约验收。）