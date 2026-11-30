# 流程图索引

> 全部 mermaid 源文件。**内嵌到文档的图必须与这里逐字一致**（`docs/check-docs.mjs` 会比对）。
> 改图先改这里的 `.mmd`，再同步文档内嵌——否则图与文档会各自漂移。

| 文件 | 画什么 | 对应规则 | 被谁内嵌 / 引用 |
|---|---|---|---|
| [`system-map.mmd`](system-map.mmd) | 系统全景：宿主 / core / 客户端 / 真相源 | — | [`architecture.md §1`](../architecture.md) |
| [`info-architecture.mmd`](info-architecture.mmd) | L0/L1/L2 三层与加载时机 | R1 / R16 | [`product.md §四`](../product.md) |
| [`confidence-states.mmd`](confidence-states.mmd) | 可信度七态迁移（自动 + 人两条表） | R7–R11 | [`product.md §十一`](../product.md) |
| [`cost-layers.mmd`](cost-layers.mmd) | 每请求 / 按需 / 不付费三类成本 | R1–R3 | [`product.md §十二`](../product.md) |
| [`bill-breakdown.mmd`](bill-breakdown.mmd) | 账本三行与行级关闭 | R29 | [`ui.md §4`](../ui.md) |
| [`evidence-trail.mmd`](evidence-trail.mmd) | 证据链构建与四要素检查 | R30 | [`ui.md §5`](../ui.md) |
| [`why-not-visible.mmd`](why-not-visible.mmd) | 三条可见性诊断与改正 | R31 | [`ui.md §6`](../ui.md) |
| [`rhythm-plan.mmd`](rhythm-plan.mmd) | 节律三源 → ≤3 件 → apply 落盘 | R32 / R26 | [`ui.md §7`](../ui.md) |
| [`deliver-and-receipt.mmd`](deliver-and-receipt.mmd) | 三个投递口 → 唯一投递动作 → 回执与深链 | R33 / R24 / R23 | [`ui.md §1`](../ui.md) |
| [`recall-audit.mmd`](recall-audit.mmd) | 一次召回的留痕、注入量与采纳回填 | R36 / R37 | [`ui.md §13`](../ui.md) |
| [`temporal-visibility.mmd`](temporal-visibility.mmd) | 双时间轴与时点过滤 | R38 | [`product.md §11.8`](../product.md) |
| [`memory-lifecycle.mmd`](memory-lifecycle.mmd) | 条目从捕获到退役（含异常分支） | R12 / R24 / R9 / R13 | [`product.md §11.1`](../product.md) |
| [`recall-and-pinned.mmd`](recall-and-pinned.mmd) | 一次取用：拉取 + 推送 + 记账 | R3–R5 / R16 / R17 / R28 | [`product.md §四`](../product.md)、[`state-machines.md §7`](../state-machines.md) |
| [`miss-pipeline.mmd`](miss-pipeline.mmd) | 未命中五态流水线 | R16 / R21 / R22 / R34 | [`product.md §11.5`](../product.md)、[`state-machines.md §3`](../state-machines.md) |
| [`inbox-and-maintenance.mmd`](inbox-and-maintenance.mmd) | INBOX 按类型流转 + 按需维护（apply 前后） | R20 / R6 / R26 / R18 | [`product.md §七`](../product.md)、[`state-machines.md §2`](../state-machines.md) |

## 无图豁免（有规则、无流程节点）

| 规则 | 为什么没有流程图 |
|---|---|
| R19（项目解析顺序） | 读取前的纯函数判定，不是某个角色会「点」的步骤 |
| R25（单一实现 / 三率口径） | 架构约束，落在模块边界而非流程节点 |
| R35（G1 只属人） | 通道权限校验，发生在写入闸门内部（`tools.ts`），没有分支可画 |

> 豁免必须登记在这里，否则视为「规则无落点」。新增规则若属流程型，必须补图。

## 校验

```bash
node docs/check-docs.mjs    # 图源与内嵌一致 / 无孤儿图 / 链接与锚点 / R 覆盖
```

结构自检：`node docs/check-docs.mjs` 校验「图源与内嵌逐字一致 / 无孤儿图 / 链接与锚点」；
引号成对、subgraph/end 配对、标签加引号、箭头写法这些解析级问题需本机装 mermaid 才能验。
**解析级校验仍未跑**（沙箱禁 npm）——见 [`open-questions.md §3`](../open-questions.md)。