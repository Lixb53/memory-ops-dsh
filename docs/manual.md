# 手册 · 安装、更新、卸载

> 根 `README.md` 的「完整版安装说明见 `docs/manual.md §负二`」指向本文。
> 界面操作两个系统完全一样（同一个 Web GUI），**不同的只是设代理和写路径**。

## §负二 · 安装、更新与卸载

### 前置

| 项 | 要求 | 说明 |
|---|---|---|
| Node | **≥ 22.19** | `--experimental-strip-types` 在 Node 26 已移除、Node 18 不存在；两端都跑不起 core 测试 |
| pnpm | 见 `package.json` 的 `packageManager` | 版本由该字段决定，**不要**在 CI 或本地另写一份（会触发 `ERR_PNPM_BAD_PM_VERSION`） |
| 位置 | 真相源默认 `~/.memory-ops/` | 可用 `MEMORY_OPS_ROOT` 指向别处；与 `~/.dsh` 同级，**不在 `.dsh` 内部** |

### 方式 A · 从 GitHub 直装（推荐，换机器最省事）

**第 1 步：设代理。** DSH 拉的是 `codeload.github.com`，直连会报 `os error 10054`
（远程主机强迫关闭了一个现有的连接）。必须在**启动 DSH 的那个终端**里设，端口改成你代理软件里的。

```bash
# macOS（zsh / bash）
export HTTPS_PROXY='http://127.0.0.1:7897'
export HTTP_PROXY='http://127.0.0.1:7897'
```

```powershell
# Windows（PowerShell）
$env:HTTPS_PROXY = 'http://127.0.0.1:7897'
$env:HTTP_PROXY  = 'http://127.0.0.1:7897'
```

> 两个系统共同的坑：**只配「系统代理」不够**。git 不读系统设置，只读环境变量；
> 浏览器能开 GitHub 会误导你以为网络没问题。

**第 2 步：Plugins → Add plugin 粘贴**

```
github:Lixb53/memory-ops-dsh#path:packages/dsh-plugin
```

要可复现的定版就钉到 commit（`#path:` 必须在 `&` 之前）：

```
github:Lixb53/memory-ops-dsh#path:packages/dsh-plugin&<40位commit>
git+https://github.com/Lixb53/memory-ops-dsh.git#path:packages/dsh-plugin&<40位commit>
```

### 方式 B · 从本地目录安装（改代码时用，装的是软链）

```bash
# macOS
cd ~/Desktop/dsh/memory-ops-dsh && pnpm install && pnpm build
```

```powershell
# Windows
cd G:\memory-ops-dsh; pnpm install; pnpm build
```

然后 Plugins → Add plugin 填**绝对路径**（`~` 在 macOS 上可能不展开）：

| 系统 | 该填的内容 |
|---|---|
| macOS | `/Users/<用户名>/Desktop/dsh/memory-ops-dsh/packages/dsh-plugin` |
| Windows | `G:\memory-ops-dsh\packages\dsh-plugin` |

DSH 记成 `link:` 依赖。**改了源码要重新 `pnpm build` 并刷新页面**——不刷新就还是旧代码。

### 为什么构建产物要入库

宿主经 git 安装时只解出 `packages/dsh-plugin/` 一个目录，**不会**在仓库根跑 `pnpm install` / `pnpm build`，
而它直接加载 `lib/index.js`。所以：

- `lib/index.js` / `lib/client.js` / `lib/client-logic.mjs` 必须提交；
- `@memory-ops/core` 不能声明成运行时依赖（外部解析不到 workspace 包），由 esbuild 内联；
- CI 会在构建后比对 `git status --porcelain packages/dsh-plugin/lib`，**改了源码却不提交产物直接失败**。

这条不变式失效不会报错——只会静默跑旧代码。

### 验证装好了

| 检查 | 期望（v9 基线） |
|---|---|
| 4 个表面都在 | 侧栏「记忆库」面板 · 会话「记忆」tab · 右侧「快速捕获」· `/remember` 命令 |
| 5 个分区可切 | 今天 / 记一条 / 待办 / 记忆 / 库健康 |
| `GET /api/dsh-memory-ops/healthCheck` | `{ ok: true, root: "…", routes: 34 }`（v10 目标 39，见 [`api.md §2.7`](api.md)） |
| 顶条第一格 | 显示常驻前缀 tokens（不是「0 篇笔记」） |
| 写一条试试 | 记一条 → 出现在「最近记的」→ 待办页可见 |

> v10 的目标形态（4 工作面 + 3 投递口、账本、证据链）**尚未实现**，验证清单以 v9 为准。

### 更新

| 安装方式 | 更新动作 |
|---|---|
| GitHub 直装（未钉 commit） | Plugins 里移除再按方式 A 重装；或改钉新 commit |
| 本地目录（`link:`） | `pnpm install; pnpm build`，然后**刷新页面** |
| 数据 | 更新不动 `~/.memory-ops/`；schema v2 向后兼容 v1（老条目靠 `repairMeta` 补字段） |

### 卸载

1. Plugins 里移除 `dsh-memory-ops`（摘掉 4 个表面与 2 个工具）；
2. **数据默认保留**在 `~/.memory-ops/`（卸载插件不该删记忆）；要彻底清掉，手动删该目录；
3. 若从本地目录装过，`node_modules` 里的 `link:` 记录随移除一起消失。

### 平台路径对照

| 项 | macOS | Windows |
|---|---|---|
| 真相源 | `~/.memory-ops/` | `%USERPROFILE%\.memory-ops\` |
| 插件源码 | `~/Desktop/dsh/memory-ops-dsh/packages/dsh-plugin` | `G:\memory-ops-dsh\packages\dsh-plugin` |
| 环境变量覆盖 | `export MEMORY_OPS_ROOT=…` | `$env:MEMORY_OPS_ROOT = '…'` |
| 代理 | `HTTPS_PROXY` / `HTTP_PROXY` 环境变量 | 同左（PowerShell `$env:`） |

> 默认根用 `os.homedir()` 而不是 `process.env.HOME`：两者在 Windows 上不同（后者常为 `undefined`），
> 换掉会改变真实库位置。