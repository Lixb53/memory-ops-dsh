# 方向 E · 编目室 · 组件规格

> 契约文件。实现见 `prototype/var-e/`；令牌见 `design/tokens-e.json` 与 `prototype/var-e/tokens.css`。
> 所有组件只允许用语义令牌（`--fg` / `--surface` / `--line` / `--attention` …），不得写字面色值。
> 状态口径：default / hover / active / focus-visible / disabled / loading / error / empty。
> 通用规矩：focus 一律 `2px solid var(--ring)` + `offset 2px`（墨底控件用 `-2px` 内描，颜色与粗细不变）。

---

## 1. 抽屉标签 `.tab`（导航，`role="tab"`）

**Anatomy**：编号（`01`，等宽宋体 12）/ 名称（14 无衬线，weight 500）/ 件数（12）/ 墨条（2px 高，宽度 = 件数 × 6px）。

**尺寸**：竖排 ≥1080 时轨宽 148、每标签最小高 64；横向排（≤1080）最小高 52；≤560 压成 5 等分格子、只留名称。

**状态**

| 状态 | 表现 | 令牌 |
|---|---|---|
| default | 骨底、次级字、发丝底边 | `--surface` / `--fg-soft` / `--line` |
| hover | 洗色底、字转墨 | `--wash` / `--fg` |
| active | 更深洗色 | `--wash-2` |
| focus-visible | 2px 蓝环，内描（`offset -2px`，避免被相邻标签裁掉） | `--ring` |
| selected | 并入纸面（`margin-right:-1px` 吃掉分隔线）+ 左侧 3px 墨脊；墨条仍为朱 | `--surface-inset` / `--fg` / `--attention` |

**可访问性**：`role="tablist"` + `aria-label="工作抽屉"`；每个标签 `aria-controls` 指向真实 `role="tabpanel"`；roving tabindex（选中 `0`，其余 `-1`）；↑↓/←→/Home/End 切换并移动焦点；选中标签切换后面板 `hidden` 由脚本维护。

**禁忌**：不做胶囊底、不做圆角卡片；不把件数做成徽章圆点（那是别款的做法，也让「有几件」不可数）。

---

## 2. 卡边行 `.slip` + `.row-button`

**Anatomy**：编号（76px 列）/ 标题（1fr，宋体 17/1.45）/ 戳格列（84）+ 文字次数 / 元信息（层 · 体积，或按面换成体积 / 引用）/ 状态章 / 展开体。

**状态**：hover 洗色；active 更深；focus-visible 2px 蓝环内描；`aria-expanded="true"` 时行底换成卡纸色（`--surface-paper`），视觉上「已取出」。

**展开体 `.slip-body`**：白卡纸、顶 1px 强线、右上 14px 切角（唯一一处切角）、左内边距与编号列对齐（76px）。
内容 = 事实双列 `dl`（来源/域/层/体积/引用/最后盖章）+ 「凭什么」批注（左 2px 竖线）+ 动作组 + 翻面入口。

**可访问性**：行是 `button`（整行可点），`aria-controls` 指向展开体；展开后焦点留在行上（`preventScroll`），播报走 `aria-live`。

**禁忌**：行内不放多个可点目标（避免 button 套 button）；不画外框、不投影；不在行里塞进度条式装饰。

---

## 3. 状态章 `.seal`

**Anatomy**：`::before` 6px 方块（或 8px 圆孔）+ 文字。颜色只是辅助，文字永远在。

| 语义 | 文字 | 令牌 | 额外信号 |
|---|---|---|---|
| 待拍板 | 待拍板 | `--attention` | — |
| 已强化 | 已强化 | `--positive` | — |
| 已确认 | 已确认 | `--positive` | — |
| 待复核 | 待复核 | `--fg-meta` | **圆形打孔**（`border-radius:50%` + 底色 `--surface-hole`） |
| 已驳回 | 已驳回 | `--danger` | 标题**删除线** |
| 已撤架 | 已撤架 | `--fg-meta` | — |

**禁忌**：不做彩色胶囊；不靠颜色单独表意（每个状态都有文字 + 形状/删除线）。

---

## 4. 借阅戳格 `.stampgrid`

**Anatomy**：12 格（一格一月，近 12 个月），`data-on="1"` 填墨；右侧**始终**有文字读数「N 次 / 30 天」。
**语义**：图形表示分布，数字表示计数；两者不互相替代。最新一格不特殊着色（朱只留给「等你」）。
**可访问性**：图形 `aria-hidden="true"`，信息由旁侧文字承载（`role="list"` 之外的装饰性图形不加语义）。
**尺寸**：宽 84、格高 8、间隙 2；≤720 整列隐藏（文字读数移到元信息里）。
**禁忌**：不把戳格做成图表组件（不引坐标轴、不引 tooltip）；不用它替代表格数字。

---

## 5. 翻面 `.face` / `.face-back`

**行为**：正面 = 事实 + 凭什么 + 动作；背面 = 证据链（`ol.timeline`，只追加）+「为什么 agent 看不到」+ 翻回。
**触发**：显式按钮「翻到背面 · 证据 N 条」，**不是** hover、不是自动。
**焦点**：翻到背面后焦点移入 `#back-<id>`（`tabindex="-1"`）；翻回后焦点回到行。
**动效**：160ms 淡入（`face-in`，位移 2px）；`prefers-reduced-motion` → 0ms 直接出现。
**禁忌**：不做 3D 翻转（旋转动画易晕、且 reduced-motion 下无从降级）；背面不放主操作。

---

## 6. 控件

| 类 | 用途 | 底色 / 边 | 状态 |
|---|---|---|---|
| `.btn-ink` | 每屏唯一主操作 | 墨底纸字 | hover 转次级墨、active 回墨、disabled 半调（loading 用文案「投递中」+ 禁点） |
| `.btn` | 次要操作 | 透明 + 强线边 | hover 洗色 / active 更深 |
| `.btn-ghost` | 安静操作（清空、关闭置顶） | 无边框 | hover 洗色、字转墨 |
| `.btn-danger` | 驳回 / 撤架 | 危红字 + 危红边 | 不借主色 |
| `.kindbtn` | 类型选择（五个固定枚举） | 透明 + 弱线 | `aria-pressed="true"` 时墨底纸字 |
| `.textlink` | 行内链接 / 翻面 / 账页 | 无底、下划线 offset 3 | hover 转朱、active 转危 |
| `.faceswitch-btn` | 记忆三面 | 分段控件 | selected 墨底、focus 内描 |

**共同**：最小高 34、最小宽 64（ghost / textlink 例外，仍保证 24 高命中区）；圆角 2px；`transition 90ms`。
**禁忌**：hover 放大、渐变底、彩色阴影；按钮文案不得只说「确定」而不说对象。

---

## 7. 记一条表单 `#capForm`

**Anatomy**：类型组（`role="group"` + legend 标签）/ 卡面 `textarea`（宋体 17，min-height 96）/ 提示行 / 投递 + 清空 / 最近投递列表。
**状态**：空提交 → 提示转危色 + `aria-invalid="true"` + 焦点回输入框 + 示例值（「例如：周五前发版，先砍报表」）；
提交中 → 主按钮 `disabled` + 文案「投递中」；成功 → 回执条 + 焦点移入 + `aria-live` 播报 + 30s 撤销；
疑似密钥 → 拒写并留审计（R24）。
**防重复**：`disabled` 不拦 Enter；submit 处理首行 `if (btn.disabled) return;`。
**禁忌**：不用 placeholder 当标签；不在输入时就地重渲染（会打断中文输入法）。

---

## 8. 账页 `.ledger`（右侧抽屉）

**Anatomy**：标题（「账页 · 每请求 457」）/ 三行成本（框架 / descriptions / 置顶）/ 置顶逐条（行级唯一开关）/ 关闭。
**行为**：打开时焦点到关闭键；Esc 关闭；关闭后焦点回到触发键；`.scrim` 点击关闭；`aria-hidden` 与 `visibility` 同步，关闭态不可聚焦。
**动效**：240ms 位移；reduced-motion → 直接出现（`visibility` 立即切换）。
**禁忌**：不做模态卡片；不在账页里放编辑表单（只做「关」这一个写操作）。

---

## 9. 回执条 `.receipt`

**Anatomy**：一句话回执（时间/对象/后果）/ 撤销（30s 后禁用并改文案）/ 关闭。
**状态**：`hidden` 由脚本取消；出现时焦点移入容器（`tabindex="-1"`），焦点用 **3px 蓝脊** 标定（不画整圈，整圈在固定底栏上像页面边框）；
`aria-live="polite"` 常驻区域播报同一句话。
**禁忌**：不做 toast 浮层遮住刚操作的行；不把撤销做成无限期。

---

## 10. 空 / 载 / 错 块 `.block`

| 块 | 标题 | 必须包含 |
|---|---|---|
| empty | 例如「抽屉空着」 | 原因 + **下一步动作**（去记一条 / 看库健康） |
| loading | — | 静态「刷新中」文字 + 转圈；保留上次读数，不清空 |
| error | 例如「读不到，先别下判断」 | 原因（io）+ 「读不到 ≠ 没有」+ 重试 + 看账页 |

**禁忌**：只写「暂无数据」；错态把清单清空；空态不给出口。