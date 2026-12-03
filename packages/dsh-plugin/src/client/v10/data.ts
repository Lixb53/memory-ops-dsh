/**
 * v10 数据层 —— 一次取齐工作台需要的六个数据源，写操作后统一重取。
 *
 * v9 的教训：「顶条 8、中栏 5」打架，因为每个 pane 各自取数。这里一处取、
 * 一处刷新，顶条 / 动作流 / 看板 / 库页读同一份快照。
 *
 * 详情 / 证据链 / 可见性解释按需另取（只在详情视图挂载时发请求）。
 */

import { useCallback, useEffect } from 'react'

import type { BillView, InboxView, MissesView, OverviewView, RhythmView, SnapshotView } from '../api.ts'
import { useBridge, type Loaded } from '../data.ts'
import { scopeBody, useSessionProject, type ClientContextLike } from '../session-context.ts'

export interface WorkbenchData {
  snapshot: Loaded<SnapshotView>
  overview: Loaded<OverviewView>
  bill: Loaded<BillView>
  rhythm: Loaded<RhythmView>
  inbox: Loaded<InboxView>
  misses: Loaded<MissesView>
  scope: Record<string, unknown>
  cwd: string | undefined
  reloadAll: () => void
}

export function useWorkbenchData(ctx: ClientContextLike | undefined): WorkbenchData {
  const { cwd, project } = useSessionProject(ctx)
  const scope = scopeBody(cwd, project)

  const snapshot = useBridge<SnapshotView>('snapshot', scope, [cwd, project])
  const overview = useBridge<OverviewView>('overview', {}, [])
  const bill = useBridge<BillView>('bill', {}, [])
  const rhythm = useBridge<RhythmView>('rhythm', {}, [])
  const inbox = useBridge<InboxView>('inbox', { domain: 'personal' }, [])
  const misses = useBridge<MissesView>('misses', {}, [])

  const { reload: reloadSnapshot } = snapshot
  const { reload: reloadOverview } = overview
  const { reload: reloadBill } = bill
  const { reload: reloadRhythm } = rhythm
  const { reload: reloadInbox } = inbox
  const { reload: reloadMisses } = misses

  const reloadAll = useCallback(() => {
    reloadSnapshot()
    reloadOverview()
    reloadBill()
    reloadRhythm()
    reloadInbox()
    reloadMisses()
  }, [reloadSnapshot, reloadOverview, reloadBill, reloadRhythm, reloadInbox, reloadMisses])

  /**
   * 切回本页时自动重取。
   *
   * agent 与界面是两个进程写同一个库（见 store.ts 的注释），界面自己不会
   * 知道别处改了什么；没有这条，用户看到的就是「打开时那一版」——
   * 「内容不是最新的」大半来自这里。窗口获焦 / 标签页重新可见时各拉一次。
   */
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const onFocus = (): void => { reloadAll() }
    const onVisible = (): void => { if (document.visibilityState === 'visible') reloadAll() }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [reloadAll])

  return { snapshot, overview, bill, rhythm, inbox, misses, scope, cwd, reloadAll }
}

export type Phase = 'loading' | 'ready' | 'empty' | 'error'

/**
 * 四态归一：error > loading（仅首次无数据）> empty > ready。
 *
 * 注意 loading 只在**还没有任何数据**时算：手动刷新 / 切回重取时旧数据仍在，
 * 若还判成 loading，整页会闪成骨架屏（Q9「保留上次读数、标刷新中」）。
 */
export function phaseOf(sources: Loaded<unknown>[], isEmpty: boolean): Phase {
  if (sources.some(source => source.phase === 'error')) return 'error'
  if (sources.some(source => source.data === undefined)) return 'loading'
  if (isEmpty) return 'empty'
  return 'ready'
}