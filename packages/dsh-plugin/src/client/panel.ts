/**
 * 主面板入口 —— v10 三栏工作台（今天 / 待办 / 库 / 节律 + 详情）。
 *
 * v9 的三栏外壳（`client/v9/*`）不再用于主面板，保留在仓库仅供历史对照与单测；
 * 其余三个投递口（会话 tab / 右侧捕获 / `/remember`）仍走 v7 结构，另装样式。
 *
 * 这里只做转发，真正的实现在 `v10/workbench.ts`，避免 register.ts 依赖具体版本。
 */

export { MemoryOpsPage, PanelIcon } from './v10/workbench.ts'
export { PANEL_ID } from '../client/pane-nav.ts'
