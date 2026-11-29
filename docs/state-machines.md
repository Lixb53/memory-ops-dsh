# 状态机

> 本文只写**判定规则**。为什么这样设计见 [`product.md §三/§九/§十一`](product.md#九规则矩阵r1r35)；
> 图源在 [`flows/`](flows/)。

## 1. 可信度状态机

### 1.1 七态与置信基线（R7）

| 状态 | 含义 | 基线 |
|---|---|---|
| `hypothesis` | 系统猜的，待验证 | 0.3 |
| `observed` | 跨会话重复出现 | 0.5 |
| `reinforced` | 反复出现且无反驳 | 0.7 |
| `confirmed` | **人拍的板** | 0.9 |
| `rejected` | 人驳回 | 0 |
| `stale` | 锚点失效 / 90 天未命中，待复核 | 0.4 |
| `archived` | 退役 | 0 |

界面徽标与 stepper 只读这张表，不另算。

### 1.2 两张迁移表（必须分开，R8/R9）

**自动表** `STATE_TRANSITIONS`（系统能不能自己升上去）：

| 从 | 可到 |
|---|---|
| hypothesis | observed · rejected · stale · archived |
| observed | reinforced · rejected · stale · archived |
| reinforced | confirmed · rejected · stale · archived |
| confirmed | rejected · stale · archived |
| rejected | hypothesis · observed · reinforced · confirmed |
| stale | confirmed · rejected · archived |
| archived | confirmed · stale |

**人表** `HUMAN_STATE_TRANSITIONS`（人能不能用）：与自动表只差一处——人可对 `hypothesis` / `observed`
**直接** `confirmed`，并可显式推进 `hypothesis → observed`、`observed → reinforced`。
反向限制：`confirmed` 不能降回 `hypothesis`（伪造历史）；撤销驳回走 `undoReject`，
**落到 `reinforced`（0.7）**——它不是「回到原态」，原态已被驳回这件事改变过。

**为什么分开**：中间态（observed / reinforced）的意义是「没人看的时候系统凭什么相信它」。
人亲自看过并说「这条是对的」，再要求它先被机器升两级，就是把人的判断力排在计数器后面。
混用过的后果见 [`product.md §17.3`](product.md#十七事故记录)。

**兜底**：非枚举状态（老数据的 `active`）在 `canHumanTransition` 里先按自动表放行，
修补作业会纠正，但窗口期内不许让按钮点不动。

状态迁移图见 [`flows/confidence-states.mmd`](flows/confidence-states.mmd)（product.md §十一 内嵌同一份）。

### 1.3 自动爬升的边界（R8/R10）

1. 起点只允许 `hypothesis` / `observed`（`AUTO_PROMOTABLE_STATES`）；
2. 必须**来自不同会话**（`REINFORCE_MIN_SESSIONS = 3`；同会话问三次不算）；
3. 永不跳级；
4. `confirmed` 是人的板，任何自动逻辑不许往回改。

**Q5 已落定**：observed 的判据 = **同一条被 ≥2 个不同会话引用**；代码目前只有 reinforced 的常量 3，
observed 阈值缺失属实现待办（T6）。在补上 `OBSERVE_MIN_SESSIONS = 2` 之前，observed 只能由人显式推进或维护计划推进。

### 1.4 「待你处理」队列（R15）

`needsDecision` 为真即进队列，四类同列：`hypothesis` · `observed` · **静默期内**（<30 天）的 `rejected` · `stale`。
`confirmed` 与 `archived` 永不进队列。

## 2. INBOX 状态机（按类型分）

| 类型 | 合法状态 | 理由 |
|---|---|---|
| 待办 | open → todo → done / dropped | 「开始做」是真实动作 |
| 计划 | open → todo → done / dropped | 计划有执行期 |
| 问题 | open → todo → done / dropped | 排查有过程，可标「在查」 |
| 决策 | open → done / dropped | 定了就是定了，没有「进行中」 |
| 想法 | open → done / dropped | 想法只有采纳/搁置 |

**早先五种类型共用四态**，于是记一条「决策」也会出现「开始」按钮；点了之后系统没记录任何新事实，
只是把标签从 open 换成 todo——那个状态不承载信息，纯粹是借来的待办模板。

**拒绝时要给出该类型支持的状态列表**，而不是只报「非法」：`updateInbox` 先读当前行拿类型再判断，
不信任调用方传的 patch（patch 可能只带 state）。

**非法类型的处理**：`statesOfKind` 退回全集（不遮住数据问题，由界面另行标红）。

## 3. 未命中流水线（R16/R21/R22）

```
observing → should-fill → drafting → verifying（7 天）→ verified
```

| 状态 | 触发 | 出口 |
|---|---|---|
| observing | 首次未命中 | 同 query 再被问 → should-fill |
| should-fill | 同 query ≥2 次且跨 ≥2 会话（Q18 已落定；常量待实现 T6） | 人决定补 → drafting；不补 → 保留计数 |
| drafting | 生成草稿（**不落正式条目**） | 人确认 → 落库 + 进验证期 |
| verifying | 落库后 7 天观察窗 | 期内命中 ≥3 → verified；**超期未达 3 → 退回 should-fill（R34）** |
| verified | 不再提示 | — |

- 草稿**必须人确认**才落库（自动写库 = 无法审计的臆想）。
- 剩余天数 = `7 − 已过天数`，起点优先 `verifyAt`，退回 `stateAt / lastAt / at`。
- **v10 补上了出口（R34 · Q8）**：超期未达 3 次命中 → `missExpire` 退回 `should-fill`，
  保留 `count` / `sessions` / 验证记录；用户判断「不需要」走 `dismiss`（30 天静默，不删计数，与 R11 同构）。
  此前代码只有 `hits >= 3` 一个出口，长期没人补的 query 会永远停在 `verifying`。

泳道图：[`flows/miss-pipeline.mmd`](flows/miss-pipeline.mmd)。

## 4. 到期分级（R13）

`expiryOf` 按「最后引用时间」判定，字段链 **`last_cited` → `updated` → `created`**：

| 级别 | 条件 | 界面 | 动作 |
|---|---|---|---|
| `fresh` | < 90 天 | 正常 | — |
| `stale` | ≥ 90 天 | 标灰 | 降权 0.4，仍可检索（R14） |
| `retire` | ≥ 134 天 | 进「待你处理」 | 两个出口：归档 / 再留 90 天 |
| `unknown` | 日期读不到 | 显示 `—` | 不自动处理 |

日期解析不出来返回 `unknown` 而不是 `fresh`——「不知道多旧」和「很新」不是一回事（R28）。

## 5. 锚点校验结论

| 结论 | 条件 | 含义 |
|---|---|---|
| `fresh` | 文件指纹未变且符号在 | 引用仍成立 |
| `stale` | 文件变过，符号仍在 | 结论可能仍对，值得复核 |
| `missing` | 符号不在 | 引用已失效 |
| `unverifiable` | 文件读不到 / 没有锚点 | 无法判断，**不算错** |

三个事实独立判断：文件变没变（整文件 sha256 前 12 位）、符号在不在、能不能读。
**默认只出结论**；`apply: true` 才把 `stale` / `missing` 降级为 `stale`，`unverifiable` 保持原状。

## 6. 失败分类（R27）

| `kind` | 触发（错误信息模式） | UI 动作 |
|---|---|---|
| `not-found` | 不存在 / 已存在 / 找不到 / 被删除 / ENOENT | 提示「可能已被删除或改名，刷新列表」 |
| `invalid-state` | 非法状态迁移 / 不允许的迁移 | 提示合法路径，不只说「非法」 |
| `blocked` | 隐私 / 密钥 / 私钥 / 身份证 / 内网 IP / 拒写 | 红条 + **脱敏文本**入口（必须带 `masked`） |
| `conflict` | 写锁超时 / 锁 / EBUSY | 「另一个进程正在写，稍后重试」 |
| `invalid-input` | 不能为空 / 不接受 / 越界 / 类型非法 / `_shared` | 指向具体字段 |
| `io` | EACCES / EPERM / 磁盘 / 权限 / 写入失败 | 黄条 + 重试 |
| `unknown` | 其余 | 保守兜底，不吞 |

分类靠**信息模式匹配**，集中在一个函数里；后续要精确化再换自定义错误类，接口不变。

## 7. 可见性判定（作用域）

`branchMatches(entryBranch, sessionBranch)` 四条规则（顺序即优先级）：

1. 条目是 `_shared` / `*` / 空 → **任何分支可见**；
2. 精确相等 → 可见；
3. 条目是会话分支的**前缀 + `-`** → 可见（`V2.1.25-dev` 覆盖 `V2.1.25-dev-6594-6649`）；
4. **反向不成立**：更具体的条目不上浮到更宽的分支（特性分支的临时结论不许污染主线）。

项目维度（`isEntryVisible`）：

| 关系 | 可见 |
|---|---|
| 同一项目 | ✅ |
| 子模块读主仓（父项目） | ✅（主仓是运行基座） |
| 主仓读子模块 | ❌（定制细节不准污染通用结论） |
| 兄弟子模块 | ❌ |
| 父子关系未声明的两个项目 | ❌（不靠命名前缀猜，见 `project.ts` 事故） |

**分支识别不出来**时 `UNKNOWN_BRANCH_POLICY = 'show'`：宁可多显示（并标注「未识别分支」），
也不让用户以为记忆没了。**判错的表现必须是「读错」可被察觉，而不是「读不到」被当成没有**。

**unscoped 条目**（不在任何分支目录）不参与分支裁剪，但界面必须标黄催办——
否则迁移进度永远显示不出来。

## 8. 召回采纳三态

| 状态 | 判定 | 含义 | 写入方 |
|---|---|---|---|
| `cited` | 会话内该条出现 `cite` 事件 | 客观信号：被引用进回答 | 系统（自动回填） |
| `human` | 人在召回记录上标「用了 / 没用」（`used: true\|false`） | 主观信号：人做过判断 | 人（`recallAdopt`） |
| `unobserved` | 会话结束 **24h** 内无 `cite`、人也未标（窗口长度写进事件） | **未观测到采纳**，不等于「没用到」 | 系统（窗口到期回填） |

**为什么不用布尔**：把「没观测到」写成 `false` 会制造伪数据，且无法区分「模型读了没用」
与「人压根没看」。三态与 `—` vs `0` 同源（R28）。

## 9. 时点可见性

在查询时点 `t`（默认 `now`，或显式历史时点）可见的条件：

```
visible ⇔ as_of ≤ t 且 observed_at ≤ t
```

| 情况 | 结论 | 解释文案 |
|---|---|---|
| `as_of` 晚于 `t` | `temporal-filtered` | 「这条事实在 t 之后才成立」 |
| `observed_at` 晚于 `t` | `temporal-filtered` | 「t 时你还不知道它」 |
| 两者都满足但词项未命中 | `not-matched` | 「换个说法，或补一条别名」 |
| 作用域被裁掉 | `scope-filtered` | 见 §7 |
| 状态被排除（`rejected` / `archived`） | `state-excluded` | 「它已被驳回/归档」 |

**老数据**：缺 `as_of` / `observed_at` 时以 `created` 兜底，标 `temporal: inferred`；
不拒绝读取（否则老库会一夜之间「全不可见」），但界面必须显示这是推断值（R38）。