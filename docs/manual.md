# 手册 · 安装、更新、卸载

> 根 `README.md` 的「完整版安装说明见 `docs/manual.md §负二`」指向本文。
> 界面操作两个系统完全一样（同一个 Web GUI），**不同的只是设代理和写路径**。

## §负二 · 安装、更新与卸载

### 前置

| 项 | 要求 | 说明 |
|---|---|---|
| Node | **≥ 22.19** | `--experimental-strip-types` 在 Node 26 已移除、Node 18 不存在；两端都跑不起 core 测试 |
| pnpm | 见 `package.json` 的 `packageManager` | 版本由该字段决定，**不要**在 CI 或本地另写一份（会触发 `ERR_PNPM_BAD_PM_VERSION`） |
| DSH | 满足插件的 `engines.dsh`（`>=0.2.0-rc.2 \|\| >=0.2.1-rc.5`） | 不满足时安装与启用会被兼容性检查拦下；当前 0.2.2-rc.5 可装 |
| 位置 | 真相源默认 `~/.memory-ops/` | 可用 `MEMORY_OPS_ROOT` 指向别处；与 `~/.dsh` 同级，**不在 `.dsh` 内部** |

### 方式 A · 从 GitHub 直装（推荐，换机器最省事）

**第 1 步：设代理。** DSH 拉的是 `codeload.github.com`，直连不通时会报 `os error 10054`
（远程主机强迫关闭了一个现有的连接）。在**启动 DSH 的那个终端**里设，端口改成你代理软件里的；
也可以把同样两行写进 `$DSH_HOME/.env`（已导出的环境变量优先于该文件）。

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

> 两个系统共同的坑：**只配「系统代理」不够**。git 与 DSH 只读环境变量（或 `.env`），
> 不读系统设置；浏览器能开 GitHub 会误导你以为网络没问题。

**第 2 步：「插件」（Plugins）→「添加插件」（Add plugin）粘贴**

```
github:Lixb53/memory-ops-dsh#path:/packages/dsh-plugin
```

要可复现的定版就钉到 commit（40 位 SHA；commit 与 `path:` 顺序不限）：

```
github:Lixb53/memory-ops-dsh#<40位commit>&path:/packages/dsh-plugin
git+https://github.com/Lixb53/memory-ops-dsh.git#<40位commit>&path:/packages/dsh-plugin
```

装完点「立即启用」（或在插件页打开开关）。**同名包只能有一个来源**：装 GitHub 版前先移除
本地 `link:` 版——随附 profile 都跑 HMR，对已安装的包再装会以 `already-installed` 失败且
不改任何文件（表现就是「装了还是旧版本」）。Git 直装不显示「版本」区块，升级 = 移除后
按本方式重装（或钉新 commit）。**装完彻底退出 DSH 再启动**，插件 bundle 是启动时加载的，
刷新页面不会换代码；启动后再硬刷新一次页面。

也可以在终端直接装：

```bash
dsh plugin --profile desktop add "github:Lixb53/memory-ops-dsh#path:/packages/dsh-plugin"
```

### GitHub 连不上（连接超时 / `os error 10054`）

**先分清是哪一层没代理**：在**启动 DSH 的那个终端**里执行
`curl -I --max-time 10 https://codeload.github.com/Lixb53/memory-ops-dsh/tar.gz/refs/heads/main`
（Windows 用 `curl.exe`）。

| 结果 | 含义 | 怎么做 |
|---|---|---|
| `HTTP/2 200`（或 3xx） | 网络能到 GitHub，DSH 进程没拿到代理 | 写 `$DSH_HOME/.env` 后**重启 DSH** |
| 超时 / `10054` | 目标机到 GitHub 不通 | 开代理或 TUN 模式，再重启 DSH |

`.env` 四行（变量名大小写各一份；**git 只认小写**）：`HTTPS_PROXY=…` / `HTTP_PROXY=…` /
`https_proxy=…` / `http_proxy=…`。位置：默认 `%USERPROFILE%\.dsh\.env`（macOS `~/.dsh/.env`），
自定义 `DSH_HOME` 时为 `$DSH_HOME/.env`。只配系统代理无效。

> 失败弹窗的「改用国内镜像」只换 npm 注册表，替代不了 GitHub 仓库下载。
> Clash 的 TUN 模式对所有程序透明，可完全省掉环境变量。

**完全没有代理**：在能上网的机器上 `cd packages/dsh-plugin && pnpm pack --pack-destination <目录>`，
把 `memory-ops-dsh-plugin-0.1.0.tgz`（约 128 KB）拷到目标机，「添加插件」填该 tgz 的**绝对路径**
（DSH 接受本地 tarball），装完重启。升级 = 重新打包 + 移除旧包再装。

### 方式 B · 从本地目录安装（改代码时用，装的是软链）

```bash
# macOS
cd ~/Desktop/dsh/memory-ops-dsh && pnpm install && pnpm build
```

```powershell
# Windows
cd G:\memory-ops-dsh; pnpm install; pnpm build
```

然后 **「插件」→「添加插件」** 填**绝对路径**（`~` 在 macOS 上可能不展开）：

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

| 检查 | 期望（v10） |
|---|---|
| 4 个表面都在 | 侧栏「记忆库」工作台 · 会话「记忆」tab · 右侧「快速捕获」· `/remember` 命令 |
| 4 个工作面可切 | 今天 / 待办 / 库 / 节律；左轨底部常驻「账本条」，点开是抽屉 |
| `GET /api/dsh-memory-ops/healthCheck` | `{ ok: true, root: "…", routes: <实时键数> }`（见 [`api.md`](api.md)） |
| 顶条第一格 | 显示常驻前缀 tokens（不是「0 篇笔记」） |
| 写一条试试 | `/remember` 或投递口记一条 → 记录流出现 → 待办页可见 |

> v10 已随插件发布：一个工作台 + 三个投递口，4 工作面 + 常驻账本 + 详情（双时间轴 /
> 证据链 / 可见性诊断）。契约见 [`ui.md`](ui.md)。

### 更新

| 安装方式 | 更新动作 |
|---|---|
| GitHub 直装（未钉 commit） | 「插件」里移除再按方式 A 重装（重新解析默认分支 HEAD） |
| GitHub 直装（钉了 commit） | 移除，换成新 commit 的 spec 重装 |
| 本地目录（`link:`） | `pnpm install; pnpm build`，然后**刷新页面** |
| 插件索引（发现页） | 在插件页按「更新」 |
| 数据 | 更新不动 `~/.memory-ops/`；schema v2 向后兼容 v1（老条目靠 `repairMeta` 补字段） |

### 卸载

1. 「插件」里移除 `@memory-ops/dsh-plugin`（摘掉 4 个表面与 2 个工具）；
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