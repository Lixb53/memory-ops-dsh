# 记忆库 · Memory Ops

> **你和 AI 共用的记忆库**：你负责拍板和退役，AI 负责按索引取用；
> 共用同一份 Markdown 真相源。

它不是笔记软件。笔记软件假设读者是人，这个产品假设**读者主要是 agent**。

> **文档入口**：产品设计与真实完成度**以 [`docs/`](docs/) 为准**，UI 设计稿在 [`design/memory-bank/`](design/memory-bank/)。
> - [`docs/README.md`](docs/README.md) — 一页总结（先看这个）
> - [`docs/product.md`](docs/product.md) — 完整设计说明（§二 当前真实状态）
> - [`design/memory-bank/`](design/memory-bank/) — 最终 UI 设计稿：方向卡 / 令牌 / 组件规范 / 可交互原型（**与代码不同源**）
>
> 本文件只是仓库门面，不承载产品状态。

## 它解决什么

| 原始需求 | 落成了什么 |
|---|---|
| 个人知识积累，越来越懂自己 | 个人档案：身份 / 偏好 / 原则 / 行为模式 / 目标 / INBOX |
| 想法、计划、问题能管理和统计 | INBOX 表格（5 类型 × 4 状态）+ 记录流看板 + 统计口径 |
| 项目记忆：踩过的坑、架构结论 | 工作域按项目分目录，问题台账 + 详情文件 |

## 和笔记软件的根本区别

- 第一指标不是「存了多少字」，是 **常驻前缀 tokens / 请求**
  （= skill description + 目录框架 171 + **置顶条目注入**；另有「索引层体积」按需加载，两者不可混用）
- 每条记忆标 **体积、token、被引用次数**
- 90 天没人读 → 标灰；134 天 → 进「待你处理」退役
- 单文件硬上限 80 行

这三条是防它变成「第二个重型知识库」的唯一机制。

> 置顶注入是唯一一段**由你直接控制大小**的每请求成本：`pinned: true` 几条就付几条，
> 预算 256 tokens，超出的条目会被跳过并在段落里写明跳过了几条。

## 架构

```
~/.memory-ops/                    ← 真相源：人可读、git 可管
├── personal/                     INBOX identity principles preferences patterns goals + index
└── work/<project>/               overview maps workflow issues + index
    .state/                       events.jsonl（append-only）+ misses.json

packages/
├── core/                         TS · 零运行时依赖 · 两端共用
│   ├── schema.ts                 数据契约（唯一真相）
│   ├── parse.ts                  md ↔ 结构体
│   ├── store.ts                  原子追加（tmp + rename + 文件锁）
│   ├── search.ts                 全文检索，无向量库
│   ├── privacy.ts                隐私闸门
│   ├── actions.ts                34 条能力的唯一实现
│   └── maintenance.ts            维护作业（锚点/减重/复盘/爬升）
└── dsh-plugin/                   DSH 插件（host + client 双半体）
```

**为什么必须有 core**：INBOX 状态流转与统计口径一旦两端各写一份，
三个月后数字必然对不上。组件不共享（React / Vue 无法互通），逻辑必须共享。

## 信息架构（三层）

```
L0 常驻层（每请求 286 tokens 实测，只放索引与 description）
   ↓ 命中触发词
L1 索引层（只在需要时加载）：我能查什么 + 该读哪个文件 + 记录规则
   ↓ 命中具体条目
L2 详情层（单文件 2–16 KB，命中才读）
```

## 三条产品主张

### 1 · 成本可见

每条记忆显示体积、token、所属层、被引用次数。顶栏第一个指标不是「笔记数」，
是**常驻前缀 tokens / 请求**。没有这个数字，用户永远会问「为什么不能多存一点」。

> 三个数字必须分清：**常驻前缀**（每请求付费 = skill description + 框架 + 置顶注入）、
> **索引层体积**（按需加载）、**本项目索引**（项目相关）。
> 混用会让人优化错对象，详见 `docs/product.md` §十二 与 §二十一。

### 2 · 可信度分级

| 层 | 装什么 | 写入条件 | 展示 |
|---|---|---|---|
| 事实 | 你说过的话 | 你说了才写 | 绿色 |
| 原则 | 你定的规矩 | 你确认才写 | 绿色 |
| **推断** | 从对话总结的模式 | **先问你，确认才落档** | 琥珀「待确认」 |

### 3 · 到期退役

90 天未引用 → 标灰；134 天 → 进「待你处理」，给两个出口：归档，或再留 90 天。

## 状态机（唯一合法路径）

```
hypothesis ──重复≥2──> observed ──重复≥3且无反驳──> reinforced ──人确认──> confirmed ──> archived
   任意态 ──人驳回──> rejected（30 天静默，可撤销）
   任意态 ──锚点失效 / 90 天未命中──> stale（降权 0.4，仍可检索）──复核通过──> confirmed
```

## 三率（口径写死在 `core/stats`，两端共用）

| 指标 | 口径 | 目标 |
|---|---|---|
| 命中率 | 30 天内 `cite` 条目数 ÷ `recall` 条目数 | > 60% |
| 确认率 | 30 天内 `confirmed` ÷ (`confirmed` + `rejected`) | > 70% |
| 过期率 | 自然月内 (`stale` + `archived`) ÷ 总条目 | 逐月下降 |

分母为 0 时返回 `null` 而不是 `0`——「算不出来」和「是零」是两件事。

## 快速开始

**macOS**

```bash
pnpm install
pnpm build          # 构建插件产物（产物已入库，见下）
pnpm test           # core + 插件两套测试
pnpm typecheck
```

**Windows（PowerShell）**

```powershell
pnpm install
pnpm build
pnpm test
pnpm typecheck
```

> 需要 **Node ≥ 22.19**。`--experimental-strip-types` 在 Node 26 已移除、
> 在 Node 18 不存在，两个极端都会让 core 的测试跑不起来。
> 用 `node -v` 确认；多版本可以用 fnm / nvm 切。

### 安装到 DSH

界面操作两个系统完全一样（都是同一个 Web GUI）；**不同的只是设代理和写路径**。

#### A · 从 GitHub 直接安装（推荐，换机器最省事）

宿主经 git 安装时只解出仓库里的 `packages/dsh-plugin/`：`lib/` 产物已入库，
所以宿主侧**不需要**再跑 `pnpm install` / `build`。

插件声明了 `engines.dsh`（`>=0.2.0-rc.2 || >=0.2.1-rc.5`）；DSH 版本不满足时，
安装与启用会被兼容性检查拦下，升级 DSH 即可。

**第 1 步：确认代理。** DSH 拉包走 `codeload.github.com`。网络直连不上时
（典型报错 `os error 10054` / `远程主机强迫关闭了一个现有的连接`），
在**启动 DSH 的那个终端**里设，端口改成你自己代理软件里的。

*macOS（zsh / bash）*

```bash
export HTTPS_PROXY='http://127.0.0.1:7897'
export HTTP_PROXY='http://127.0.0.1:7897'
```

*Windows（PowerShell）*

```powershell
$env:HTTPS_PROXY = 'http://127.0.0.1:7897'
$env:HTTP_PROXY  = 'http://127.0.0.1:7897'
```

> 不想每次开终端都设？把同样两行写进 `$DSH_HOME/.env`（本机 `G:\dsh-env\home\.env`），
> DSH 启动时读它；已导出的环境变量优先于该文件。
> 两个系统共同的坑：**只配「系统代理」不够**——git 与 DSH 都只读环境变量（或 `.env`），
> 不读操作系统代理设置。浏览器能开 GitHub 会误导你以为网络没问题。

**第 2 步：侧栏「插件」（Plugins）→「添加插件」（Add plugin）粘贴 spec**

装默认分支的最新版：

```
github:Lixb53/memory-ops-dsh#path:/packages/dsh-plugin
```

要可复现的定版，就钉到某个 commit（40 位 SHA）：

```
github:Lixb53/memory-ops-dsh#<40位commit>&path:/packages/dsh-plugin
```

也可以直接用 git URL 形式：

```
git+https://github.com/Lixb53/memory-ops-dsh.git#<40位commit>&path:/packages/dsh-plugin
```

`#` 后面是 pnpm 的 git 片段参数：commit 与 `path:` 用 `&` 连接，**顺序不限**
（`#path:...&<commit>` 同样装得上）。未钉 commit 时，`pnpm-lock.yaml` 会把这次安装
钉在当前提交上；profile 的 `package.json` 记的是 `github:` spec 本身。

也可以在终端直接装（等价于上面的界面操作）：

```bash
dsh plugin --profile desktop add "github:Lixb53/memory-ops-dsh#path:/packages/dsh-plugin"
```

装完对话框给「立即启用」；关掉了也可以在插件页把 `@memory-ops/dsh-plugin` 的开关打开。
**同一个包名只能有一个来源**：以前装过本地 `link:` 版的，**必须先在插件页移除**再按 A 装——
随附 profile 都跑 HMR，对已安装的包再执行安装会直接以 `already-installed` 失败、不改任何文件，
看起来就像「装了但还是旧版本」。
**装完还要彻底退出 DSH 再启动**（插件 bundle 在启动时加载，刷新页面不算），再硬刷新一次页面。

#### GitHub 连不上（`连接 GitHub 超时` / `os error 10054`）

**先分清是哪一层没代理**：在**启动 DSH 的那个终端**里试。

*Windows（PowerShell）*

```powershell
curl.exe -I --max-time 10 https://codeload.github.com/Lixb53/memory-ops-dsh/tar.gz/refs/heads/main
```

*macOS（zsh / bash）*

```bash
curl -I --max-time 10 https://codeload.github.com/Lixb53/memory-ops-dsh/tar.gz/refs/heads/main
```

| 结果 | 含义 | 怎么做 |
|---|---|---|
| `HTTP/2 200`（或 3xx） | 网络能到 GitHub，是 **DSH 进程没拿到代理** | 代理写进 `$DSH_HOME/.env`，**重启 DSH** |
| 超时 / `10054` / 连不上 | 这台机器到 GitHub 不通 | 开代理或 TUN 模式，再重启 DSH |

`$DSH_HOME/.env` 的内容（本机变量名大小写各写一份：**git 只认小写**那一组）：

```
HTTPS_PROXY=http://127.0.0.1:7897
HTTP_PROXY=http://127.0.0.1:7897
https_proxy=http://127.0.0.1:7897
http_proxy=http://127.0.0.1:7897
```

位置：默认 `%USERPROFILE%\.dsh\.env`（macOS `~/.dsh/.env`）；自定义过 `DSH_HOME` 就是
`$DSH_HOME/.env`。只改「系统代理」无效——DSH 与 git 都不读系统设置。

> 安装失败弹窗里的「改用国内镜像」只把 **npm 注册表** 换到镜像，替代不了 GitHub 仓库下载；
> git 直装还是要能连上 GitHub（或用下面的打包办法）。
> Clash 这类软件的 **TUN 模式**对所有程序透明，开了就不需要环境变量。

**完全没有代理可用**：在能上网的机器上打包，把 `.tgz` 拷到目标机安装。

```bash
# 能上网的机器，仓库根目录
cd packages/dsh-plugin
pnpm pack --pack-destination <输出目录>
```

得到 `memory-ops-dsh-plugin-0.1.0.tgz`（约 128 KB，`lib/` 产物在里面）。目标机：
「插件」→「添加插件」填 **该 `.tgz` 的绝对路径**（DSH 接受本地 tarball），装完重启 DSH。
以后升级 = 重新打包 + 移除旧包再装；`file:` 依赖指向 tgz 所在位置，别把它删了。

#### B · 从本地目录安装（改代码时用；装的是软链）

*macOS*

```bash
cd ~/Desktop/dsh/memory-ops-dsh
pnpm install && pnpm build
```

*Windows*

```powershell
cd G:\memory-ops-dsh
pnpm install; pnpm build
```

然后 **「插件」→「添加插件」** 填**绝对路径**（`~` 在 macOS 上可能不展开，写完整路径）：

| 系统 | 该填的内容 |
|---|---|
| macOS | `/Users/<你的用户名>/Desktop/dsh/memory-ops-dsh/packages/dsh-plugin` |
| Windows | `G:\memory-ops-dsh\packages\dsh-plugin` |

DSH 会记成 `link:` 依赖，源码改了要重新 `pnpm build` **并刷新页面**。

#### 升级 / 换版本

| 安装方式 | 动作 |
|---|---|
| GitHub 直装（未钉 commit） | 插件页移除，再按 A 重装（重新解析默认分支 HEAD） |
| GitHub 直装（钉了 commit） | 移除，换成新 commit 的 spec 重装 |
| 本地 `link:` | 改完源码 `pnpm build`，再刷新页面 |
| 插件索引（发现页） | 在插件页按「更新」 |

> 手工 Git 直装的组合包在插件页**不显示「版本」区块**（DSH 只给注册表安装提供新版本检查），
> 更新就是移除后重装；要固定版本就钉 commit。

> **完整版安装说明**（含确认、更新、卸载、各系统路径对照）
> 见 [`docs/manual.md`](docs/manual.md) §负二。

#### 为什么产物要入库

宿主经 git 安装时只解出 `packages/dsh-plugin/` 一个目录，**不会**在仓库根跑
`pnpm install` / `pnpm build`，而 `main` 指向 `lib/index.js`。所以：

- `lib/index.js` / `lib/client.js` / `lib/client-logic.mjs` 必须提交（`.gitignore` 里有例外）；
- `@memory-ops/core` 不能声明成依赖（外部解析不到 workspace 包），
  它由 esbuild 内联；构建脚本按路径别名解析，tsconfig 的 `paths` 指向同一份源码；
- CI 会在构建后比对 `git status`，**改了源码却没提交产物会直接失败**，
  防止入库产物静默过期。

安装后你会得到 **4 个表面**（缺一个就是宿主没读到 patch，插件页会带异常标签）：

| 表面 | 宿主扩展点 |
|---|---|
| 侧栏记忆工作台（4 工作面 + 账本 + 详情） | `sidebar.panellist` + `main` |
| 会话记忆 tab | `conversation.view` |
| 右侧栏快速捕获 | `sidebarRightTabs` + `sidebar.right.pane.tab` |
| `/remember` 命令 | `inputTriggers.registerSource` |

> **界面版本**：主面板自 v10（2026-11-29）起是**一个工作台 + 三个投递口**：
> 今天 / 待办 / 库 / 节律 四个工作面 + 常驻账本 + 详情（双时间轴 / 证据链 / 可见性诊断），
> 契约见 [`docs/ui.md`](docs/ui.md)，视觉与组件见 [`design/memory-bank/`](design/memory-bank/)。
> 其余 3 个表面（会话 tab / 右侧捕获 / `/remember`）仍是投递口，只投递不管理。
> **v9 基线**保留在 tag `v9-baseline`（42a2fda），可对照与回退。

### agent 工具

| 工具 | 作用 |
|---|---|
| `memory_recall` | 按关键词检索。命中记 `cite`，未命中记 `miss` |
| `memory_write` | `inbox` 进记录流；`entry` 落正式条目（G2/G3/G4 强制 evidence） |

### 置顶条目：唯一的「推送」通道

`pinned: true` 的**个人域**条目会被注入系统提示词，每个请求都在，不再依赖模型
主动 `memory_recall`。适合「思考与回答一律用中文」这类**不查也得守**的规矩。

- 预算 256 tokens，超出的条目跳过，并在段落里写明跳过了几条；
- 按会话冻结：会话中途改置顶，新会话生效、老会话保持一致（避免作废 KV cache）；
- 工作域置顶条目默认不注入（按分支变化的知识不能跨会话），需要时配 `injectWorkPinned`。

设计与四条硬约束见 `docs/product.md` §二十一。

## 明确不做的事

| 拒绝 | 理由 |
|---|---|
| 向量检索 / embedding 常驻进程 | 检索已是子串 + 词边界，够用；向量库会把常驻成本拉回老路 |
| per-record 存储（单条一文件） | 会让「人可审」变成「人要装工具才能审」 |
| 自动提取并直接写库 | 只生成草稿，人确认才落；挡掉无法审计的臆想 |
| 引入 js-yaml | 会让人可审的 Markdown 变成需要装依赖才能审的 Markdown |

## 数据契约（不可随意改）

```markdown
| 日期 | 类型 | 内容 | 状态 | 去向 |
```

- 类型枚举固定 5 个：`想法 计划 问题 待办 决策`
- 状态：`open → todo → done / dropped`
- 正文禁止裸 `|`，序列化时转义 `\|`
- 写入原子性：`tmp + rename`，避免 agent 与 UI 同时写出现半行
- 批量删行**从大行号往小删**，否则行号漂移

## 许可

MIT
