# 架构

> 与 [`product.md`](product.md) 的分工：product.md 说「为什么这样设计」，本文说「代码怎么分层、边界在哪」。
> 改代码前读本文与 [`data-contract.md`](data-contract.md)。

## 1. 全景

```mermaid
flowchart TB
  subgraph HOST["宿主 DSH（node 侧）"]
    H1["index.ts · host 半体<br/>注册桥 / 工具 / 置顶段"]
    H2["bridge.ts · 34 条 exact 路由（v10 +5 = 39）"]
    H3["tools.ts · memory_recall / memory_write"]
    H4["pinned-cache.ts · 同步读、异步刷、按会话冻结"]
  end

  subgraph CORE["@memory-ops/core（零运行时依赖）"]
    C1["schema.ts · 数据契约与判定（R1–R28 的常量都在这里）"]
    C2["parse.ts · md ↔ 结构体（手写 frontmatter）"]
    C3["store.ts · 组合根 + store/{paths,io,types,stats}"]
    C4["scope.ts / project.ts · 作用域与项目解析"]
    C5["search.ts · 子串 + 词边界，无向量库"]
    C6["privacy.ts · 隐私闸门"]
    C7["actions.ts · 能力层唯一实现"]
    C8["maintenance.ts · 五项维护作业（纯函数）"]
  end

  subgraph CLIENT["浏览器侧（插件 client 半体）"]
    B1["register.ts · 4 个表面接线"]
    B2["panel.ts + v9/* · 三栏工作台"]
    B3["v9/view-model.ts · 桥数据 → 读数（纯函数）"]
    B4["session-view / capture-tab / remember · v7 表面"]
  end

  subgraph DATA["真相源 ~/.memory-ops/"]
    D1["personal/ · 个人域"]
    D2["work/PROJECT/BRANCH/ · 工作域"]
    D3[".state/events.jsonl · append-only"]
    D4[".state/misses.json · 未命中"]
  end

  B1 --> B2
  B1 --> B4
  B2 --> B3
  B2 -->|"/api/dsh-memory-ops/*"| H2
  B4 -->|"同一桥"| H2
  H1 --> H2
  H1 --> H3
  H1 --> H4
  H2 --> C7
  H3 --> C7
  C7 --> C3
  C7 --> C6
  C7 --> C5
  C7 --> C4
  C3 --> C1
  C3 --> C2
  C7 --> C8
  C3 --> D1
  C3 --> D2
  C3 --> D3
  C3 --> D4
```

## 2. packages/core —— 为什么必须存在（R25）

INBOX 状态流转与统计口径一旦两端各写一份，三个月后数字必然对不上。
组件不共享（React / Vue 无法互通），逻辑必须共享。core 因此是**唯一的业务真相**：

| 模块 | 负责 | 不负责 |
|---|---|---|
| `schema.ts` | 契约常量、状态机表、阈值、`estimateTokens`、`expiryOf`、`needsDecision` | 任何 IO |
| `parse.ts` | frontmatter 与 INBOX 表格的双向序列化 | 语义校验 |
| `store.ts` | 组合根：读写条目 / 事件 / 未命中 / INBOX / 统计 | HTTP、UI |
| `store/paths.ts` | 路径 → 域 / 项目 / 分支 / 身份（纯函数） | 读盘 |
| `store/io.ts` | 原子写、文件锁、目录遍历 | 业务语义 |
| `store/types.ts` | 事件与未命中数据结构 | 逻辑 |
| `store/stats.ts` | `summarize`：三率唯一实现（纯函数、零 IO） | 读写 |
| `scope.ts` / `project.ts` | 可见性判定 / cwd → 项目 | 渲染 |
| `search.ts` | 检索与打分 | 持久化 |
| `privacy.ts` | 9 类敏感模式检测 + 审计（不留原文） | 决策 |
| `actions.ts` + `actions/*` | 能力层唯一实现（34 条路由的业务面；v10 新增 5 条见 `api.md §2.7`） | 传输 |
| `maintenance.ts` | 锚点 / 减重 / 复盘 / 爬升 / 修补（只出计划） | 执行不可逆操作 |
| `pinned.ts` | 置顶段渲染（纯函数） | 缓存 |
| `bill.ts`（v10） | 账本三行拆分、行级可关性、每千次换算（纯函数，R29） | 写盘 |
| `evidence.ts`（v10） | 按 id 从事件流构建时间线 + 四要素齐备性（R30） | 持久化 |
| `visibility.ts`（v10） | 三条诊断原因 + 改正动作描述（R31） | 自动改 `index.md` |
| `rhythm.ts`（v10） | 三源合并、只留 3 件、影响预估（R32） | 直接执行（`apply` 由调用方给） |
| `actions/misses.ts`（v10 扩展） | `missExpire`：超期退回 `should-fill`、`dismiss` 软删（R34）；**不新增模块**，只加出口分支 | 持久化 |

**v10 四个新模块的共同约束**：都是**纯函数 + 只读**；写盘仍由 actions 统一走闸门（R23 原子写 / R26 apply 语义）。
不新增任何后台进程、不新增缓存目录、不新增数据库（[`refactor-v10.md §二`](refactor-v10.md#二重构边界哪些不动)）。

### 2.1 store 的拆分与不变式

`store.ts` 原是一个 1041 行的大闭包，混了 6 个职责。拆成四个子模块后：

- **对外 API 一字不改**：`createStore()` 返回的方法签名、`store` 命名空间 re-export 全部保留；
- **口径一字不改**：三率、域排序、过期率分子逐行搬移（`stats.ts` 头列了 4 处「极易被顺手改掉」的地方）；
- 只把**真正需要闭包内 `base` / `now` 的读写逻辑**留在 `store.ts`。

依赖方向（严格单向，`schema` 不 import 任何人）：

```
schema → parse → store/{paths,io,types,stats} → store → actions → bridge/tools
project / scope / search / privacy / pinned / maintenance 只依赖 schema 与 store 的类型
```

## 3. packages/dsh-plugin —— 双半体

| 半体 | 文件 | 负责 |
|---|---|---|
| host | `src/index.ts` | 读配置（`root` / `pinned` / `injectWorkPinned`）、建 store 与 actions、注册桥 / 工具 / 置顶段、`pinnedReady` 生命周期 |
| host | `src/bridge.ts` | 34 条 exact 路由（v10 目标 39）；只接受回环；方法校验；体限长 2 MB；错误 → 400/500（`ok:false` → 400） |
| host | `src/tools.ts` | 2 个工具；G2–G4 无 evidence 拒收；命中/未命中都记账 |
| host | `src/pinned-cache.ts` | 为同步 `systemPrompt.section()` 供料；按会话冻结；冷启动不冻结空串 |
| client | `src/client/register.ts` | 4 个表面注册（每个都用 `safe()` 包，失败不静默） |
| client | `src/client/panel.ts` | 主面板 v9 容器：一次取数、选择键、回执、`run()` 唯一写出口 |
| client | `src/client/v9/` | `stage`（顶条 + 检视栏）/ 5 个分区 / `view-model`（纯函数读数）/ `primitives` / 两份样式 |
| client | `session-view.ts` · `capture-tab.ts` · `remember.ts` | 其余 3 个 v7 表面（待迁移） |

**围栏**：桥不提供任何执行命令的端点；少一个写入口 = 少一个攻击面。

## 4. 构建与产物（最容易踩的一条）

宿主经 git 安装时**只解出 `packages/dsh-plugin/` 一个目录**，不会在仓库根跑 `pnpm install` / `pnpm build`，
而它直接加载 `lib/index.js`。因此：

1. `lib/index.js` / `lib/client.js` / `lib/client-logic.mjs` **必须提交**（`.gitignore` 有例外）；
2. `@memory-ops/core` **不能**声明成运行时依赖（外部解析不到 workspace 包），由 esbuild 按路径别名**内联**；
3. CI 在构建后比对 `git status --porcelain packages/dsh-plugin/lib`：**改了 src 却没提交产物 → 直接失败**；
4. 本地从目录安装是 `link:` 依赖，改源码要重新 `pnpm build` **并刷新页面**。

> 这条不变式的失效方式是「静默跑旧代码」——git 安装不报错，只是行为与源码不一致。

## 5. 测试与门禁

| 门禁 | 命令 | 抓什么 |
|---|---|---|
| 类型检查 | `pnpm typecheck` | 类型漂移 |
| 静态审计 | `pnpm run static-audit` | tsc 与单测看不见的渲染层缺陷：`return` 逗号表达式丢 UI 块、hook 顺序错导致白屏、frontmatter 往返毁数据 |
| 单测 | `pnpm test` | core 266 + 插件 **135**（本次 grep 计数；README 称 143，差异登记 `open-questions.md Q16`）——覆盖口径、状态机、原子写、视图模型 |
| 构建校验 | CI | 产物可加载 + 产物与源码一致 |

`scripts/` 下的量测脚本（harness / measure / shot / probe）是**离线验证工具**，不参与产品运行时。
`perf-report.md` 的结论以它们为准，浏览器类无法静态验证的项一律写「需实测」（[`open-questions.md §3`](open-questions.md#3-仍未闭合都不是待拍板是待验证-待实现)）。