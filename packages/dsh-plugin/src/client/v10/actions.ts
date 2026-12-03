/**
 * v10 动作层 —— 所有写操作都从这里出去。
 *
 * 三条约定（沿用 v9 的事故教训）：
 *   1. 写操作必须被 await 并把失败摆到界面上，禁止静默 `void call(...)`；
 *   2. confirm / reject / archive / keep 的键是 `path`，不是点分 id；
 *   3. 驳回必须带理由；空理由在动作层就拒掉。
 */

import { call } from '../api.ts'
import type { WhyNotRecalledView, WhyNotVisibleView } from '../api.ts'

export type FailureKind = 'privacy' | 'lock' | 'missing' | 'unknown'

export function classify(error: unknown): FailureKind {
  const message = error instanceof Error ? error.message : String(error)
  if (/密钥|私钥|身份证|内网 IP|拒写|脱敏/.test(message)) return 'privacy'
  if (/写锁超时|EEXIST|EBUSY/.test(message)) return 'lock'
  if (/ENOENT|找不到|不存在/.test(message)) return 'missing'
  return 'unknown'
}

export function hintOf(error: unknown): string {
  const kind = classify(error)
  if (kind === 'privacy') return '明文 Markdown 不能存密钥。换成占位符再存，原文不要进库。'
  if (kind === 'lock') return '另一个进程正在写同一个文件，等一两秒再试。'
  if (kind === 'missing') return '目标条目不在库里了（可能刚被移动或归档）。重取一次再看。'
  return '库文件没有丢，这是读取或写入问题。'
}

export async function confirmEntry(path: string): Promise<void> {
  await call('confirm', { path })
}

export async function rejectEntry(path: string, reason: string): Promise<void> {
  const trimmed = reason.trim()
  if (trimmed === '') throw new Error('驳回要写理由：否则 30 天后没人知道为什么否掉它')
  await call('reject', { path, reason: trimmed })
}

export async function undoReject(path: string): Promise<void> {
  await call('undoReject', { path })
}

export async function archiveEntry(path: string): Promise<void> {
  await call('archive', { path })
}

/**
 * 彻底删除（不可恢复）。
 *
 * 与 `archiveEntry` 的区别必须在界面上说清：归档只是移走、还能恢复；
 * 这里删的是文件本体，只剩事件流里那一条 `delete`。
 * 理由为空时在动作层就拒掉——不给「误点一下」留机会。
 */
export async function deleteEntry(path: string, reason: string): Promise<void> {
  const trimmed = reason.trim()
  if (trimmed === '') throw new Error('彻底删除要写理由：删完只剩事件流里那一条记录')
  await call('deleteEntry', { path, reason: trimmed })
}

/**
 * 人手动新建一条记忆（「记一条规则」）。
 *
 * 与投递（`capture`）的区别必须在实现里守住：捕获只写 INBOX 记录流，
 * 这里直接落成档案条目（`status = confirmed`，人写的规则就是拍过板）。
 * 落点：project 与 branch 都不给 = 个人域；给 project 就必须给 branch。
 */
export async function createMemory(input: {
  title: string
  body?: string
  project?: string
  branch?: string
  knowledgeKind?: string
}): Promise<void> {
  const title = (input.title ?? '').trim()
  if (title === '') throw new Error('标题不能为空：一句话说清这条规则')
  const project = (input.project ?? '').trim()
  const branch = (input.branch ?? '').trim()
  if (project !== '' && branch === '') throw new Error('工作域必须给分支名（跨分支共享请用 _shared）')
  await call('createMemory', {
    title,
    body: input.body ?? '',
    project,
    branch,
    knowledgeKind: input.knowledgeKind,
  })
}

/**
 * 归类 / 移动：把条目搬进目标分支目录。
 *
 * 作用域是从路径推出来的，所以「看不见」的根因常在路径上；这是唯一能治的动作。
 * `project` 为空 = 个人域；`branch` 为 `_shared` 时 `knowledgeKind` 必填（准入闸门在 store）。
 */
export async function reclassifyEntry(input: {
  path: string
  project?: string
  branch?: string
  knowledgeKind?: string
  reason?: string
}): Promise<void> {
  const project = (input.project ?? '').trim()
  const branch = (input.branch ?? '').trim()
  if (project !== '' && branch === '') throw new Error('工作域必须给分支名（跨分支共享请用 _shared）')
  if (branch === '_shared' && (input.knowledgeKind ?? '').trim() === '') {
    throw new Error('_shared 只收机制 / 约定类，请先选知识类型')
  }
  await call('reclassifyEntry', {
    path: input.path,
    project,
    branch,
    knowledgeKind: input.knowledgeKind,
    reason: input.reason ?? '界面归类',
  })
}

export async function keepEntry(path: string): Promise<void> {
  await call('keep', { path })
}

/** 恢复归档：归档 → 已确认（人表允许 archived → confirmed）。 */
export async function restoreEntry(path: string): Promise<void> {
  await call('setStatus', { path, status: 'confirmed' })
}

/** 账本的唯一开关：关闭 / 打开一条置顶。 */
export async function setPinned(path: string, pinned: boolean): Promise<void> {
  await call('setPinned', { path, pinned })
}

/** 未命中生成草稿（只进 INBOX，落档仍需人确认）。 */
export async function draftMiss(query: string): Promise<void> {
  await call('missDraft', { query })
}

/** 软删：30 天静默，不删计数。 */
export async function dismissMiss(query: string): Promise<void> {
  await call('missDismiss', { query })
}

/** 超期未验证 → 退回 should-fill（保留验证记录）。 */
export async function expireMiss(query: string): Promise<void> {
  await call('missExpire', { query, apply: true })
}

/** 记录流一行标完成 / 丢掉。 */
export async function setInboxState(lineIndex: number, state: 'done' | 'dropped'): Promise<void> {
  await call('updateInbox', { domain: 'personal', lineIndex, patch: { state } })
}

/** 声明父项目（结构变更，apply 必须显式 true）。 */
export async function declareParent(project: string, parent: string): Promise<void> {
  await call('declareParent', { project, parent, apply: true })
}

/** 拖到「待复核」：降权但保留（stale），不是删除。 */
export async function deferEntry(path: string): Promise<void> {
  await call('setStatus', { path, status: 'stale' })
}

/** 节律卡批量归档（到期退役）。 */
export async function archiveMany(paths: string[], reason = '节律：到期退役'): Promise<void> {
  if (paths.length === 0) throw new Error('没有要归档的条目')
  await call('batchArchive', { paths, reason })
}

/** 人标采纳：human（主观信号），不是未观测。 */
export async function adoptRecall(ids: string[], adopt: 'cited' | 'human', used?: boolean): Promise<void> {
  if (ids.length === 0) return
  await call('recallAdopt', { ids, adopt, used })
}

/** 可见性诊断（读）：给 cwd 时按作用域判，不给时返回三类可能原因。 */
export async function whyNotVisibleCall(cwd?: string): Promise<WhyNotVisibleView> {
  return call<WhyNotVisibleView>('whyNotVisible', cwd === undefined ? {} : { cwd })
}

/** 未召回诊断（读）：四类原因 + 改正动作。 */
export async function whyNotRecalledCall(query: string): Promise<WhyNotRecalledView> {
  return call<WhyNotRecalledView>('whyNotRecalled', { query })
}