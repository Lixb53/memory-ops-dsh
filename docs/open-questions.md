# 已决口径与待办

> **状态（2026-11）**：需求方回「都按推荐」，Q1–Q22 全部按推荐值**落定**，本文由「待确认清单」转为「已决记录 + 待办」。
> 编号约定：本文用 **Q1–Q22**；上游确认单（`requirements/core-design-extract/confirmation.md`）用 **SR / QT / CF**；
> 变更点用 **CH**（`impact.md`）；结构性变化用 **S**（`refactor-v10.md`）。
>
> 本文只保留两类内容：**已决值**（供查阅）与**待验证事实 / 实现待办**（不是待拍板口径）。

## 1. 已修正的提取错误

| # | 原表述 | 修正后 | 依据 |
|---|---|---|---|
| F1 | R11「撤销驳回回到原态」 | 撤销驳回 **落到 `reinforced`（0.7）** | `actions/memory.ts` `undoReject` → `setStatus('reinforced')` |
| F2 | R26「维护只出计划」 | 默认 `apply:false` 只出计划；`apply:true` 才落盘（锚点仅降 stale/missing） | `actions.ts` 五个维护函数都有 `apply` 参数 |
| F3 | R34 / R35 曾直接进 §九 与 §十九 | 已按 SR1 / SR7 **批准**，去掉「待确认」 | `confirmation.md` |

## 2. 已按推荐落定（Q1–Q22）

| # | 问题 | 落定值 | 落点 |
|---|---|---|---|
| Q1 | 常驻前缀预算 | 总预算 1024 / 置顶段 256（两层，不出现裸「预算」） | `README.md §3`、`product.md §12` |
| Q2 | 能力数 | 以 `ROUTES` 为准：v9 = 34，v10 = 44 | `product.md §8`、`api.md` |
| Q3 | `missRate` 目标 | 不设目标，只展示 | `product.md §13` |
| Q4 | 数字写公式还是定值 | 公式 + 本机实测括注；361 = 不含置顶的底价 | `product.md §12` |
| Q5 | 「跨会话 ≥2 → observed」无常量 | **补常量：同一条被 ≥2 个不同会话引用**（实现待做） | `product.md §11.4`、`state-machines.md §1.3` |
| Q6 | 是否存在「删除条目」 | **不做删除，只归档** | `product.md §十八` |
| Q7 | `verifyAnchor({apply:true})` 自动降级 | 保留；界面二次确认并列受影响条目 | `product.md §11.2`、`ui.md §7` |
| Q8 | 验证期超期处置 | 退回 `should-fill`，保留 `count`/`sessions`（R34） | `state-machines.md §3` |
| Q9 | 载态未定义 | 骨架屏 + 「保留上次读数标刷新中」已定义，实现待做 | `ui.md §8` |
| Q10 | 行号口径 | 界面只传「行号」，不暴露物理行偏移 | `data-contract.md §4` |
| Q11 | 桥缺 Content-Type / Origin 校验 | 下一轮第一优先（实现待办，不是口径） | `api.md §1`、`impact.md CH7` |
| Q12 | 账本是否可关框架行 | 不可关；skill 行只可「减」不可「关」 | `product.md §12.5` |
| Q13 | 证据链读事件流性能 | 先按 id 尾部过滤，不建索引；> 5 万事件再评估 | `product.md §11.8`、`refactor-v10.md §八` |
| Q14 | 投递口收编过渡期 | 30 天，回执给深链 | `ui.md §11` |
| Q15 | `dismiss` 静默长度 | 30 天（与驳回静默同构） | `data-contract.md §6` |
| Q16 | 插件单测数 135 vs 143 | 以实际 `test/` 计数为准（**待核事实**） | `architecture.md §5` |
| Q17 | `memory_write` 传 `origin=G1` | 一律拒收（R35 / SR7） | `api.md §3.2` |
| Q18 | `should-fill` 触发阈值 | **同 query ≥2 次且跨 ≥2 会话**（实现待做） | `state-machines.md §3` |
| Q19 | 采纳判定窗口 | 24h；窗口长度写进事件可重算 | `state-machines.md §8`、`data-contract.md §5` |
| Q20 | `as_of` 允许未来 | 允许；检索按 `t` 过滤 | `product.md §11.8` |
| Q21 | 老条目缺双时间轴 | `created` 兜底 + `temporal: inferred`，`repairMeta` 逐步补齐 | `data-contract.md §2` |
| Q22 | 召回记录保留期 | 事件流永久 append-only；界面最近 50 次 | `ui.md §12`、`api.md §2.7` |

## 3. 仍未闭合（都不是「待拍板」，是「待验证 / 待实现」）

| # | 项 | 性质 | 处置 |
|---|---|---|---|
| T1 | mermaid 解析级校验未跑 | 待验证（沙箱禁 npm、本机无 mermaid） | 联网环境 `npx @mermaid-js/mermaid-cli`；结构自检已过 |
| T2 | 宿主内嵌渲染的真实宽高 / 主题变量 / 滚动 | 待实测（**数值属视觉，归 UI 设计**） | 真实宿主里人工核对 |
| T3 | 连点两次「存进去」的真实写入次数 | 待实测 | 真机计数；代码只有 `pending` 禁用 |
| T4 | 焦点流 / 读屏 / 跨内核 | 待实测 | NVDA / VoiceOver / Safari·Firefox |
| T5 | LCP / INP / CLS | 待实测 | harness 不是真实首屏，不报数字 |
| T6 | `observed` / `should-fill` 两个阈值无常量 | 实现待办（Q5 / Q18 已定值） | 补常量 + 单测 |
| T7 | 桥的 Origin / Content-Type 校验 | 实现待办（Q11） | 下一轮第一优先 |
| T8 | 插件单测 135 vs 143 | 待核（Q16） | 重数一次后统一 |
| T9 | 历史 `docs/` 若在别的分支存在 | 待合并决策 | 与本文差异需人工对齐 |

## 4. 数字冲突一览（供核对）

| 数字 | 说法 A | 说法 B | 落定 |
|---|---|---|---|
| 能力数 | 30（`actions.ts` 头注释） | **34**（`ROUTES` 实测 v9）/ 44（v10） | 34 / 44 |
| 预算 | 256（根 README，指置顶） | 1024（`RESIDENT_TOKEN_BUDGET`，指常驻前缀） | 两层并存 |
| 每请求成本 | 286（根 README「L0 常驻层」） | **361**（catalog 190 + 框架 171，**不含置顶**） | 286 是索引层体积 |
| 置顶可关量 | 「其中 256 可关」 | 256 是**预算上限**；实际可关 = 当前注入（示例 96） | 只写当前注入量 + 三行之和 = residentTokens |
| 单测数 | 143（README） | **135**（本次 grep） | 待核（Q16），正文不写「143 ✅」 |
| 召回注入量 | 条目体积 | 注入片段 tokens | 两个口径，不可互替 |
| 采纳状态 | 布尔 adopted | 三态 cited/human/unobserved | 三态（Q19） |

## 5. 待办优先级

| 优先级 | 项 | 理由 |
|---|---|---|
| **P0** | T6（两个阈值常量）、T7（桥校验）、T3（重复提交实测） | 影响规则可执行性、安全面与数据正确性 |
| P1 | T1（mermaid 解析级）、T4（可访问性）、T8（单测数） | 影响交付可信度 |
| P2 | T2（宿主渲染）、T5（CWV）、T9（历史文档合并） | 影响精度，不影响行为 |