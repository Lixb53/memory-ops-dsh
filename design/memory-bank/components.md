# 组件规范 · 记忆库（1+3+6）

> 所有组件只引用语义 / 组件级令牌（见 `tokens.css`），禁止裸色值。状态覆盖：`default / hover / active / focus / disabled / loading / error`（列表类含 `empty`）。

---

## 1. Button 按钮

- **Anatomy**：容器（高度 `--btn-h`=32）+ 文本（`--fs-sm`）+ 可选前导图标。
- **Variants**：`primary`（信号青实心，主操作）、`default`（描边/抬升面）、`danger`（红字，破坏性；归档与彻底删除都用它，但**彻底删除必须再走确认框**）、`ghost`（无底，用于面包屑）。
- **Sizes**：`md` 32h（默认）、`sm` 26h（列表内联）。
- **States**：hover 换 `--interactive-hover`（primary）/`--border-default` 底（default）；`active` 下沉 1px；`focus-visible` 用统一 `--shadow-focus`；`disabled` 透明度 0.5 且 `cursor:not-allowed`；`loading` 保留全强度 + spinner，**不借用 disabled 降透明度**。
- **Token 映射**：`--interactive-primary / --on-primary / --btn-r / --btn-pad-x`。
- **A11y**：用原生 `<button>`；图标按钮必须 `aria-label`；命中区 ≥24×24（`--size-touch`）。
- **禁忌**：破坏性动作不得用 primary 色；不用 Emoji 当图标。

## 2. TierBadge 可信度徽章

- **Anatomy**：胶囊底（`--badge-h`=20）+ 文字。
- **Variants / 语义固定**：`fact`（事实，绿）、`principle`（原则，蓝）、`inference`（推断·待确认，琥珀）、`gray`（标灰/已归档）、`bad`（冲突/依据失效）。
- **States**：静态；**不得仅靠颜色**——文字必须写出层级。
- **Token 映射**：`--tier-*-fg / --tier-*-soft / --badge-r`。
- **A11y**：颜色对比已在方向卡自测（8.4–10.8:1）；徽章语义可由读屏读出文字。
- **禁忌**：不把多条状态压成「简单三态」丢失爬升信息。

## 3. CostLedger 常驻成本账本（核心组件）

- **Anatomy**：① 汇总行（每请求 token 大数字 + **堆叠条**分段 + 图例）② 明细行集（色点 + 名称 + 条形 + token + 「关」按钮）③ 展开/收起。
- **堆叠条**：段色固定 `cost.index(青) / resident(蓝) / rules(绿) / reclaim(琥珀)`；段宽 = 各段 token 占比。
- **States**：行 `open`（可关）/ `off`（已关：`opacity .45` + 删除线 + 按钮变「开」）；关闭后**总成本与堆叠条即时重算**。
- **交互**：关一行 → 条形收缩（`--motion-slow`），省下 token 浮出；`scroll-ledger` 从 KPI 定位到账本。
- **Token 映射**：`--ledger-bar-h / --cost-*`。
- **A11y**：「关」按钮 `aria-label="关闭 <行名>"`；堆叠条 `role="img"` + `aria-label="成本构成"`；行高 ≥32。
- **禁忌**：不开放自由配置（只展示与建议）；不做可编辑的每行预算。

## 4. KPI Card 指标卡

- **Anatomy**：标签（11px）+ 大数字（等宽 20px）+ 副注 + 角标微图（环/趋势/迷你柱）。
- **States**：静态；数字缺失时显示「算不出来」而非 0。
- **Token**：`--fs-xl / --font-mono / --bg-panel / --r-lg`。
- **A11y**：微图 `aria-hidden`，数值以文本呈现；不单靠颜色传达。

## 5. MemoryRow 记忆行（内容面）

- **Anatomy**：层级色点 + 标题 + 元信息（层级徽章 / 状态徽章 / 域 / 引用次数）+ 体积条 + token。
- **States**：hover 抬升面；selected（详情时）左青描边；空列表 → 空态组件。
- **交互**：整行可点（`<button class="li">`）→ 打开详情；键盘 Tab 可达。
- **Token**：`--tier-*-dot / --tinybar`。
- **A11y**：整行是按钮，Enter/Space 可触发；标题即 accessible name。

## 6. TreemapBlock 成本树图块

- **Anatomy**：矩形块（`--treemap-r`）+ 域/分组名 + `token · N 条` + 引用热度角标。
- **编码**：**面积 ∝ token 量**；**颜色 ∝ 引用热度**（冷浅→热深青）。
- **States**：hover 提亮；点击 → 筛选该域并切内容面。
- **A11y**：每块 `role="button"` + 完整 `title`/`aria-label`（域、token、引用数）；同时提供图例「冷→热」。
- **禁忌**：不引入第二套「事实」；热图只表达被引用，不表达「没用到」（未观测 ≠ 没用到）。

## 7. EvidenceTimeline 证据链

- **Anatomy**：竖向时间线（rail + 圆点 + 事件）+ 行动者徽章（人/agent/系统）+ 时间 + 备注。
- **规则**：**只能追加、不可编辑**；每条标清「谁做的」与「计数来源（哪些会话）」。
- **States**：只读；最后一条无 rail。
- **A11y**：有序列表语义；行动者用文字徽章，不只颜色。

## 8. DualTimeAxis 双时间轴

- **Anatomy**：两条轨道——「事实时间（何时成立）」「得知时间（何时得知）」；区间条 + 今天标记。
- **语义**：检索默认只返回「事实已成立且已得知」的条目；今天标记为绿色。
- **States**：静态；不可见时诊断卡给出四类原因之一。
- **A11y**：两条轨道都有文字标签与日期；颜色之外以位置+文字说明。

## 9. SegmentedToggle 三段切换

- **Anatomy**：`内容面 / 成本面 / 对照`。
- **States**：`aria-selected`/`role="tab"`；选中换 `--bg-panel` + 阴影；键盘左右切换。
- **Token**：`--r-md / --shadow-sm`。

## 10. EmptyState 空态

- **规则**：**任何「空」都要能解释**并给下一步；「算不出来」≠ `0`；节律无待办写「这周不用管」，不凑数。
- **Anatomy**：一句真话 + 一个可执行动作。
- **A11y**：`role="status"` 播报。

---

## 组件 × 状态矩阵（摘要）

| 组件 | default | hover | focus | disabled | loading | error | empty |
|---|---|---|---|---|---|---|---|
| Button | ✓ | ✓ | ✓ | ✓ | ✓ | — | — |
| CostLedger 行 | ✓ | ✓ | ✓ | off | — | — | ✓ |
| MemoryRow | ✓ | ✓ | ✓ | — | — | — | ✓ |
| TreemapBlock | ✓ | ✓ | ✓ | — | — | — | ✓ |
| SegmentedToggle | ✓ | ✓ | ✓ | — | — | — | — |
| EvidenceTimeline | 只读 | — | — | — | — | — | — |

> 组件的错误/空态文案必须含「下一步动作 + 示例」。当前原型为静态示例数据，错误态在真实接入时补。
