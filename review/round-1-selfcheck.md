# round-1 自查与机检记录（三款界面候选）

> **这不是独立评审。**按角色规则，critic 只在 T1（用户明确要求评审）/ T2（M/L 定稿或交付终审）/ T3（C0 全过但某维度需第二双眼）时启动。
> 本轮是**三候选方向探索**，未定稿，故未启动 critic：**未经独立评审（按需 critic 未触发）**。
> 选定方向后的定稿轮，再按 T2 走一次只读 critic。

## 1. 机检（双 0）

```
$ pwsh -File tools/lint-anti-slop.ps1 prototype/
CLEAN  lint-anti-slop: 0 hits across 28 files      # exit 0

$ pwsh -File tools/assert-structure.ps1 prototype/var-a/index.html prototype/var-a/app.css
PASS  assert-structure: 0 violations (6 js, 1 css) # exit 0

$ pwsh -File tools/assert-structure.ps1 prototype/var-b/index.html prototype/var-b/app.css
PASS  assert-structure: 0 violations (6 js, 1 css) # exit 0

$ pwsh -File tools/assert-structure.ps1 prototype/var-c/index.html prototype/var-c/app.css
PASS  assert-structure: 0 violations (6 js, 1 css) # exit 0
```

> 说明：两个脚本都按「退出码 = 命中数」判读；上面是最后一次结构性编辑之后的复跑结果。
> `tools/lint-anti-slop.ps1` 会跳过 `\v\d+\` 目录，所以三款目录取名 `var-a/var-b/var-c`（不是 v1/v2/v3），否则会被静默排除。

## 2. 运行时自查（无浏览器时的替代，不能代替实测）

用最小 DOM 桩在 Node 里跑了每条渲染路径（`.tmp/sim-mo.cjs`，只验证「不抛错、不输出 undefined」）：

```
prototype/var-a -> resident=402 pins=1 drawerHTML=1040
  ok: 16 组合 + 10 动作 + 撤销 + 抽屉 + 三面 无异常
（var-b / var-c 同）
SIM CLEAN
```

覆盖：4 工作面 × 4 态 = 16 组合；10 个动作（确认/驳回/归类/退回/不需要/关置顶/武装/执行/建议/重试）；撤销；账本抽屉；库的三面。

## 3. lint 管不到的 4 项（方向卡前置防住）

| 项 | 结论 | 证据 |
|---|---|---|
| 字体身份策略 | A：标题宋体 / 数字等宽 / 正文黑体；B：拉丁与数字全等宽、中文回落黑体；C：黑体正文 + 等宽数字列头。三款各自声明，不是「随便一套 sans」 | `tokens.css --font-*`；`brief.md §3/§4/§5` 第 3 项 |
| 圆角节奏 | 三款统一 **0**（理由：纸不切角 / 仪表不切角 / 表格不切角）；唯一例外是 spinner 的 `border-radius: 50%`（形状语义，不是容器） | `tokens.css --r: 0px`；`app.css .spin` |
| 动效触发条件 | 只有三处：状态色切换、抽屉、spinner。**无入场动画、无滚动触发、无 hover 位移** | `app.css` 里 `transition` 只出现在交互类；无 `@keyframes` 除 `turn` |
| 模板化 hero | 顶条不是 hero：没有渐变、没有插图、没有居中大标题；它是一个「读数 + 一句判定 + 账本行」的功能块 | `index.html` 的结构 + `brief.md §3` 第 3 项 |

## 4. 方向卡 7 项自检

| 项 | A | B | C |
|---|---|---|---|
| 1 风格定位（单选） | 编辑感·纸面账本 | 暗黑中性·仪表 | 编辑感·瑞士报表 |
| 2 色彩策略 + focus 一次定死 | 纸/墨 + 绿 + 赭 + 暗红；ring `#1F4E79` | 石墨/纸白 + 琥珀；ring `#F4EAD2` | 近白/墨 + 靛蓝 + 朱红；ring `#22366B` |
| 3 字体层级 + 唯一最大字号 | T0 56 等宽（页内决策数） | T0 64 等宽琥珀 | T0 48 等宽 |
| 4 形状间距 | 0 圆角 / 4 基准 / 行 56 | 0 圆角 / 4 基准 / 行 34 + 4 行弱线 | 0 圆角 / 4 基准 / 行 30 + 列头 |
| 5 动效 + 降级 | 120/200ms；reduced → 0ms + 静态「刷新中」 | 90/160ms；同 | 100/160ms；同 |
| 6 响应式 | 1180 / 720 两档折叠 | 同 | 同 |
| 7 差异化 3 条 | 批注线 / 行末动作列 / 盖章回执 | 刻度尺账本行 / 读数成格 / 日志式回执 | 真表格列头 / 编号即状态 / 页脚回执 |

## 5. 自查四维（**自己给自己打的，不是 critic 评分**）

| 维度 | 分 | 依据 |
|---|---|---|
| 方向一致性 | 8 | 每款的 7 项在 `tokens.css` + `app.css` 有落点；无跨方向混用（B 里没有衬线，A 里没有刻度带） |
| 层级与信息传达 | 7 | T0 唯一且是数字（`MO.head()` 四处）；判定句 14–15 字；但「库」页把 T0 让给了表格（C）后，第一眼弱于 A |
| 执行完整度 | 7 | 四态 + 回执闭环 + 撤销 + 焦点回归 + 防重复提交都在；缺口：三个投递口未做、选中态键盘 ←/→ 未接、深色映射只做了 B |
| 原创性 | 8 | 9 条差异化声明都能在 CSS 找到对应规则；三款不是同一套换色（A 换字体身份与行结构、B 换读数组织、C 换中栏结构） |

**本轮自己抓到并修掉的两个 P1**（记录在此，避免下轮重复）：

1. **撤销是假动作**：capture 成功后回执说「撤销 30s」，但 `MO.undo` 对 capture 是空分支——撤销了却提示「已撤销」。已改为：投递真的进 `todo.flow`（INBOX 流转中），撤销按 id 移除。
2. **待办计数与 dismiss 不一致**：dismiss 掉的未命中仍计入中栏段号与 T0。已改为计数过滤 `dismissed`。

**仍然开着的 P2（不阻塞本轮）**：

- 顶条右侧「原型状态」下拉是验证工具，不属于产品（`brief.md H5`）。
- 三款的 DOM/状态机完全同源，只有 CSS 与标题不同——这是为了让三款可比；定稿后应删掉未选的运行分支，而不是留三套。
- `lib` 里没有 `axe`，对比度是按令牌值推算的（A 7.6 / B 5.7 / C 5.3），需 axe 复验。

## 6. 需实测（浏览器行为，本轮**没有**验证）

| # | 项 | 为什么必须实测 | 怎么测 |
|---|---|---|---|
| M1 | 1440×900 首屏不整体滚动（`ui.md §3`） | 依赖真实字形宽度与折行 | 打开三款各 4 页，量 `document.documentElement.scrollHeight` |
| M2 | 280–1440 无横向溢出 | 中栏 1fr + 长中文 + 等宽长串 | DevTools 280/720/1180/1440 四档 |
| M3 | focus ring 可见性与顺序 | 只在真实渲染里成立 | Tab 走一遍：skip → 4 tab → 行 → 动作 → 回执 |
| M4 | 回执获得焦点 + `aria-live` 播报 | 读屏行为 | VoiceOver / NVDA 各一遍 |
| M5 | 连点两次「投递」的真实写入次数 | v10 已知阻塞项（`ui.md §8`） | 接桥后在 `store/io.ts` 计数 |
| M6 | 对比度（尤其 B 的 `--ink-3` 11px、C 的 `--warn` 12px） | 小字号 + 暗底 | axe DevTools / Lighthouse |
| M7 | 三款在宿主 WebView2 里的字体回落 | 宋体在 Windows 上较细 | 在真实宿主里看 A 的标题 |

## 7. 下一步

1. 你选一款（或「A 主体 + B 刻度 + C 列头」）。
2. 锁方向卡 → 补三投递口 + 深色映射 → 按 T2 走一次只读 critic。
3. 接真实桥（`bill` / `evidence` / `whyNotVisible` / `rhythm` / `recallLog` 五条 v10 路由），把演示数据换成夹具快照。