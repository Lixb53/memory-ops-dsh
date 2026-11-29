# 组件 · 列表行 / 状态标记 / 证据链 / 可见性解释

> 三款共用的信息部件；只有排布与字阶随方向变化。代码：`pane-*.js` + `app.css`。

## 1. 列表行（`.row` + `.row-button`）

**为什么行内没有「编辑」**：全站不允许第二处可编辑列表（R33），行只能「选中 → 检视栏处理」。

```
[ 标题（A serif / B sans / C sans 600）        ] [tokens] [引用] [状态标记]   [动作列]
[ meta：作用域 · 来源 Gx · 复核时间 / 未命中计数 ]
```

- **anatomy**：`.row`（2 列：内容 + 动作列）→ `.row-button`（4 列：标题/meta 跨行 + 3 个读数格）+ `.rowacts`（行末动作）。
- **状态**：hover（tint）/ active（更深）/ focus-visible（内嵌 2px ring）/ selected（`aria-current="true"`：A/B/C 各自左侧色条 + tint）。
- **尺寸**：A 56 行高、B 34、C 30–54（两行式 + 列头），全部 ≥30 命中；行内动作 ≥30×44。
- **a11y**：`role="list"` 容器 + `role="listitem"` 行；选中态用 `aria-current`，不用 `aria-pressed`（不是开关）；选中后焦点回到新渲染的同一行（`MO.focusFirst`）。
- **禁忌**：卡片套卡片、`hover:scale`、每行都挂胶囊按钮、把读数做成无动作的 KPI。

## 2. 状态标记（`.sig`）

| 状态 | 文案 | 语义色 | 说明 |
|---|---|---|---|
| hypothesis / observed | 待确认 | `--warn` | 旁边必须有一句「凭什么」 |
| reinforced | 已强化 | `--ok` | 跨 ≥3 会话无反驳（R10） |
| confirmed | 已确认 | `--ok` | 人的板（R9） |
| rejected | 已驳回 | `--danger` | 30 天静默（R11） |
| stale | 待复核 | `--ink-3` | 仍可检索，降权 0.4（R14） |
| archived | 已归档 | `--ink-2` | 不删除（§十八） |
| 未命中超期 | 超期 | `--danger` | 两个出口：退回 / 不需要（R34） |

- 形态：1px currentColor 边框 + 12px 等宽字，**无填充底色**（暗底下也读得清）；不是 pill。
- **禁忌**：用 Emoji 当状态图标；把 `unobserved` 写成「没用到」（必须是「未观测到采纳」）。

## 3. 证据链（`.timeline`，R30）

- **anatomy**：`ol > li.event`（时间 / 谁 / 做了什么），只追加不可编辑。
- **四要素**（`.facts`）：来源 G1–G4 · 证据条数 · 30 天引用计数 · 复核时间；**缺一显示「未取证」**，不留空白（`m7` 0 引用 → 引用格写「未取证」；`m6` stale → 复核格写「未取证 · 91 天」）。
- **凭什么是待确认**：标记旁一句 `跨 2 个会话被引用，尚无反驳`。
- **禁忌**：可编辑；把计数来源藏进 tooltip 而不在时间线上写「哪个会话」。

## 4. 可见性解释（`.whyrow`，R31）— 库页空态

```
1 · 分支不匹配   条目在 work/sidecar，会话在 work/ledger，互不为前缀   [在 work/ledger 下新建] [移到 _shared]
2 · 父子未声明   work/ledger 没声明父项目                              [声明 parent]
3 · 未归类       1 条没落分支目录                                     [归到某分支]
```

- **判据顺序**：分支 > 父子 > 未归类（先给最可能的那条）；改正动作里 `_shared` / `parent` 是结构变更，必须人确认。
- **禁忌**：只写「没有记忆」；给「重新召回」按钮（召回是下一次请求的事，不是界面按钮）。

## 5. 随手记表单（`.capture`）

- **anatomy**：类型组 `.kindrow`（5 个 `.kindbtn`，`aria-pressed`）· `label[for=capText]` · `textarea.field` · 提交 `.btn-ink` + 提示 `.hint`。
- **闭环**：空输入 → 提示给**示例值**（「例如『周五前发版，先砍报表』」）；提交 → `disabled` + 「投递中」+ spinner → 420ms → 回执（撤销 30s + 去工作台）；`Enter` 提交时也走 `if (btn.disabled) return`；命中密钥模式 → `blocked`，提示脱敏后重投（R24）。
- **禁忌**：本地写库、弹 modal 管理、在投递口做第二处列表。

## 令牌映射（三款差异）

| 部件 | A | B | C |
|---|---|---|---|
| 行分隔 | 1px `--rule` 全行 | 1px `--rule`，每 4 行 `--rule-2` | 1px `--rule` + 竖分隔 1px |
| 标题字 | serif 16/24 600 | sans 14/20 | sans 15/22 600 |
| meta | 12/18 `--ink-3` | mono 11/16 `--ink-3` | 12/17 `--ink-3` |
| 读数 | mono 12 右对齐 | mono 11 右对齐成格 | mono 12 右对齐 + 竖线分栏 |
| 动作列 | 文字型 `.btn`/`.btn-ghost` | mono 小按钮 | 12px 文字，贴右 |
| 列头 | 无 | 无 | 有（`.colhead`，11px mono） |