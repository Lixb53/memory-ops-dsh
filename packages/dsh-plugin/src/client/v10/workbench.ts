/**
 * v10 工作台 —— 1 个工作面 + 3 个投递口（投递口在别的表面，这里只管理）。
 *
 * 落地 `design/memory-bank/direction-card.md` 的锁定组合：
 *   今天=驾驶舱 · 待办=看板 · 库=双面/召回 · 节律=日历 · 详情=档案。
 *
 * 这一层只做三件事：谁在哪（路由）、选了什么、刚发生了什么（回执）。
 * 口径全部来自 `model.ts`，组件不许另算。
 */

import { useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react'

import type {
  BillView, DetailView as MemoryDetail, EntryView, EvidenceView, RecallDetailView,
  RecallLogView, WhyNotVisibleView,
} from '../api.ts'
import { useBridge, type Loaded } from '../data.ts'
import type { ClientContextLike } from '../session-context.ts'
import { consumePaneRequest, usePaneRequest } from '../pane-nav.ts'
import { MemoryIcon } from '../ui.ts'
import * as actions from './actions.ts'
import { phaseOf, useWorkbenchData, type Phase, type WorkbenchData } from './data.ts'
import {
  calendarOf, citeChartOf, clip, countsOf, domainStats, heatColor, libraryRows, memoryEntries, num, pct,
  boardColumns, rhythmJudge, squarify, tierLabel, tierOf, todayActions, todoJudge,
  type ActionButton, type ActionItem, type BoardCard, type BoardColumn, type CiteChart, type ColumnId,
  type Counts, type DomainStat, type LibraryFilter, type Tier,
} from './model.ts'
import {
  ActorTag, Badge, Btn, Donut, KV, MiniBars, StackBar, StatusBadge, TierBadge,
  h, sizeWidth,
} from './parts.ts'

type Route = 'today' | 'todo' | 'library' | 'rhythm' | 'detail'
type Face = 'content' | 'cost' | 'recall' | 'compare'

interface Notice {
  ok: boolean
  text: string
  undo?: () => void
}

type Run = (action: () => Promise<void>, success?: string, undo?: () => Promise<void>) => void

const NAV: { id: Route; label: string }[] = [
  { id: 'today', label: '今天' },
  { id: 'todo', label: '待办' },
  { id: 'library', label: '库' },
  { id: 'rhythm', label: '节律' },
]

const COST_COLOR: Record<string, string> = {
  frame: 'var(--cost-index)',
  catalog: 'var(--cost-rules)',
  pinned: 'var(--cost-resident)',
}

interface ViewCtx {
  data: WorkbenchData
  counts: Counts
  pending: boolean
  act: (button: ActionButton) => void
  run: Run
  openLedger: () => void
  go: (route: Route) => void
  openDetail: (path: string) => void
  requestReject: (path: string) => void
  /** 打开「彻底删除」确认框（不可恢复，必须写理由）。 */
  requestDelete: (path: string) => void
  /** 打开「归类 / 移动」对话框：分支归类，或移到 _shared。 */
  requestClassify: (path: string, mode: 'branch' | 'shared') => void
  /** 打开「记一条」对话框：手动新建一条记忆（默认落到本工作域）。 */
  requestCreate: () => void
  togglePin: (path: string, pinned: boolean) => void
  dropCard: (column: ColumnId, path: string) => void
  face: Face
  setFace: (face: Face) => void
  filter: LibraryFilter
  setFilter: (next: LibraryFilter) => void
}

/** 顶条图标。 */
export function PanelIcon({ size }: { size?: number }): ReactNode {
  return h(MemoryIcon, { size: typeof size === 'number' ? size : 18 })
}

/* ============================================================
 * 主面板
 * ============================================================ */

export function MemoryOpsPage(props: Record<string, unknown>): ReactNode {
  const ctx = (props as { ctx?: ClientContextLike }).ctx
  const data = useWorkbenchData(ctx)

  const [route, setRoute] = useState<Route>('today')
  const [face, setFace] = useState<Face>('content')
  const [selectedPath, setSelectedPath] = useState('')
  const [query, setQuery] = useState('')
  const [domain, setDomain] = useState('all')
  const [tier, setTier] = useState<Tier | 'all'>('all')
  const [status, setStatus] = useState('all')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [pending, setPending] = useState(false)
  const [ledgerOpen, setLedgerOpen] = useState(false)
  const [rejectPath, setRejectPath] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  /* 彻底删除：路径 + 理由。不可恢复，所以和驳回一样走对话框而不是一点就删。 */
  const [deletePath, setDeletePath] = useState('')
  const [deleteReason, setDeleteReason] = useState('')
  /* 归类 / 移动：可见性诊断里「未归类 / 分支不匹配 / 移到 _shared」的治病动作。 */
  const [classifyPath, setClassifyPath] = useState('')
  const [classifyMode, setClassifyMode] = useState<'branch' | 'shared'>('branch')
  const [classifyProject, setClassifyProject] = useState('')
  const [classifyBranch, setClassifyBranch] = useState('')
  const [classifyKind, setClassifyKind] = useState<'mechanism' | 'convention'>('mechanism')
  /* 记一条：手动新建记忆。默认预填当前会话解析出的项目 / 分支。 */
  const [composeOpen, setComposeOpen] = useState(false)
  const [composeScope, setComposeScope] = useState<'work' | 'personal'>('work')
  const [composeProject, setComposeProject] = useState('')
  const [composeBranch, setComposeBranch] = useState('main')
  const [composeKind, setComposeKind] = useState('convention')
  const [composeTitle, setComposeTitle] = useState('')
  const [composeBody, setComposeBody] = useState('')

  const busy = useRef(false)

  /*
   * 跨表面跳转：会话 tab 的「去待办」写一个 pane 请求，这里消费并映射到 v10 工作面。
   * 旧的分区名（memory / health / capture）在这里翻译，别处不再出现第二套映射。
   */
  const requestedPane = usePaneRequest()
  useEffect(() => {
    const next = consumePaneRequest()
    if (next === undefined) return
    const map: Record<string, Route> = { today: 'today', todo: 'todo', memory: 'library', health: 'rhythm', capture: 'todo' }
    setNotice(null)
    setRoute(map[next] ?? 'today')
  }, [requestedPane])

  const run: Run = useCallback((action, success, undo) => {
    if (busy.current) return
    busy.current = true
    setPending(true)
    void action()
      .then(() => {
        setNotice(success === undefined
          ? null
          : {
            ok: true,
            text: success,
            undo: undo === undefined ? undefined : () => {
              void undo()
                .then(() => { setNotice({ ok: true, text: '已撤销' }); data.reloadAll() })
                .catch((error: unknown) => { setNotice({ ok: false, text: actions.hintOf(error) }) })
            },
          })
        data.reloadAll()
      })
      .catch((error: unknown) => { setNotice({ ok: false, text: actions.hintOf(error) }) })
      .finally(() => { busy.current = false; setPending(false) })
  }, [data])

  const act: (button: ActionButton) => void = useCallback((button) => {
    const { kind, path, query: missQuery, lineIndex } = button
    if (kind === 'open-detail') {
      if (path !== undefined) { setSelectedPath(path); setRoute('detail') }
      return
    }
    if (kind === 'open-ledger') { setLedgerOpen(true); return }
    if (kind === 'goto-library') { setRoute('library'); return }
    if (kind === 'goto-todo') { setRoute('todo'); return }
    if (kind === 'goto-rhythm') { setRoute('rhythm'); return }
    if (kind === 'confirm' && path !== undefined) { run(async () => { await actions.confirmEntry(path) }, '已确认 · 进入检索与推送通道'); return }
    if (kind === 'reject' && path !== undefined) { setRejectPath(path); setRejectReason(''); return }
    if (kind === 'archive' && path !== undefined) { run(async () => { await actions.archiveEntry(path) }, '已归档（未删除，可追溯）'); return }
    if (kind === 'keep' && path !== undefined) { run(async () => { await actions.keepEntry(path) }, '已再留 90 天'); return }
    if (kind === 'restore' && path !== undefined) { run(async () => { await actions.restoreEntry(path) }, '已恢复为已确认'); return }
    if (kind === 'undo-reject' && path !== undefined) { run(async () => { await actions.undoReject(path) }, '已撤销驳回 · 回到「已强化」(0.7)'); return }
    if (kind === 'draft' && missQuery !== undefined) { run(async () => { await actions.draftMiss(missQuery) }, '草稿已写进 INBOX · 落档仍要你点头'); return }
    if (kind === 'dismiss' && missQuery !== undefined) { run(async () => { await actions.dismissMiss(missQuery) }, '30 天内不再出现（计数保留）'); return }
    if (kind === 'expire' && missQuery !== undefined) { run(async () => { await actions.expireMiss(missQuery) }, '已退回待补库（验证记录保留）'); return }
    if (kind === 'done' && lineIndex !== undefined) { run(async () => { await actions.setInboxState(lineIndex, 'done') }, '已标完成'); return }
    if (kind === 'drop' && lineIndex !== undefined) { run(async () => { await actions.setInboxState(lineIndex, 'dropped') }, '已丢掉'); return }
  }, [run])

  const togglePin = useCallback((path: string, pinned: boolean) => {
    run(
      async () => { await actions.setPinned(path, pinned) },
      pinned ? '已打开置顶（每个请求都会为它付费）' : '已关闭置顶（每个请求少付一次）',
      async () => { await actions.setPinned(path, !pinned) },
    )
  }, [run])

  const dropCard = useCallback((column: ColumnId, path: string) => {
    if (column === 'review') { run(async () => { await actions.deferEntry(path) }, '已标待复核（降权保留）'); return }
    if (column === 'archived') { run(async () => { await actions.archiveEntry(path) }, '已归档（未删除）'); return }
  }, [run])

  const counts = countsOf({
    snapshot: data.snapshot.data,
    overview: data.overview.data,
    bill: data.bill.data,
    inbox: data.inbox.data,
    misses: data.misses.data,
    rhythm: data.rhythm.data,
  })

  const filter: LibraryFilter = { domain, tier, status, query }
  const viewCtx: ViewCtx = {
    data, counts, pending, act, run,
    openLedger: () => { setLedgerOpen(true) },
    go: (next) => { setNotice(null); setRoute(next) },
    openDetail: (path) => { setNotice(null); setSelectedPath(path); setRoute('detail') },
    requestReject: (path) => { setRejectPath(path); setRejectReason('') },
    requestDelete: (path) => { setDeletePath(path); setDeleteReason('') },
    requestClassify: (path, mode) => {
      const entry = memoryEntries(data.snapshot.data).find(item => item.path === path)
      setClassifyPath(path)
      setClassifyMode(mode)
      setClassifyProject(entry?.project ?? '')
      setClassifyBranch(mode === 'shared' ? '_shared' : (entry?.branch ?? 'main'))
      setClassifyKind('mechanism')
    },
    requestCreate: () => {
      /** 默认作用域 = 本会话解析出的工作域；解析不出来就退回个人域，不留一个填不满的空项目名。 */
      const scope = data.snapshot.data?.scope
      const project = scope?.project ?? ''
      setComposeTitle('')
      setComposeBody('')
      setComposeKind('convention')
      setComposeProject(project)
      setComposeBranch(scope?.branch ?? 'main')
      setComposeScope(project === '' ? 'personal' : 'work')
      setComposeOpen(true)
    },
    togglePin, dropCard,
    face, setFace,
    filter,
    setFilter: (next) => { setDomain(next.domain); setTier(next.tier); setStatus(next.status); setQuery(next.query) },
  }

  const openReject = rejectPath !== ''
  const submitReject = (): void => {
    const path = rejectPath
    const reason = rejectReason.trim()
    if (path === '' || reason === '') return
    setRejectPath('')
    setRejectReason('')
    run(
      async () => { await actions.rejectEntry(path, reason) },
      '已驳回 · 30 天静默（可撤销）',
      async () => { await actions.undoReject(path) },
    )
  }

  /* 彻底删除：不可恢复，成功后退回库（这条已经不存在了，留在详情会读不到）。 */
  const openDelete = deletePath !== ''
  const submitDelete = (): void => {
    const path = deletePath
    const reason = deleteReason.trim()
    if (path === '' || reason === '') return
    setDeletePath('')
    setDeleteReason('')
    run(async () => {
      await actions.deleteEntry(path, reason)
      setNotice(null)
      setRoute('library')
      setSelectedPath('')
    }, '已彻底删除 · 只剩事件流里那条记录')
  }

  /* 归类 / 移动：搬完文件路径就变了，留在旧详情会 404 → 回到库。 */
  const openClassify = classifyPath !== ''
  const closeClassify = (): void => { setClassifyPath('') }
  const submitClassify = (): void => {
    const path = classifyPath
    if (path === '') return
    const project = classifyProject.trim()
    const branch = classifyMode === 'shared' ? '_shared' : classifyBranch.trim()
    setClassifyPath('')
    run(async () => {
      await actions.reclassifyEntry({
        path,
        project,
        branch,
        knowledgeKind: branch === '_shared' ? classifyKind : undefined,
        reason: `界面归类：${project === '' ? '个人域' : `${project}/${branch}`}`,
      })
      setRoute('library')
      setSelectedPath('')
    }, '已归类 · 可见范围按新目录重算')
  }

  /*
   * 记一条：手动新建记忆。
   *
   * 为什么需要这个入口：投递口（/remember、快速捕获）只写 INBOX 记录流，
   * 而「记一条本工作域的规则」要的是直接落成档案条目。v9 的「今天 · 随手记」
   * 和 ui.md 的 `new-in-branch` 都没移植到 v10，于是面板里一条写入口都没有。
   */
  const openCompose = composeOpen
  const submitCompose = (): void => {
    const title = composeTitle.trim()
    if (title === '') return
    const project = composeScope === 'work' ? composeProject.trim() : ''
    const branch = composeScope === 'work' ? composeBranch.trim() : ''
    setComposeOpen(false)
    run(async () => {
      await actions.createMemory({
        title,
        body: composeBody,
        project,
        branch,
        knowledgeKind: composeKind,
      })
    }, `已记入${project === '' ? '个人域' : `工作域 · ${project}/${branch}`}`)
  }

  /* 账本抽屉：Esc 关闭。 */
  useEffect(() => {
    if (!ledgerOpen) return
    const onKey = (event: { key: string }): void => { if (event.key === 'Escape') setLedgerOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [ledgerOpen])

  let content: ReactNode
  if (route === 'todo') content = h(TodoView, { ctx: viewCtx })
  else if (route === 'library') content = h(LibraryView, { ctx: viewCtx })
  else if (route === 'rhythm') content = h(RhythmView, { ctx: viewCtx })
  else if (route === 'detail') content = h(DetailRoute, { ctx: viewCtx, path: selectedPath })
  else content = h(TodayView, { ctx: viewCtx })

  const activeRoute: Route = route === 'detail' ? 'library' : route

  /* 主题不在这里定：亮/暗由宿主 body[data-ds-dark-theme] 驱动（见 v10/styles.ts）。
     早先这里写死 data-theme="dark"，但没有任何样式消费它，界面因此永远暗色。 */
  return h('div', { className: 'mo10', 'data-route': route },
    h(Topbar, {
      route: activeRoute,
      resident: counts.resident,
      query,
      onQuery: (value: string) => { setQuery(value); setRoute(value === '' ? route : 'library') },
      onNav: (next: Route) => { setNotice(null); setRoute(next) },
      onLedger: () => { setLedgerOpen(true) },
      onRefresh: data.reloadAll,
    }),
    notice === null ? null : h('div', { className: 'mo10-notice', 'data-tone': notice.ok ? 'ok' : 'err', role: 'status' },
      h('span', null, notice.text),
      notice.undo === undefined ? null : h('button', { type: 'button', onClick: notice.undo }, '撤销')),
    h('main', { className: 'mo10-main', id: 'mo10-pane' }, content),
    ledgerOpen ? h(LedgerDrawer, {
      bill: data.bill.data,
      catalog: catalogFrom(data),
      pending,
      onClose: () => { setLedgerOpen(false) },
      onToggle: togglePin,
    }) : null,
    openReject ? h(RejectDialog, {
      reason: rejectReason,
      onReason: setRejectReason,
      onCancel: () => { setRejectPath(''); setRejectReason('') },
      onConfirm: submitReject,
    }) : null,
    openDelete ? h(DeleteDialog, {
      reason: deleteReason,
      onReason: setDeleteReason,
      onCancel: () => { setDeletePath(''); setDeleteReason('') },
      onConfirm: submitDelete,
    }) : null,
    openClassify ? h(ClassifyDialog, {
      path: classifyPath,
      mode: classifyMode,
      project: classifyProject,
      branch: classifyBranch,
      knowledgeKind: classifyKind,
      onProject: setClassifyProject,
      onBranch: setClassifyBranch,
      onKind: setClassifyKind,
      onCancel: closeClassify,
      onConfirm: submitClassify,
    }) : null,
    openCompose ? h(ComposeDialog, {
      scope: composeScope,
      project: composeProject,
      branch: composeBranch,
      kind: composeKind,
      title: composeTitle,
      body: composeBody,
      onScope: setComposeScope,
      onProject: setComposeProject,
      onBranch: setComposeBranch,
      onKind: setComposeKind,
      onTitle: setComposeTitle,
      onBody: setComposeBody,
      onCancel: () => { setComposeOpen(false) },
      onConfirm: submitCompose,
    }) : null)
}

/* ============================================================
 * 顶条
 * ============================================================ */

function Topbar({ route, resident, query, onQuery, onNav, onLedger, onRefresh }: {
  route: Route
  resident: number | null
  query: string
  onQuery: (value: string) => void
  onNav: (route: Route) => void
  onLedger: () => void
  onRefresh: () => void
}): ReactNode {
  return h('header', { className: 'mo10-topbar' },
    h('div', { className: 'mo10-brand' }, h('span', { className: 'mo10-mark', 'aria-hidden': 'true' }, MemoryIcon({ size: 13 })), '记忆库'),
    h('nav', { className: 'mo10-nav', role: 'tablist', 'aria-label': '工作面' },
      NAV.map(item => h('button', {
        key: item.id,
        type: 'button',
        role: 'tab',
        className: `mo10-navbtn${route === item.id ? ' on' : ''}`,
        'aria-selected': route === item.id ? 'true' : 'false',
        onClick: () => { onNav(item.id) },
      }, item.label))),
    h('div', { className: 'mo10-grow' }),
    h('label', { className: 'mo10-search' },
      h('span', { 'aria-hidden': 'true' }, '⌕'),
      h('input', {
        type: 'search',
        value: query,
        placeholder: '搜索记忆 / 命令',
        'aria-label': '搜索记忆或命令',
        onChange: (event: { target: { value: string } }) => { onQuery(event.target.value) },
      })),
    h('button', {
      type: 'button', className: 'mo10-ledgerbtn', onClick: onRefresh,
      title: '重新扫描磁盘，取最新数据（切回本页时也会自动刷新）',
      'aria-label': '刷新记忆库数据',
    }, '刷新'),
    h('button', {
      type: 'button', className: 'mo10-ledgerbtn', onClick: onLedger,
      title: '账本：每请求成本拆成可关的行',
    }, '账本 ', h('b', null, num(resident))),
    /* 原来最右侧有个纯装饰的「我」头像按钮：没有点击行为，却占着黄金位置，已删。 */
    )
}

/* ============================================================
 * 通用块
 * ============================================================ */

function StateBlock({ phase, retry, title, text }: {
  phase: 'loading' | 'error' | 'empty'
  retry: () => void
  title: string
  text: string
}): ReactNode {
  if (phase === 'loading') {
    return h('div', { className: 'mo10-skel', 'aria-label': '读取中' },
      Array.from({ length: 5 }, (_, index) => h('i', { key: index })))
  }
  return h('div', { className: 'mo10-state', role: phase === 'error' ? 'alert' : 'status' },
    h('h3', null, title),
    h('p', null, text),
    phase === 'error' ? Btn({ label: '重试', onClick: retry }) : null)
}

function panel(title: string, note: string, body: ReactNode): ReactNode {
  return h('section', { className: 'mo10-panel' },
    h('div', { className: 'mo10-panel-h' }, h('span', null, title), h('span', { className: 'mo10-hint' }, note)),
    body)
}

function badges(items: { label: string; cls: string }[]): ReactNode {
  return h('span', { style: { display: 'inline-flex', gap: 6, flexWrap: 'wrap' } },
    items.map((item, index) => h(Badge, { key: index, label: item.label, cls: item.cls })))
}

/* ============================================================
 * 今天
 * ============================================================ */

function TodayView({ ctx }: { ctx: ViewCtx }): ReactNode {
  const { data, counts, act, openLedger, togglePin, pending } = ctx
  const phase: Phase = phaseOf([data.snapshot, data.overview, data.bill, data.misses, data.rhythm], counts.entries === 0 && counts.flow === 0)
  const bill = data.bill.data
  const rows = bill?.rows ?? []
  const total = bill?.total ?? counts.resident ?? 0

  /*
   * T0：每请求成本（第一指标，不该需要用户去找）。
   *
   * 它必须在 empty 时也露面：这个成本是「每个请求都要付」的，库空不改变它
   * （框架 171 照付）。早先把「空库」当整页空态、直接 return StateBlock，
   * 结果连常驻账本一起吞掉——用户只看到「现在没有压着的事」，看不到自己
   * 每请求在付多少钱，也就无从关掉不需要的部分。
   */
  const costStrip = h('section', { className: 'mo10-coststrip', 'aria-label': '每请求常驻成本' },
    h('div', null,
      h('div', { className: 'label' }, '每请求常驻成本'),
      h('div', { className: 'big' }, num(total), ' ', h('small', null, 'tokens / 请求')),
      h('div', { className: 'label' },
        counts.injected === null ? '置顶注入段算不出来（—）' : `其中 ${num(counts.injected)} 当前可关`)),
    h('div', null,
      StackBar({ segments: rows.map(row => ({ value: row.tokens, color: COST_COLOR[row.id] ?? 'var(--cost-index)' })) }),
      h('div', { className: 'mo10-legend' },
        rows.map(row => h('span', { key: row.id },
          h('span', { className: 'mo10-lg', style: { background: COST_COLOR[row.id] ?? 'var(--cost-index)' } }),
          row.name, ' ', h('b', null, num(row.tokens)))))),
    h('div', { className: 'mo10-grow' }),
    Btn({
      label: `查看成本明细 · ${num(bill?.closableRows ?? 0)} 行可关 →`,
      onClick: openLedger,
      primary: true,
    }))

  if (phase === 'error' || phase === 'loading') {
    return StateBlock({
      phase: phase === 'error' ? 'error' : 'loading',
      retry: data.reloadAll,
      title: phase === 'error' ? '读不到今天的数据' : '正在读取今天的数据',
      text: phase === 'error'
        ? '桥没有返回数据。库文件还在，重取一次就好。'
        : '正在从磁盘取快照、总览与账本。',
    })
  }

  /* 空库不是「没有成本」：把常驻账本留在首屏，其余说真话不凑数。 */
  if (phase === 'empty') {
    return h('div', { className: 'mo10-today' },
      costStrip,
      StateBlock({
        phase: 'empty',
        retry: data.reloadAll,
        title: '现在没有压着的事',
        text: '待拍板 0 条、流转中 0 条、待补库 0 条——但每请求成本照付，见上。',
      }))
  }

  const items = todayActions({
    snapshot: data.snapshot.data, overview: data.overview.data, bill, inbox: data.inbox.data,
    misses: data.misses.data, rhythm: data.rhythm.data,
  })
  const misses = data.misses.data
  const overview = data.overview.data
  const retireCount = counts.retire
  const staleCount = counts.stale
  const fillCount = counts.fillable
  const pendingCount = counts.pending
  const rejectedSilent = counts.rejectedSilent

  return h('div', { className: 'mo10-today' },
    costStrip,

    h('div', { className: 'mo10-kpis' },
      kpi('命中率', pct(overview?.kpi.hitRate), '近 30 天 · 观察目标',
        Donut({ value: overview?.kpi.hitRate ?? null, size: 52 })),
      kpi('过期率', pct(overview?.kpi.expireRate), '逐月下降目标',
        Donut({ value: overview?.kpi.expireRate ?? null, size: 52, color: 'var(--status-danger)' })),
      kpi('待你处理', `${num(pendingCount + staleCount + rejectedSilent)} 条`, '待拍板 / 待复核 / 已驳回',
        MiniBars({ values: [pendingCount, staleCount, rejectedSilent], width: 62, height: 30 })),
      kpi('本周维护', `${num(counts.cards)} 件`, `到期 ${num(retireCount)} · 补库 ${num(fillCount)}`,
        MiniBars({ values: [retireCount, staleCount, fillCount], width: 62, height: 30, color: 'var(--cost-resident)' }))),

    h('div', { className: 'mo10-main2' },
      panel('今天该做什么', '每条线索都落到一个动作',
        h('div', { className: 'mo10-panel-b', style: { padding: '4px 10px', overflow: 'auto' } },
          items.length === 0
            ? h('div', { className: 'mo10-muted', style: { padding: 26, textAlign: 'center' } },
              '今天没有需要你处理的事 —— 空态说真话，不凑数。')
            : items.map(item => actionRow(item, act)))),
      h('div', { className: 'mo10-rightcol' },
        panel('每请求成本 · 逐条明细', '只展示与建议',
          h('div', { className: 'mo10-panel-b', style: { paddingTop: 6 } },
            ledgerRows(rows, data, pending, togglePin, openLedger))),
        panel('召回健康', '搜到 ≠ 用到',
          h('div', { className: 'mo10-panel-b' },
            h('div', { className: 'mo10-health3', style: { marginBottom: 12 } },
              Donut({ value: overview?.kpi.hitRate ?? null, size: 72 }),
              h('div', null,
                KV({ label: '命中率', value: pct(overview?.kpi.hitRate) }),
                KV({ label: '未命中总数', value: num(misses?.total ?? null) }))),
            h('div', { className: 'mo10-sec', style: { marginBottom: 8 } }, '过期漏斗'),
            funnelRow('在用', counts.confirmed, Math.max(1, counts.entries), 'var(--cost-index)'),
            funnelRow('标灰', counts.stale, Math.max(1, counts.entries), 'var(--status-warn)'),
            funnelRow('已归档', counts.archived, Math.max(1, counts.entries), 'var(--text-muted)'),
            h('div', { className: 'mo10-sec', style: { margin: '14px 0 6px' } }, '未命中按状态'),
            missingBars(misses)))))
  )
}

function kpi(label: string, value: string, sub: string, viz: ReactNode): ReactNode {
  return h('div', { className: 'mo10-kpi' },
    h('div', { className: 'label' }, label),
    h('div', { className: 'val' }, value),
    h('div', { className: 'sub' }, sub),
    h('div', { className: 'viz' }, viz))
}

function actionRow(item: ActionItem, act: (button: ActionButton) => void): ReactNode {
  const tone = item.tone === 'err' ? 'var(--status-danger-strong)' : item.tone === 'warn' ? 'var(--tier-inference-dot)' : 'var(--text-muted)'
  return h('div', { key: item.id, className: 'mo10-act' },
    h('span', { className: 'mo10-dot', style: { background: tone } }),
    h('div', { className: 'txt' },
      h('div', { className: 't' }, item.title),
      h('div', { className: 'm' }, badges(item.badges), h('span', null, item.meta))),
    h('div', { className: 'mo10-impact' }, item.impact),
    h('div', { className: 'mo10-actbtns' },
      item.buttons.map((button, index) => h(Btn, {
        key: index,
        label: button.label,
        primary: button.primary === true,
        small: true,
        onClick: () => { act(button) },
      }))))
}

/**
 * 逐 skill 的 description 成本。
 *
 * 优先用 `overview.resident.items` 的 catalog 桶——它早就按 skill 拆好了，
 * 老宿主也一直返回，所以不重启进程也能显示明细；`bill.catalogEntries`
 * 作为回退（宿主更新后两者一致）。
 */
function catalogFrom(data: WorkbenchData): { name: string; tokens: number }[] {
  const items = data.overview.data?.resident.items ?? []
  const fromOverview = items
    .filter(item => item.kind === 'catalog')
    .map(item => ({ name: item.title, tokens: item.tokens }))
  const list = fromOverview.length > 0 ? fromOverview : (data.bill.data?.catalogEntries ?? [])
  return [...list].sort((a, b) => b.tokens - a.tokens)
}

function ledgerRows(rows: BillView['rows'], data: WorkbenchData, pending: boolean, toggle: (path: string, pinned: boolean) => void, openLedger: () => void): ReactNode {
  const bill = data.bill.data
  const max = Math.max(1, ...rows.map(row => row.tokens))
  const catalogEntries = catalogFrom(data)
  const maxSkill = Math.max(1, ...catalogEntries.map(entry => entry.tokens))
  return h('div', null,
    rows.map(row => h('div', { key: row.id, className: `mo10-lrow${row.tokens === 0 ? ' mo10-off' : ''}` },
      h('span', { className: 'mo10-dot', style: { background: COST_COLOR[row.id] ?? 'var(--cost-index)' } }),
      h('span', { className: 'nm', title: `${row.name} · ${row.detail}` }, row.name),
      h('div', { className: 'bar' },
        h('div', { className: 'mo10-tinybar' },
          h('i', { style: { width: `${(row.tokens / max * 100).toFixed(0)}%`, background: COST_COLOR[row.id] ?? 'var(--cost-index)' } }))),
      h('span', { className: 'tk' }, num(row.tokens)),
      row.closable
        ? Btn({ label: '账本', small: true, onClick: openLedger })
        : h('span', { className: 'tk', style: { width: 26, textAlign: 'center' } }, '—'))),
    /* skill description 逐条：catalog 行通常是常驻前缀里最大的一块，只报总数看不出该关谁。 */
    catalogEntries.length > 0
      ? h('div', null,
        h('div', { className: 'mo10-sec', style: { margin: '12px 0 4px' } }, 'skill description 明细 · 停用对应 skill 即省'),
        catalogEntries.map(entry => h('div', { key: entry.name, className: 'mo10-lrow' },
          h('span', { className: 'mo10-dot', style: { background: 'var(--cost-rules)' } }),
          h('span', { className: 'nm', title: entry.name }, entry.name),
          h('div', { className: 'bar' },
            h('div', { className: 'mo10-tinybar' }, h('i', { style: { width: `${(entry.tokens / maxSkill * 100).toFixed(0)}%`, background: 'var(--cost-rules)' } }))),
          h('span', { className: 'tk' }, num(entry.tokens)),
          h('span', { className: 'tk', style: { width: 26, textAlign: 'center' } }, '—'))))
      : null,
    bill !== undefined && bill.pinnedEntries.length > 0
      ? h('div', null,
        h('div', { className: 'mo10-sec', style: { margin: '12px 0 4px' } }, '置顶逐条 · 关掉立刻省'),
        bill.pinnedEntries.map(entry => h('div', { key: entry.path, className: 'mo10-lrow' },
          h('span', { className: 'mo10-dot', style: { background: 'var(--cost-resident)' } }),
          h('span', { className: 'nm', title: entry.title }, entry.title),
          h('div', { className: 'bar' },
            h('div', { className: 'mo10-tinybar' }, h('i', { style: { width: '100%', background: 'var(--cost-resident)' } }))),
          h('span', { className: 'tk' }, num(entry.tokens)),
          Btn({ label: '关', small: true, disabled: pending, onClick: () => { toggle(entry.path, false) } }))))
      : null,
    bill !== undefined && rows.length > 0
      ? h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 8, lineHeight: 1.5 } },
        'skill 与框架要用户去外部调整（在 Plugins / skills 里停用插件或精简 description）；置顶是唯一能在本面板直接关的行。')
      : null)
}

function funnelRow(label: string, value: number, denominator: number, color: string): ReactNode {
  return h('div', { className: 'mo10-fn' },
    h('span', { className: 'fl' }, label),
    h('div', { className: 'fb', style: { width: `${Math.max(4, Math.min(100, value / denominator * 100))}%`, background: color } }),
    h('span', { className: 'fv' }, num(value)))
}

function missingBars(misses: WorkbenchData['misses']['data']): ReactNode {
  if (misses === undefined) return h('span', { className: 'mo10-muted' }, '—')
  const counts = misses.counts as Record<string, number>
  return h('div', null,
    ['observing', 'should-fill', 'drafting', 'verifying', 'verified'].map(stage => h('div', { key: stage, className: 'mo10-brow' },
      h('span', { className: 'bl' }, stageName(stage)),
      h('div', { className: 'bt' }, h('i', {
        style: {
          width: `${Math.min(100, (counts[stage] ?? 0) / Math.max(1, misses.total) * 100)}%`,
          background: stage === 'should-fill' ? 'var(--status-danger-strong)' : 'var(--cost-resident)',
        },
      })),
      h('span', { className: 'bv' }, num(counts[stage] ?? 0)))))
}

function stageName(stage: string): string {
  if (stage === 'observing') return '观察中'
  if (stage === 'should-fill') return '该补了'
  if (stage === 'drafting') return '草稿'
  if (stage === 'verifying') return '验证中'
  return '已验证'
}

/* ============================================================
 * 待办（看板）
 * ============================================================ */

function TodoView({ ctx }: { ctx: ViewCtx }): ReactNode {
  const { data, counts, act, dropCard, openDetail } = ctx
  const phase: Phase = phaseOf([data.snapshot, data.inbox, data.misses], counts.pending + counts.stale + counts.rejectedSilent + counts.fillable + counts.flow === 0)
  if (phase !== 'ready') {
    return StateBlock({
      phase: phase === 'error' ? 'error' : phase === 'empty' ? 'empty' : 'loading',
      retry: data.reloadAll,
      title: phase === 'error' ? '读不到待办' : '三段都空了',
      text: phase === 'error' ? '桥没有返回数据。待办不会消失——库文件还在。' : '待拍板 0、流转中 0、待补库 0。空段不隐藏，也不凑数。',
    })
  }
  const columns = boardColumns({ snapshot: data.snapshot.data, inbox: data.inbox.data, misses: data.misses.data })
  return h('div', { className: 'mo10-boardwrap' },
    h('div', { className: 'mo10-subbar' },
      h('h2', null, '待办 · 按状态流转'),
      h('span', { className: 'mo10-chip' }, '拖拽卡片跨列流转（也可用卡片按钮）'),
      h('div', { className: 'mo10-grow' }),
      h('span', { className: 'mo10-muted', style: { fontSize: 'var(--fs-sm)' } }, todoJudge(counts))),
    h('div', { className: 'mo10-board' },
      columns.map(column => h(BoardColumnView, { key: column.id, column, act, dropCard, openDetail }))))
}

function BoardColumnView({ column, act, dropCard, openDetail }: {
  column: BoardColumn
  act: (button: ActionButton) => void
  dropCard: (column: ColumnId, path: string) => void
  openDetail: (path: string) => void
}): ReactNode {
  const [over, setOver] = useState(false)
  const accepts = column.id === 'review' || column.id === 'archived'
  return h('section', {
    className: `mo10-col${over ? ' drop' : ''}`,
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (!accepts) return
      event.preventDefault()
      setOver(true)
    },
    onDragLeave: () => { setOver(false) },
    onDrop: (event: DragEvent<HTMLElement>) => {
      setOver(false)
      if (!accepts) return
      event.preventDefault()
      const path = event.dataTransfer.getData('text/mo10-path')
      if (path !== '') dropCard(column.id, path)
    },
  },
  h('div', { className: 'mo10-col-h' },
    h('span', { className: 'nm' }, column.name),
    h('span', { className: 'cnt', style: { background: column.color } }, num(column.cards.length)),
    h('span', { className: 'vol' }, column.volume > 0 ? `${num(column.volume)} tok` : '')),
  h('div', { className: 'mo10-colbar', style: { background: column.color } }),
  h('div', { className: 'mo10-cards' },
    column.cards.length === 0
      ? h('div', { className: 'mo10-bempty' }, column.emptyText)
      : column.cards.map(card => h(BoardCardView, { key: card.id, card, act, openDetail }))))
}

function BoardCardView({ card, act, openDetail }: {
  card: BoardCard
  act: (button: ActionButton) => void
  openDetail: (path: string) => void
}): ReactNode {
  const [dragging, setDragging] = useState(false)
  const max = 400
  return h('div', {
    className: `mo10-card${card.info ? ' info' : ''}${dragging ? ' dragging' : ''}`,
    draggable: !card.info && card.path !== undefined,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      if (card.path === undefined) return
      event.dataTransfer.setData('text/mo10-path', card.path)
      setDragging(true)
    },
    onDragEnd: () => { setDragging(false) },
    onClick: card.path === undefined ? undefined : () => { openDetail(card.path!) },
  },
  h('div', { className: 'mo10-bhead' },
    h('div', { className: 'bt' }, card.title),
    card.info ? null : h('span', { className: 'mo10-grip', 'aria-hidden': 'true', title: '拖动' }, '⠿')),
  h('div', { className: 'bmeta' },
    TierBadge({ tier: card.tier }),
    StatusBadge({ status: card.status })),
  card.tokens === null ? null : h('div', { className: 'brow2' },
    h('span', { className: 'blab' }, '体积'),
    h('span', { className: 'tb2bar' }, h('i', { style: { width: sizeWidth(card.tokens, max) } })),
    h('span', { className: 'bnum' }, num(card.tokens))),
  card.cites === null ? null : h('div', { className: 'brow2' },
    h('span', { className: 'blab' }, card.info ? '次数' : '引用'),
    h('span', { className: 'bnum' }, `${num(card.cites)} ${card.info ? '次' : '次'}`)),
  h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', lineHeight: 1.5 } }, card.meta),
  h('div', { className: 'bacts', onClick: (event: { stopPropagation(): void }) => { event.stopPropagation() } },
    card.actions.map((button, index) => h(Btn, {
      key: index,
      label: button.label,
      primary: button.primary === true,
      small: true,
      onClick: () => { act(button) },
    }))))
}

/* ============================================================
 * 库（内容面 / 成本面 / 召回面 / 对照）
 * ============================================================ */

function LibraryView({ ctx }: { ctx: ViewCtx }): ReactNode {
  const { data, counts, filter, setFilter, face, setFace, openDetail, togglePin, pending, requestCreate } = ctx
  const recallLog = useBridge<RecallLogView>('recallLog', { limit: 50 }, [])
  const phase: Phase = phaseOf([data.snapshot], counts.entries === 0)
  if (phase === 'error') {
    return StateBlock({ phase: 'error', retry: data.reloadAll, title: '读不到库', text: '桥没有返回数据。库文件还在。' })
  }
  if (phase === 'loading') {
    return StateBlock({ phase: 'loading', retry: data.reloadAll, title: '读取中', text: '正在扫描库。' })
  }

  const entries = memoryEntries(data.snapshot.data)
  const stats = domainStats(entries)
  const rows = libraryRows(entries, filter, face === 'cost' ? 'cost' : 'content')
  if (counts.entries === 0 && filter.query === '' && filter.domain === 'all') {
    return h('div', { className: 'mo10-lib' },
      h('div', { className: 'mo10-subbar' }, h('h2', null, '我到底有什么？'),
        /* 空库也要能写第一条：没有这个入口，空态就是死胡同。 */
        Btn({ label: '＋ 记一条', primary: true, small: true, onClick: requestCreate })),
      h(VisibilityExplainer, { ctx }))
  }

  return h('div', { className: 'mo10-lib' },
    h('div', { className: 'mo10-subbar' },
      h('h2', null, '我到底有什么？'),
      Btn({ label: '＋ 记一条', primary: true, small: true, onClick: requestCreate }),
      h('div', { className: 'mo10-seg', role: 'tablist', 'aria-label': '库视图' },
        ([['content', '内容面'], ['cost', '成本面'], ['recall', '召回面'], ['compare', '对照']] as [Face, string][]).map(([id, label]) => h('button', {
          key: id,
          type: 'button',
          role: 'tab',
          className: face === id ? 'on' : '',
          'aria-selected': face === id ? 'true' : 'false',
          onClick: () => { setFace(id) },
        }, label))),
      h('span', { className: 'mo10-chip' }, `${filter.domain === 'all' ? '全部域' : filter.domain}`),
      h('span', { className: 'mo10-chip' }, filter.tier === 'all' ? '全部层级' : tierLabel(filter.tier)),
      h('div', { className: 'mo10-grow' }),
      h('span', { className: 'mo10-muted', style: { fontSize: 'var(--fs-sm)' } }, `${num(rows.length)} / ${num(entries.length)} 条 · 排序：${face === 'cost' ? '体积 ↓' : '引用 ↓'}`)),
    h('div', { className: 'mo10-libbody' },
      h(LibraryFilters, { stats, entries, filter, onFilter: setFilter }),
      face === 'recall'
        ? h(RecallFace, { ctx, log: recallLog })
        : face === 'compare'
          ? h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 12, minHeight: 0 } },
            h(LibraryList, { rows, openDetail }),
            h('div', { className: 'mo10-costpane', style: { display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflow: 'auto' } },
              h(CostMap, { stats, ctx }),
              panel('每请求成本 · 逐条明细', '只展示与建议',
                h('div', { className: 'mo10-panel-b', style: { paddingTop: 6 } },
                  ledgerRows(data.bill.data?.rows ?? [], data, pending, togglePin, ctx.openLedger)))))
          : face === 'cost'
            ? h('div', { className: 'mo10-costpane' },
              h(CostMap, { stats, ctx }),
              panel('每请求成本 · 逐条明细', '只展示与建议',
                h('div', { className: 'mo10-panel-b', style: { paddingTop: 6 } },
                  ledgerRows(data.bill.data?.rows ?? [], data, pending, togglePin, ctx.openLedger))))
            : h(LibraryList, { rows, openDetail })))
}

function LibraryFilters({ stats, entries, filter, onFilter }: {
  stats: DomainStat[]
  entries: EntryView[]
  filter: LibraryFilter
  onFilter: (filter: LibraryFilter) => void
}): ReactNode {
  const maxTokens = Math.max(1, ...stats.map(item => item.tokens))
  const tiers: { id: Tier | 'all'; label: string }[] = [
    { id: 'all', label: '全部' }, { id: 'fact', label: '事实' }, { id: 'principle', label: '原则' }, { id: 'inference', label: '推断' },
  ]
  function tierCount(id: Tier | 'all'): number {
    return id === 'all' ? entries.length : entries.filter(entry => tierOf(entry) === id).length
  }
  return h('aside', { className: 'mo10-filters' },
    h('div', { className: 'mo10-fbox' },
      h('div', { className: 'mo10-sec' }, '按域'),
      h('button', {
        type: 'button', className: `mo10-fitem${filter.domain === 'all' ? ' on' : ''}`,
        onClick: () => { onFilter({ ...filter, domain: 'all' }) },
      }, h('span', { style: { width: 62 } }, '全部'),
      h('span', { className: 'fb' }, h('i', { style: { width: '100%' } })),
      h('span', { className: 'fc' }, num(entries.length))),
      stats.map(item => h('button', {
        key: item.domain,
        type: 'button',
        className: `mo10-fitem${filter.domain === item.domain ? ' on' : ''}`,
        onClick: () => { onFilter({ ...filter, domain: item.domain }) },
      }, h('span', { style: { width: 62 } }, item.domain),
      h('span', { className: 'fb' }, h('i', { style: { width: `${(item.tokens / maxTokens * 100).toFixed(0)}%` } })),
      h('span', { className: 'fc' }, num(item.count))))),
    h('div', { className: 'mo10-fbox' },
      h('div', { className: 'mo10-sec' }, '按可信层级'),
      tiers.map(item => h('button', {
        key: item.id,
        type: 'button',
        className: `mo10-fitem${filter.tier === item.id ? ' on' : ''}`,
        onClick: () => { onFilter({ ...filter, tier: item.id }) },
      }, h('span', { style: { width: 62 } }, item.label),
      h('span', { className: 'fb' }, h('i', { style: { width: `${(tierCount(item.id) / Math.max(1, entries.length) * 100).toFixed(0)}%`, background: item.id === 'fact' ? 'var(--tier-fact-dot)' : item.id === 'principle' ? 'var(--tier-principle-dot)' : item.id === 'inference' ? 'var(--tier-inference-dot)' : 'var(--interactive-primary)' } })),
      h('span', { className: 'fc' }, num(tierCount(item.id)))))),
    statusBox(entries, filter, onFilter))
}

function statusBox(entries: EntryView[], filter: LibraryFilter, onFilter: (filter: LibraryFilter) => void): ReactNode {
  const rows: { id: string; label: string }[] = [
    { id: 'all', label: '全部' }, { id: 'confirmed', label: '已确认' }, { id: 'stale', label: '待复核' },
    { id: 'hypothesis', label: '候选' }, { id: 'archived', label: '已归档' },
  ]
  const countOf = (id: string): number => id === 'all' ? entries.length : entries.filter(entry => entry.status === id).length
  return h('div', { className: 'mo10-fbox' },
    h('div', { className: 'mo10-sec' }, '按状态'),
    rows.map(row => h('button', {
      key: row.id,
      type: 'button',
      className: `mo10-fitem${filter.status === row.id ? ' on' : ''}`,
      onClick: () => { onFilter({ ...filter, status: row.id }) },
    }, h('span', { style: { width: 62 } }, row.label),
    h('span', { className: 'fb' }, h('i', { style: { width: `${(countOf(row.id) / Math.max(1, entries.length) * 100).toFixed(0)}%` } })),
    h('span', { className: 'fc' }, num(countOf(row.id))))))
}

function LibraryList({ rows, openDetail }: {
  rows: EntryView[]
  openDetail: (path: string) => void
}): ReactNode {
  const max = Math.max(1, ...rows.map(entry => entry.tokens))
  return h('div', { className: 'mo10-listpanel', style: { overflow: 'auto', minHeight: 0 } },
    h('div', { className: 'mo10-panel-h', style: { borderBottom: '1px solid var(--border-default)' } },
      h('span', null, '内容面 · 可读条目'), h('span', { className: 'mo10-hint' }, '点条目看「凭什么相信」')),
    rows.length === 0
      ? h('div', { className: 'mo10-state', style: { border: 'none' } },
        h('h3', null, '这条筛选下没有条目'),
        h('p', null, '换一个域 / 层级，或清空搜索。空不是读不到——筛选条件没有匹配到，和库是否为空是两件事。'))
      : rows.map(entry => h('button', {
        key: entry.path,
        type: 'button',
        className: 'mo10-li',
        onClick: () => { openDetail(entry.path) },
      },
      h('span', { className: 'mo10-dot', style: { background: entry.origin === 'G1' ? 'var(--tier-fact-dot)' : entry.status === 'confirmed' ? 'var(--tier-principle-dot)' : 'var(--tier-inference-dot)' } }),
      h('span', { className: 'txt' },
        h('span', { className: 't' }, entry.title),
        h('span', { className: 'm' },
          TierBadge({ tier: tierOf(entry) }),
          StatusBadge({ status: entry.status }),
          entry.pinned ? Badge({ label: '常驻', cls: 'mo10-b-gray' }) : null,
          entry.unscoped ? Badge({ label: '未归类', cls: 'mo10-b-bad' }) : null,
          h('span', null, `${entry.domainLabel} · 引用 ${num(entry.citeCount)} 次`))),
      h('span', { className: 'right' },
        h('span', { className: 'sz' },
          h('span', { className: 'mo10-tinybar', style: { display: 'block' } }, h('i', { style: { width: sizeWidth(entry.tokens, max), background: entry.pinned ? 'var(--cost-resident)' : undefined } })),
          h('span', { className: 'tk' }, `${num(entry.tokens)} tok`))))))
}

function CostMap({ stats, ctx }: { stats: DomainStat[]; ctx: ViewCtx }): ReactNode {
  const W = 1000
  const H = 320
  const rects = squarify(stats, W, H)
  const maxCites = Math.max(1, ...stats.map(item => item.cites))
  return panel('成本面 · 面积 = token，颜色 = 引用热度', '点方块 → 筛选该域',
    h('div', { className: 'mo10-panel-b' },
      rects.length === 0
        ? h('div', { className: 'mo10-muted' }, '没有可绘制的域')
        : h('div', { className: 'mo10-tmap', role: 'group', 'aria-label': '成本面树图：面积=token，颜色=引用热度' },
          rects.map(rect => h('button', {
            key: rect.domain,
            type: 'button',
            className: 'mo10-tmblock',
            style: {
              left: `${(rect.x / W) * 100}%`, top: `${(rect.y / H) * 100}%`,
              width: `${(rect.w / W) * 100}%`, height: `${(rect.h / H) * 100}%`,
              background: heatColor(rect.cites, maxCites),
            },
            'aria-label': `${rect.domain}：${rect.tokens} token，引用 ${rect.cites} 次，${rect.count} 条`,
            onClick: () => { ctx.setFilter({ ...ctx.filter, domain: rect.domain }); ctx.setFace('content') },
          },
          h('span', { className: 'heat' }, `引用 ${num(rect.cites)}`),
          rect.w > 160 && rect.h > 80 ? h('span', { className: 'nm' }, rect.domain) : null,
          rect.w > 160 && rect.h > 80 ? h('span', { className: 'tk' }, `${num(rect.tokens)} tok`) : null))),
      h('div', { className: 'mo10-legend2' },
        h('span', null, '引用热度'),
        h('div', { className: 'mo10-heatscale' },
          h('i', { style: { background: 'var(--heat-1)' } }),
          h('i', { style: { background: 'var(--heat-2)' } }),
          h('i', { style: { background: 'var(--heat-3)' } }),
          h('i', { style: { background: 'var(--heat-4)' } })),
        h('span', null, '冷 → 热'),
        h('span', { style: { marginLeft: 'auto' } }, '点方块 → 筛选该域'))))
}

function RecallFace({ ctx, log }: { ctx: ViewCtx; log: Loaded<RecallLogView> }): ReactNode {
  const [selected, setSelected] = useState<{ at: string; session: string } | null>(null)
  if (log.phase === 'error') {
    return StateBlock({ phase: 'error', retry: log.reload, title: '读不到召回记录', text: log.error ?? '桥没有返回数据。' })
  }
  if (log.phase === 'loading' || log.data === undefined) {
    return StateBlock({ phase: 'loading', retry: log.reload, title: '读取中', text: '正在读召回记录。' })
  }
  const records = log.data.records
  return h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, minHeight: 0, overflow: 'auto' } },
    h('div', { className: 'mo10-listpanel', style: { overflow: 'auto', minHeight: 0 } },
      h('div', { className: 'mo10-panel-h', style: { borderBottom: '1px solid var(--border-default)' } },
        h('span', null, '召回面 · 使用台账'), h('span', { className: 'mo10-hint' }, '搜到 ≠ 用到')),
      records.length === 0
        ? h('div', { className: 'mo10-state', style: { border: 'none' } },
          h('h3', null, '还没有召回记录'),
          h('p', null, log.data.note))
        : records.map(record => h('button', {
          key: `${record.at}:${record.session}`,
          type: 'button',
          className: 'mo10-li',
          onClick: () => { setSelected({ at: record.at, session: record.session }) },
        },
        h('span', { className: 'txt' },
          h('span', { className: 't' }, record.query === '' ? '（无关键词记录）' : record.query),
          h('span', { className: 'm' },
            h('span', null, `命中 ${num(record.hits)} 条`),
            h('span', null, `注入 ${record.injectedTokens === null ? '—' : `${num(record.injectedTokens)} tok`}`),
            record.t !== record.at ? Badge({ label: `时点 ${record.t.slice(0, 10)}`, cls: 'mo10-b-inf' }) : null,
            record.adoption === null
              ? Badge({ label: '未观测到采纳', cls: 'mo10-b-gray' })
              : Badge({ label: `采纳 cited ${num(record.adoption.cited)} / human ${num(record.adoption.human)}`, cls: 'mo10-b-gray' }))),
        h('span', { className: 'right' }, h('span', { className: 'tk' }, record.at.slice(5, 16)))))),
    selected === null
      ? h('div', { className: 'mo10-panel' },
        h('div', { className: 'mo10-panel-b' }, h('p', { className: 'mo10-muted' }, '点左边一条召回记录，这里出逐条命中与采纳。')))
      : h(RecallDetailPanel, { ctx, at: selected.at, session: selected.session }))
}

function RecallDetailPanel({ ctx, at, session }: { ctx: ViewCtx; at: string; session: string }): ReactNode {
  const detail = useBridge<RecallDetailView>('recallDetail', { at, session }, [at, session])
  const [hint, setHint] = useState('')
  const [expanded, setExpanded] = useState(false)
  if (detail.phase === 'error') {
    return StateBlock({ phase: 'error', retry: detail.reload, title: '读不到这次召回', text: detail.error ?? '' })
  }
  if (detail.data === undefined) {
    return StateBlock({ phase: 'loading', retry: detail.reload, title: '读取中', text: '正在读逐条命中。' })
  }
  const data = detail.data
  if (!data.found) {
    return h('div', { className: 'mo10-panel' },
      h('div', { className: 'mo10-panel-b' }, h('p', { className: 'mo10-muted' }, data.reason ?? '这次召回没有记录。')))
  }
  const hitRows = data.hits.map((hit) => {
    const adoptRow = hit.adoption === 'unobserved'
      ? h('div', { style: { display: 'flex', gap: 6, marginTop: 6 } },
        Btn({ label: '用了它', small: true, onClick: () => { ctx.run(async () => { await actions.adoptRecall([hit.id], 'human', true) }, '已标：用了它') } }),
        Btn({ label: '没用', small: true, onClick: () => { ctx.run(async () => { await actions.adoptRecall([hit.id], 'human', false) }, '已标：没用') } }))
      : null
    return h('div', { key: hit.id, className: 'mo10-lrow', style: { alignItems: 'flex-start' } },
      h('span', { className: 'mo10-dot', style: { background: 'var(--interactive-primary)', marginTop: 6 } }),
      h('div', { className: 'bar' },
        h('div', { style: { fontSize: 'var(--fs-sm)', fontWeight: 600 } }, hit.id),
        h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 2 } },
          `理由 ${hit.reason} · score ${hit.score} · 注入 ${num(hit.tokens)} tok · 采纳 `,
          hit.adoption === 'human' ? 'human（人判断）' : hit.adoption === 'cited' ? 'cited（客观引用）' : 'unobserved（未观测）'),
        adoptRow))
  })
  const excluded = data.excluded.length > 0
    ? h('div', { style: { marginTop: 10 } },
      h('div', { className: 'mo10-sec' }, '被时间轴排除'),
      data.excluded.map(item => h('div', {
        key: item.id, className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', margin: '4px 0' },
      }, `${item.id}：${item.reason}`)))
    : null
  const explain = h('div', { style: { marginTop: 10 } },
    Btn({
      label: expanded ? '收起四类原因' : '为什么没捡回来？',
      small: true,
      onClick: () => {
        setExpanded(value => !value)
        if (!expanded) {
          actions.whyNotRecalledCall(data.query ?? '')
            .then((result) => {
              setHint(result.reasonLabel ?? result.reason
                ?? (result.reasons !== undefined && result.reasons.length > 0 ? result.reasons[0]!.title : '没有结论'))
            })
            .catch((error: unknown) => { setHint(actions.hintOf(error)) })
        }
      },
    }),
    expanded
      ? h('div', { style: { marginTop: 8 } },
        h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)' } }, '四类原因：词项未匹配 / 被时间轴过滤 / 被作用域过滤 / 被状态排除。'),
        hint === '' ? null : h('p', { style: { fontSize: 'var(--fs-xs)', color: 'var(--interactive-primary)' } }, hint))
      : null)
  return h('div', { className: 'mo10-panel', style: { overflow: 'auto', minHeight: 0 } },
    h('div', { className: 'mo10-panel-h' },
      h('span', null, `召回明细 · ${(data.query ?? '') === '' ? '无关键词' : clip(data.query ?? '', 18)}`),
      h('span', { className: 'mo10-hint' }, `${(data.at ?? '').slice(0, 16)} · 注入 ${data.injectedTokens === null ? '—' : num(data.injectedTokens)} tok`)),
    h('div', { className: 'mo10-panel-b' },
      hitRows,
      data.hits.length === 0 ? h('p', { className: 'mo10-muted' }, '这次召回没有命中明细。') : null,
      excluded,
      explain))
}

function VisibilityExplainer({ ctx }: { ctx: ViewCtx }): ReactNode {
  const [result, setResult] = useState<WhyNotVisibleView | null>(null)
  const load = (): void => {
    actions.whyNotVisibleCall(ctx.data.cwd ?? undefined)
      .then(setResult)
      .catch(() => { setResult(null) })
  }
  useEffect(() => { load() }, [])
  return h('div', { className: 'mo10-panel', style: { maxWidth: 760 } },
    h('div', { className: 'mo10-panel-h' }, h('span', null, '库为什么是空的？'), h('span', { className: 'mo10-hint' }, '三条可诊断原因')),
    h('div', { className: 'mo10-panel-b' },
      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-sm)', lineHeight: 1.6 } },
        '这里不写「没有记忆」。空库可能是三种情况之一：分支不匹配 / 父子关系未声明 / 尚未归类。'),
      (result?.reasons ?? [
        { code: 'branch-mismatch', title: '分支不匹配', detail: '条目分支与会话分支互不为前缀时不可见。', fix: { kind: 'new-in-branch', label: '在会话分支下新建' } },
        { code: 'parent-undeclared', title: '父子关系未声明', detail: '条目属于 work/A、会话在 work/B，A 未声明 parent。', fix: { kind: 'declare-parent', label: '声明 parent（需人确认）' } },
        { code: 'unscoped', title: '尚未归类', detail: '条目还没落到分支目录。', fix: { kind: 'categorize', label: '一键归类' } },
      ]).map(reason => h('div', { key: reason.code, style: { marginTop: 12 } },
        h('div', { style: { fontWeight: 600, fontSize: 'var(--fs-sm)' } }, reason.title),
        h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', margin: '3px 0 6px' } }, reason.detail),
        h('span', { className: 'mo10-chip' }, reason.fix.label)))),
    h('button', { type: 'button', className: 'mo10-btn', style: { marginTop: 12 }, onClick: load }, '重新诊断'))
}

/* ============================================================
 * 节律
 * ============================================================ */

function RhythmView({ ctx }: { ctx: ViewCtx }): ReactNode {
  const { data, counts, run, go } = ctx
  /*
   * ⚠️ hooks 必须在任何 return 之前：早先把 useState 放在 phase 判断之后，
   * 首帧 loading 走 early return、下一帧 ready 才调用 hook →
   * 「Rendered more hooks than during the previous render」→ 白屏。
   */
  const now = new Date()
  const [selectedDay, setSelectedDay] = useState<number>(now.getDate())
  const [confirmCard, setConfirmCard] = useState('')
  const phase: Phase = phaseOf([data.snapshot, data.rhythm, data.overview, data.misses], counts.entries === 0)
  if (phase !== 'ready') {
    return StateBlock({
      phase: phase === 'error' ? 'error' : phase === 'empty' ? 'empty' : 'loading',
      retry: data.reloadAll,
      title: phase === 'error' ? '读不到节律' : '这周不用管',
      text: phase === 'error' ? '桥没有返回数据。' : '没有到期、锚点失效或未命中积压——空态说真话，不凑数。',
    })
  }
  const rhythm = data.rhythm.data
  const cards = rhythm?.cards ?? []
  /**
   * 卡片微柱的分母：三类里「条数」最多的那个。
   *
   * 早先这里是 `MiniBars({ values: [entries, tokens] })`——两个量单位不同（条 vs token），
   * 画在同一根轴上只能比出「谁数字大」，读出来的意思并不存在；而且单值一多就满格。
   * 现在只画一个量（条数），并按三类中的最大值归一，跨卡可比。
   */
  const maxImpact = Math.max(1, ...cards.map(card => card.impact.entries))
  const entries = memoryEntries(data.snapshot.data)
  const days = calendarOf(entries, now.getFullYear(), now.getMonth())
  const dayInfo = days.find(day => day.day === selectedDay)
  const overview = data.overview.data
  const misses = data.misses.data

  return h('div', { className: 'mo10-rhythm' },
    h('div', { className: 'mo10-calcol' },
      h('div', { className: 'mo10-hero' },
        h('div', { className: 'date' }, `今天 · ${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日`),
        h('div', { className: 'judge' }, rhythmJudge(counts)),
        h('div', { className: 'duo' },
          Donut({ value: counts.entries === 0 ? null : (counts.pending + counts.stale) / counts.entries, size: 66, color: 'var(--interactive-primary)' }),
          KV({ label: '待你拍板', value: `${num(counts.pending)} 条` }),
          KV({ label: '待复核', value: `${num(counts.stale)} 条` }),
          KV({ label: '待补库', value: `${num(counts.fillable + counts.observing + counts.verifying)} 条` }))),
      h('div', { className: 'mo10-panel' },
        h('div', { className: 'mo10-panel-h' }, h('span', null, `${now.getMonth() + 1} 月 ${selectedDay} 日的维护`), h('span', { className: 'mo10-hint' }, '点日历任意一天')),
        h('div', { className: 'mo10-panel-b' },
          dayInfo === undefined || dayInfo.count === 0
            ? h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)' } }, '这天无需维护。')
            : h('ul', { className: 'mo10-vis' }, dayInfo.items.map((title, index) => h('li', { key: index, className: 'ok' }, title))),
          Btn({ label: '回今天处理', primary: true, onClick: () => { go('today') } })))),

    h('div', { className: 'mo10-calcol' },
      h('div', { className: 'mo10-calpanel' },
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexWrap: 'wrap', gap: 8 } },
          h('span', { style: { fontSize: 'var(--fs-lg)', fontWeight: 700 } }, `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 · 维护负荷`),
          h('span', { className: 'mo10-chip' }, '颜色越深 = 当天积下的待维护条目越多')),
        h('div', { className: 'mo10-wk' }, ['一', '二', '三', '四', '五', '六', '日'].map(label => h('span', { key: label }, label))),
        h('div', { className: 'mo10-cal' },
          calendarCells(days, selectedDay, (day) => { setSelectedDay(day) }))),
      h('div', { className: 'mo10-three' },
        cards.length === 0
          ? h('div', { className: 'mo10-task' },
            h('div', { className: 'tag' }, '这周'),
            h('div', { className: 'tt' }, '这周不用管'),
            h('div', { className: 'imp' }, '没有到期退役、锚点失效或未命中积压。空态说真话，不凑数。'))
          : cards.map(card => h('div', { key: card.id, className: 'mo10-task' },
            h('div', { className: 'tag' }, card.tag),
            h('div', { className: 'tt' }, card.title),
            h('div', { className: 'imp' }, card.impact.summary),
            /* 一根柱只编码一个量：条数，且以三类中最多者为分母（跨卡可比）。 */
            h('div', {
              className: 'mo10-tinybar',
              style: { marginTop: 6 },
              role: 'img',
              'aria-label': `影响 ${card.impact.entries} 条（三类中最多的 ${maxImpact} 条）`,
              title: `影响 ${card.impact.entries} 条 · 三类中最多的 ${maxImpact} 条`,
            }, h('i', {
              style: {
                width: `${Math.max(6, (card.impact.entries / maxImpact) * 100).toFixed(0)}%`,
                background: 'var(--cost-reclaim)',
              },
            })),
            h('div', { className: 'cost' }, card.costOfInaction),
            h('div', { style: { marginTop: 'auto', paddingTop: 8 } },
              Btn({
                label: confirmCard === card.id ? '确认执行' : card.action.label,
                primary: true,
                onClick: () => {
                  if (card.action.kind === 'archive') {
                    if (confirmCard !== card.id) { setConfirmCard(card.id); return }
                    const paths = card.action.paths ?? []
                    setConfirmCard('')
                    run(async () => { await actions.archiveMany(paths) }, `已归档 ${paths.length} 条`)
                    return
                  }
                  go(card.action.kind === 'fill' ? 'todo' : 'todo')
                },
              }))))),
      h('div', { className: 'mo10-panel' },
        h('div', { className: 'mo10-panel-h' }, h('span', null, '维护负荷 · 三源'), h('span', { className: 'mo10-hint' }, '最多 3 件，不凑数')),
        h('div', { className: 'mo10-panel-b' },
          cards.length === 0
            ? h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)' } }, '这周没有积压，所以没有可比的三源。')
            /* 带标签的条数对比：无标签的裸柱看不出每根是谁，等于没编码。 */
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
            cards.map(card => h('div', {
              key: card.id,
              style: { display: 'grid', gridTemplateColumns: '76px 1fr 52px', gap: 8, alignItems: 'center', fontSize: 'var(--fs-xs)' },
            },
            h('span', { style: { color: 'var(--text-secondary)' } }, card.tag),
            h('div', { className: 'mo10-tinybar', style: { height: 8 } }, h('i', {
              style: {
                width: `${Math.max(4, (card.impact.entries / maxImpact) * 100).toFixed(0)}%`,
                background: 'var(--cost-reclaim)',
              },
            })),
            h('span', { className: 'mo10-num', style: { textAlign: 'right', color: 'var(--text-primary)' } },
              `${num(card.impact.entries)} 条`))))))),

    h('div', { className: 'mo10-calcol' },
      h('div', { className: 'mo10-panel' },
        h('div', { className: 'mo10-panel-h' }, h('span', null, '过期率 · 逐月下降')),
        h('div', { className: 'mo10-panel-b' },
          h('div', { style: { display: 'flex', gap: 20, fontSize: 'var(--fs-xs)', color: 'var(--text-muted)' } },
            h('span', null, '本月 ', h('b', { style: { color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' } }, pct(overview?.kpi.expireRate))),
            h('span', null, '目标 ', h('b', { style: { color: 'var(--text-primary)' } }, '逐月下降'))),
          /*
           * 这里原来画了一条只有 1 个点的折线——不是趋势，是把「当前值」画成了线的形状，
           * 旁边还写着「没有历史序列就不画假趋势」，自相矛盾。只有一个读数就只给读数。
           */
          h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 10 } },
            '当前只有本月口径：没有历史序列，就不画趋势线。'))),
      h('div', { className: 'mo10-panel' },
        h('div', { className: 'mo10-panel-h' }, h('span', null, '命中率')),
        h('div', { className: 'mo10-panel-b', style: { display: 'flex', gap: 12, alignItems: 'center' } },
          Donut({ value: overview?.kpi.hitRate ?? null, size: 64 }),
          KV({ label: '口径', value: '30 天内 cite ÷ recall' }))),
      h('div', { className: 'mo10-panel' },
        h('div', { className: 'mo10-panel-h' }, h('span', null, '未命中 · 按状态')),
        h('div', { className: 'mo10-panel-b' }, missingBars(misses)),
        h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', padding: '0 14px 12px' } },
          '没有待办时这里写「这周不用管」，绝不凑数。'))))
}

function calendarCells(days: ReturnType<typeof calendarOf>, selected: number, onSelect: (day: number) => void): ReactNode {
  const first = new Date(days.length > 0 ? new Date().getFullYear() : 0, new Date().getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const cells: ReactNode[] = []
  for (let index = 0; index < offset; index += 1) cells.push(h('span', { key: `b${index}`, className: 'mo10-day blank' }))
  for (const day of days) {
    cells.push(h('button', {
      key: day.day,
      type: 'button',
      className: `mo10-day${day.level > 0 ? ` h${day.level}` : ''}${selected === day.day ? ' sel' : ''}`,
      'aria-label': `${day.day} 日，维护负荷 ${day.count}`,
      title: day.count === 0 ? '该日无需维护' : day.items.join(' / '),
      onClick: () => { onSelect(day.day) },
    }, day.day))
  }
  return cells
}

/* ============================================================
 * 详情
 * ============================================================ */

function DetailRoute({ ctx, path }: { ctx: ViewCtx; path: string }): ReactNode {
  if (ctx.data.snapshot.data === undefined) {
    return StateBlock({ phase: 'loading', retry: ctx.data.reloadAll, title: '读取中', text: '正在读库。' })
  }
  if (ctx.counts.entries === 0) {
    return h('div', { style: { padding: 12 } }, h(VisibilityExplainer, { ctx }))
  }
  return h(DetailView, { ctx, path })
}

function DetailView({ ctx, path }: { ctx: ViewCtx; path: string }): ReactNode {
  const entries = memoryEntries(ctx.data.snapshot.data)
  const selected = path !== '' ? path : (entries[0]?.path ?? '')
  const detail = useBridge<MemoryDetail>('detail', { path: selected }, [selected])
  const evidence = useBridge<EvidenceView>('evidence', { path: selected }, [selected])
  const why = useBridge<WhyNotVisibleView>('whyNotVisible', { path: selected }, [selected])
  if (selected === '') {
    return h('div', { className: 'mo10-state' }, h('h3', null, '选一条记忆'), h('p', null, '左边点一行，这里出正文、双时间轴与证据链。'))
  }
  if (detail.phase === 'error') {
    return StateBlock({ phase: 'error', retry: detail.reload, title: '读不到这条记忆', text: detail.error ?? '' })
  }
  if (detail.data === undefined) {
    return StateBlock({ phase: 'loading', retry: detail.reload, title: '读取中', text: '正在读这条记忆。' })
  }
  const memory = detail.data
  const entry = memory.entry
  const tier = tierOf(entry)
  const cites = memory.trust.citeCount
  const cite = citeChartOf(memory.citeWeeks, memory.trust.lastCitedAt)
  const maxTokens = 600
  const ev = evidence.data
  const diagnosis = why.data

  return h('div', { className: 'mo10-detail' },
    h('div', { className: 'mo10-crumbs' },
      Btn({ label: '← 返回库', small: true, onClick: () => { ctx.go('library') } }),
      h('span', { className: 'mo10-muted' }, `/ ${entry.domainLabel}`)),
    h('div', { className: 'mo10-dbody' },
      h('div', { className: 'mo10-dleft' },
        entries.map(item => h('button', {
          key: item.path,
          type: 'button',
          className: `mo10-li${item.path === entry.path ? ' sel' : ''}`,
          onClick: () => { ctx.openDetail(item.path) },
        },
        h('span', { className: 'mo10-dot', style: { background: item.origin === 'G1' ? 'var(--tier-fact-dot)' : item.status === 'confirmed' ? 'var(--tier-principle-dot)' : 'var(--tier-inference-dot)' } }),
        h('span', { className: 'txt' },
          h('span', { className: 't' }, item.title),
          h('span', { className: 'm' }, `${item.domainLabel} · 引用 ${num(item.citeCount)} 次`))))),
      h('div', { className: 'mo10-dcenter' },
        h('div', { className: 'mo10-dhead' },
          h('div', { className: 't' }, entry.title),
          h('div', { className: 'meta' },
            TierBadge({ tier }),
            StatusBadge({ status: entry.status }),
            entry.pinned ? Badge({ label: '常驻推送', cls: 'mo10-b-gray' }) : null,
            entry.unscoped ? Badge({ label: '未归类', cls: 'mo10-b-bad' }) : null,
            h('span', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)' } },
              `${entry.domainLabel} · 引用 ${num(cites)} 次`))),
        h('div', { className: 'mo10-content' }, memory.entry.body),
        doubleAxis(entry.asOf, entry.observedAt),
        evidenceBlock(ev)),
      h('div', { className: 'mo10-dright' },
        h('div', { className: 'mo10-sbox' },
          h('div', { className: 'label' }, '被引用'),
          h('div', { className: 'big' }, num(cites), ' ', h('small', null, '次')),
          citeChart(cite),
          h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 6 } }, cite.caption)),
        h('div', { className: 'mo10-sbox' },
          h('div', { className: 'label' }, '成本'),
          h('div', { className: 'big' }, num(entry.tokens), ' ', h('small', null, 'tok / 请求')),
          h('div', { className: 'mo10-tinybar', style: { height: 8, marginTop: 8 } },
            h('i', { style: { width: sizeWidth(entry.tokens, maxTokens), background: entry.pinned ? 'var(--cost-resident)' : 'var(--interactive-primary)' } })),
          h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 6 } },
            entry.pinned ? '属「常驻推送」：每个请求都要付，关掉可省。' : '属「按需成本」：命中才读，不进常驻。')),
        h('div', { className: 'mo10-sbox' },
          h('div', { className: 'label', style: { marginBottom: 6 } }, '可见性诊断'),
          visibilityList(diagnosis, entry, ctx, ev)),
        h('div', { className: 'mo10-acts' },
          entry.pinned
            ? Btn({ label: '关闭置顶（每请求少付）', onClick: () => { ctx.togglePin(entry.path, false) }, primary: true })
            : Btn({ label: '确认（写入检索）', onClick: () => { ctx.act({ kind: 'confirm', path: entry.path, label: '确认' }) }, primary: true }),
          Btn({ label: '驳回', onClick: () => { ctx.requestReject(entry.path) } }),
          /* 置顶入口：此前只有「关闭置顶」——非置顶条目在界面上根本找不到置顶的地方。 */
          entry.pinned
            ? null
            : Btn({ label: '置顶（每请求注入）', onClick: () => { ctx.togglePin(entry.path, true) } }),
          /* 归类 / 移动：可见性诊断的治病动作，也允许主动整理。 */
          Btn({ label: '归类 / 移动…', onClick: () => { ctx.requestClassify(entry.path, 'branch') } }),
          entry.status === 'archived'
            ? Btn({ label: '恢复', onClick: () => { ctx.act({ kind: 'restore', path: entry.path, label: '恢复' }) } })
            : Btn({ label: '归档', danger: true, onClick: () => { ctx.act({ kind: 'archive', path: entry.path, label: '归档' }) } }),
          /*
           * 彻底删除：整库里唯一能真正删掉东西的入口。
           * 归档是「移走、可恢复」，这里是「删文件、不可恢复」，所以：
           *   - 必须写理由（事件流里那条 delete 是唯一残留）；
           *   - 不做批量、不给 agent 开（否则自动整理能把库删干净）。
           */
          Btn({ label: '彻底删除…', danger: true, onClick: () => { ctx.requestDelete(entry.path) } })))))
}

/**
 * 引用柱：近 N 周，每格 7 天，值全部来自事件流水（core 的 `citeWeeks`）。
 *
 * 上一版是 `MiniBars({ values: [Math.max(1, cites)] })`：单值柱会自归一化成满格，
 * 于是一条**从没被引用（0 次）**的记忆也顶着一条满格柱——数字说 0、图形说满，
 * 图形还完全不含数据（截图评审 2026-11-30 圈的就是这一条）。
 *
 * 三态判断在 `citeChartOf`（v10/model.ts，可单测），这里只负责画：
 *   取不到 → 写「—」；真 0 → 写原因、不画柱；有数据 → 每格按真实次数出高度，
 *   0 的格子只留一道浅底，让人一眼看出是「稀疏」而不是「用得很凶」。
 */
function citeChart(chart: CiteChart): ReactNode {
  if (chart.mode !== 'bars') {
    const text = chart.mode === 'missing' ? '—（取不到引用流水）' : `近 ${chart.weeks} 周没有引用事件`
    return h('div', { className: 'mo10-chart', style: { alignItems: 'center' } },
      h('span', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', lineHeight: 1.5 } }, text))
  }
  const max = Math.max(...chart.bars)
  return h('div', {
    className: 'mo10-chart',
    role: 'img',
    'aria-label': `近 ${chart.bars.length} 周每周被引用次数（由旧到新）：${chart.bars.join(' / ')}`,
  },
  chart.bars.map((value, index) => h('i', {
    key: index,
    style: {
      height: `${Math.max(3, (value / max) * 100).toFixed(1)}%`,
      opacity: value === 0 ? 0.18 : 0.8,
    },
  })))
}

function doubleAxis(asOf: string, observedAt: string): ReactNode {
  const today = Date.now()
  const parse = (value: string): number | null => {
    const at = Date.parse(value)
    return Number.isFinite(at) ? at : null
  }
  const asOfMs = parse(asOf)
  const observedMs = parse(observedAt)
  const points = [asOfMs, observedMs, today].filter((value): value is number => value !== null)
  const min = Math.min(...points) - 30 * 86_400_000
  const max = Math.max(...points) + 30 * 86_400_000
  const span = Math.max(1, max - min)
  const at = (value: number | null): number => value === null ? 0 : Math.max(0, Math.min(100, ((value - min) / span) * 100))
  const todayPct = at(today)
  const asOfPct = at(asOfMs)
  const observedPct = at(observedMs)
  return h('div', { className: 'mo10-tw' },
    h('div', { className: 'mo10-sec' }, '双时间轴 · 检索默认只返回「事实已成立且已得知」'),
    axisRow('事实时间：这件事从何时成立', asOf, asOfPct, todayPct, 'var(--interactive-primary)'),
    axisRow('得知时间：我们何时知道它', observedAt, observedPct, todayPct, 'var(--cost-resident)'),
    h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 8 } },
      '绿线＝今天。两条线都覆盖的区间内，它才可见。日期为「—」时不参与过滤，也不画假位置。'))
}

function axisRow(label: string, value: string, startPct: number, todayPct: number, color: string): ReactNode {
  const unknown = Number.isNaN(Date.parse(value))
  return h('div', { className: 'mo10-axis' },
    h('div', { className: 'lab' }, h('span', null, label), h('span', null, unknown ? '—（日期缺失）' : value)),
    h('div', { className: 'track' },
      unknown ? null : h('i', { style: { left: `${startPct}%`, width: `${Math.max(0, 100 - startPct)}%`, background: color } }),
      unknown ? null : h('span', { className: 'mk', style: { left: `${startPct}%` } }),
      h('span', { className: 'mk', style: { left: `${todayPct}%`, background: 'var(--status-ok)' } })))
}

function evidenceBlock(ev: EvidenceView | undefined): ReactNode {
  if (ev === undefined) {
    return h('div', { className: 'mo10-evi' },
      h('div', { className: 'mo10-evi-h' }, h('span', null, '证据链 · 为什么相信它'), h('span', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)' } }, '只能追加，不可编辑')),
      h('div', { style: { padding: '10px 4px' } }, h('p', { className: 'mo10-muted' }, '证据链读取中（—）。')))
  }
  return h('div', { className: 'mo10-evi' },
    h('div', { className: 'mo10-evi-h' },
      h('span', null, '证据链 · 为什么相信它'),
      h('span', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)' } }, ev.basis === '' ? '只能追加，不可编辑' : ev.basis)),
    h('div', { style: { padding: '6px 0 10px 4px' } },
      ev.timeline.length === 0
        ? h('p', { className: 'mo10-muted' }, '未取证：这条记忆还没有可展示的来源或引用记录。')
        : ev.timeline.map((item, index) => h('div', { key: index, className: 'mo10-ev' },
          h('i', { className: 'rail' }),
          h('span', { className: 'kd' }),
          h('div', { className: 'bd' },
            h('div', { className: 'r1' }, ActorTag({ actor: item.actor }), item.text),
            h('div', { className: 'r2' }, `${item.at}${item.note === undefined ? '' : ` · ${item.note}`}`))))),
    ev.missing.length > 0
      ? h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', padding: '0 0 10px 4px' } },
        `缺要素：${ev.missing.join(' / ')} —— 缺就写「未取证」，不画空白。`)
      : null)
}

function visibilityList(why: WhyNotVisibleView | undefined, entry: EntryView, ctx: ViewCtx, ev: EvidenceView | undefined): ReactNode {
  /**
   * 一行诊断 = 「文字 + 动作」两段，各占一行。
   *
   * 早先是一个 li 里塞一句长中文 + 一个 inline 按钮，右栏只有 360px：
   * 文字换行时按钮压到字上（截图 2026-11-30 的「样式混乱」就是它）。
   * 现在统一结构：txt 独占一行（可换行），动作按钮另起一行左对齐；
   * 只有**真的有动作**的诊断才出按钮，纯解释用 chip（不可点的东西不许长成按钮样）。
   */
  const row = (key: string, tone: string, textNode: ReactNode, action?: ReactNode): ReactNode =>
    h('li', { key, className: tone },
      h('span', { className: 'txt' }, textNode),
      action === undefined ? null : h('span', { className: 'act' }, action))

  const items: ReactNode[] = []
  if (why === undefined) {
    items.push(row('load', 'mo10-muted', '读取中（—）'))
  } else if (why.visible) {
    items.push(row('ok', 'ok', h('span', null, '当前作用域：', h('b', null, '已可见'))))
  } else {
    for (const reason of why.reasons) {
      const payload = reason.fix.payload ?? {}
      let action: ReactNode = h('span', { className: 'mo10-chip' }, reason.fix.label)
      if (reason.fix.kind === 'declare-parent' && payload.project !== undefined) {
        action = Btn({
          label: '声明 parent', small: true,
          onClick: () => {
            ctx.run(async () => { await actions.declareParent(payload.project ?? '', payload.parent ?? '') }, '已声明父项目')
          },
        })
      } else if (reason.fix.kind === 'categorize') {
        action = Btn({ label: '归类…', small: true, onClick: () => { ctx.requestClassify(entry.path, 'branch') } })
      } else if (reason.fix.kind === 'move-shared') {
        action = Btn({ label: '移到 _shared…', small: true, onClick: () => { ctx.requestClassify(entry.path, 'shared') } })
      }
      items.push(row(reason.code, 'bad', reason.title, action))
    }
  }
  /* 诊断里已经列了 unscoped 就不再补一行同样的按钮，避免一个动作两个入口。 */
  const listedUnscoped = why !== undefined && why.reasons.some(reason => reason.code === 'unscoped')
  if (!listedUnscoped) {
    items.push(row('unscoped', entry.unscoped ? 'bad' : 'ok',
      h('span', null, '归类：', h('b', null, entry.unscoped ? '尚未归类' : '已归类')),
      entry.unscoped
        ? Btn({ label: '归类…', small: true, onClick: () => { ctx.requestClassify(entry.path, 'branch') } })
        : undefined))
  }
  if (ev?.completeness.evidence === false) {
    items.push(row('evidence', 'bad', h('span', null, '证据：', h('b', null, '未取证'))))
  }
  return h('ul', { className: 'mo10-vis' }, items)
}

/* ============================================================
 * 账本抽屉 / 驳回对话框
 * ============================================================ */

function LedgerDrawer({ bill, catalog, pending, onClose, onToggle }: {
  bill: BillView | undefined
  catalog: { name: string; tokens: number }[]
  pending: boolean
  onClose: () => void
  onToggle: (path: string, pinned: boolean) => void
}): ReactNode {
  const rows = bill?.rows ?? []
  const max = Math.max(1, ...rows.map(row => row.tokens))
  return h('div', { className: 'mo10-overlay', onClick: onClose, role: 'presentation' },
    h('aside', {
      className: 'mo10-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': '每请求成本账本',
      onClick: (event: { stopPropagation(): void }) => { event.stopPropagation() },
    },
    h('div', { className: 'mo10-drawer-h' },
      h('h3', null, '账本 · 每请求成本'),
      h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
        h('span', { className: 'mo10-muted', style: { fontSize: 'var(--fs-sm)', fontFamily: 'var(--font-mono)' } },
          `${num(bill?.total ?? null)} tok / 请求`),
        Btn({ label: '关', small: true, onClick: onClose }))),
    h('div', { className: 'mo10-drawer-b' },
      rows.map(row => h('div', { key: row.id, className: 'mo10-drow big' },
        h('div', { className: 'top' },
          h('span', { className: 'mo10-dot', style: { background: COST_COLOR[row.id] ?? 'var(--cost-index)' } }),
          h('span', { className: 'nm' }, row.name),
          h('span', { className: 'tk' }, num(row.tokens)),
          row.closable
            ? Badge({ label: '可关', cls: 'mo10-b-ok' })
            : Badge({ label: '不可关', cls: 'mo10-b-gray' })),
        h('div', { className: 'mo10-tinybar' }, h('i', { style: { width: `${(row.tokens / max * 100).toFixed(0)}%`, background: COST_COLOR[row.id] ?? 'var(--cost-index)' } })),
        h('div', { className: 'meta' },
          h('span', null, row.note),
          h('span', null, row.detail),
          h('span', null, `30 天被引用：${row.cites === null ? '—（不适用）' : num(row.cites)}`)))),
      catalog.length > 0
        ? h('div', null,
          h('div', { className: 'mo10-sec', style: { marginTop: 4 } }, 'skill description 明细 · 停用对应 skill 即省'),
          catalog.map(entry => h('div', { key: entry.name, className: 'mo10-drow' },
            h('div', { className: 'top' },
              h('span', { className: 'mo10-dot', style: { background: 'var(--cost-rules)' } }),
              h('span', { className: 'nm', title: entry.name }, entry.name),
              h('span', { className: 'tk' }, num(entry.tokens))),
            h('div', { className: 'meta' },
              h('span', null, '在 Plugins / skills 里停用这个 skill 或精简它的 description，即可省下这些 tokens')))))
        : null,
      bill !== undefined && bill.pinnedEntries.length > 0
        ? h('div', null,
          h('div', { className: 'mo10-sec', style: { marginTop: 4 } }, '置顶逐条 · 关掉立刻省'),
          bill.pinnedEntries.map(entry => h('div', { key: entry.path, className: 'mo10-drow' },
            h('div', { className: 'top' },
              h('span', { className: 'nm', title: entry.title }, entry.title),
              h('span', { className: 'tk' }, num(entry.tokens)),
              Btn({ label: '关', small: true, disabled: pending, onClick: () => { onToggle(entry.path, false) } })),
            h('div', { className: 'meta' },
              h('span', null, `30 天被引用 ${num(entry.cites)} 次`),
              entry.cites === 0 ? h('span', { style: { color: 'var(--status-warn)' } }, '0 引用：建议移出置顶') : null))))
        : h('p', { className: 'mo10-muted' }, '当前没有置顶条目：置顶注入段为 0。'),
      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', lineHeight: 1.6, marginTop: 8 } },
        '第一指标仍是常驻前缀（每请求付费）。账本只是把它拆开，不引入第二个主要成本数字；月账单是假精确，不做。'))
  ))
}

function RejectDialog({ reason, onReason, onCancel, onConfirm }: {
  reason: string
  onReason: (value: string) => void
  onCancel: () => void
  onConfirm: () => void
}): ReactNode {
  return h('div', { className: 'mo10-overlay', onClick: onCancel, role: 'presentation' },
    h('aside', {
      className: 'mo10-drawer', style: { width: 'min(420px,92vw)' }, role: 'dialog', 'aria-modal': 'true', 'aria-label': '驳回理由',
      onClick: (event: { stopPropagation(): void }) => { event.stopPropagation() },
    },
    h('div', { className: 'mo10-drawer-h' }, h('h3', null, '驳回要写理由'), Btn({ label: '取消', small: true, onClick: onCancel })),
    h('div', { className: 'mo10-drawer-b' },
      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-sm)' } },
        '理由会写进 30 天静默记录；否则 30 天后没人知道为什么否掉它。'),
      h('input', {
        type: 'text',
        value: reason,
        'aria-label': '驳回理由',
        placeholder: '例：这条只适用于旧分支，已不成立',
        style: { width: '100%', height: 36, borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--bg-canvas)', color: 'var(--text-primary)', padding: '0 10px', fontFamily: 'inherit' },
        onChange: (event: { target: { value: string } }) => { onReason(event.target.value) },
        onKeyDown: (event: { key: string; preventDefault(): void }) => {
          if (event.key === 'Enter') { event.preventDefault(); onConfirm() }
        },
      }),
      h('div', { style: { marginTop: 10, display: 'flex', gap: 8 } },
        Btn({ label: '取消', onClick: onCancel }),
        Btn({ label: '确认驳回', danger: true, onClick: onConfirm }))))
  )
}

/**
 * 「彻底删除」确认框。
 *
 * 和驳回框长得像，但语义相反：驳回可以撤销、文件还在；这里删完就没了。
 * 所以三处不同：标题写明不可恢复、正文给出「可恢复的替代方案」、
 * 理由为空时确认键是禁用的（不给误点留机会）。
 */
function DeleteDialog({ reason, onReason, onCancel, onConfirm }: {
  reason: string
  onReason: (value: string) => void
  onCancel: () => void
  onConfirm: () => void
}): ReactNode {
  const ready = reason.trim() !== ''
  return h('div', { className: 'mo10-overlay', onClick: onCancel, role: 'presentation' },
    h('aside', {
      className: 'mo10-drawer', style: { width: 'min(440px,92vw)' }, role: 'dialog', 'aria-modal': 'true', 'aria-label': '彻底删除确认',
      onClick: (event: { stopPropagation(): void }) => { event.stopPropagation() },
    },
    h('div', { className: 'mo10-drawer-h' }, h('h3', null, '彻底删除 · 不可恢复'), Btn({ label: '取消', small: true, onClick: onCancel })),
    h('div', { className: 'mo10-drawer-b' },
      h('p', { style: { fontSize: 'var(--fs-sm)', lineHeight: 1.6, marginTop: 0 } },
        '这条记忆的文件会被真的删掉：检索、置顶注入、证据链都不再找得到它，只剩事件流里一条 ',
        h('code', null, 'delete'),
        '（含 id、理由、时间）。'),
      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-sm)', lineHeight: 1.6 } },
        '只是想让它别再出现？用「归档」——移进 archive/、可恢复、可追溯。'),
      h('div', { style: { marginTop: 10 } },
        h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 6 } }, '删除理由（必填，写清为什么这条不该再留着）'),
        h('input', {
          type: 'text',
          value: reason,
          'aria-label': '删除理由',
          placeholder: '例：与现状冲突且无法修正，重写后会另立一条',
          style: { width: '100%', height: 36, borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--bg-canvas)', color: 'var(--text-primary)', padding: '0 10px', fontFamily: 'inherit' },
          onChange: (event: { target: { value: string } }) => { onReason(event.target.value) },
          onKeyDown: (event: { key: string; preventDefault(): void }) => {
            if (event.key === 'Enter' && ready) { event.preventDefault(); onConfirm() }
          },
        })),
      h('div', { style: { marginTop: 12, display: 'flex', gap: 8 } },
        Btn({ label: '取消（改为归档）', onClick: onCancel }),
        Btn({ label: '确认彻底删除', danger: true, disabled: !ready, onClick: onConfirm }))))
  )
}

/** 对话框里统一的输入框样式（三处对话框共用，别各写一份）。 */
const FIELD_STYLE = {
  width: '100%', height: 36, borderRadius: 8, border: '1px solid var(--border-default)',
  background: 'var(--bg-canvas)', color: 'var(--text-primary)', padding: '0 10px', fontFamily: 'inherit',
}

/**
 * 「归类 / 移动」对话框 —— 可见性诊断里那几条**终于能点**的地方。
 *
 * 作用域是从路径推出来的，所以「看不见」的根因常在路径上：条目躺在
 * `work/<project>/xxx.md`（缺分支层）就等于没有作用域。这个对话框只做一件事：
 * 把文件搬进 `work/<project>/<branch>/`（或 `personal/`、`work/<project>/_shared/`）。
 *
 * 三种目标都在这一个框里，不另开入口：
 *   - 项目留空 → 个人域 `personal/`；
 *   - 项目 + 分支 → `work/<project>/<branch>/`；
 *   - 项目 + `_shared` → 必须选知识类型（机制 / 约定），其余类型随版本变，不许共享。
 */
function ClassifyDialog({ path, mode, project, branch, knowledgeKind, onProject, onBranch, onKind, onCancel, onConfirm }: {
  path: string
  mode: 'branch' | 'shared'
  project: string
  branch: string
  knowledgeKind: 'mechanism' | 'convention'
  onProject: (value: string) => void
  onBranch: (value: string) => void
  onKind: (value: 'mechanism' | 'convention') => void
  onCancel: () => void
  onConfirm: () => void
}): ReactNode {
  const shared = mode === 'shared'
  const isPersonal = project.trim() === ''
  const ready = shared ? project.trim() !== '' : isPersonal || branch.trim() !== ''
  const folderName = path.split('/').pop() ?? path
  const target = isPersonal
    ? `personal/${folderName}`
    : `work/${project.trim()}/${shared ? '_shared' : (branch.trim() || '…')}/${folderName}`

  return h('div', { className: 'mo10-overlay', onClick: onCancel, role: 'presentation' },
    h('aside', {
      className: 'mo10-drawer', style: { width: 'min(460px,92vw)' }, role: 'dialog', 'aria-modal': 'true', 'aria-label': '归类 / 移动',
      onClick: (event: { stopPropagation(): void }) => { event.stopPropagation() },
    },
    h('div', { className: 'mo10-drawer-h' },
      h('h3', null, shared ? '移到 _shared（跨分支共享）' : '归类到分支目录'),
      Btn({ label: '取消', small: true, onClick: onCancel })),
    h('div', { className: 'mo10-drawer-b' },
      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', lineHeight: 1.6, marginTop: 0 } },
        '当前文件：', h('code', null, path)),
      shared
        ? h('p', { style: { fontSize: 'var(--fs-sm)', lineHeight: 1.6 } },
          '_shared 只收机制 / 约定类知识；架构、映射、契约随版本变，必须落到具体分支。')
        : h('p', { style: { fontSize: 'var(--fs-sm)', lineHeight: 1.6 } },
          '作用域是从目录推出来的：没有分支层的条目在任何分支视图里都看不见。'),

      h('div', { style: { marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 } },
        h('label', null,
          h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '项目（留空 = 个人域）'),
          h('input', {
            type: 'text', value: project, 'aria-label': '项目名', placeholder: '例：memory-ops-dsh',
            style: FIELD_STYLE,
            onChange: (event: { target: { value: string } }) => { onProject(event.target.value) },
          })),
        isPersonal
          ? null
          : h('label', null,
            h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } },
              shared ? '分支（固定 _shared）' : '分支'),
            h('input', {
              type: 'text', value: shared ? '_shared' : branch, 'aria-label': '分支名',
              placeholder: '例：main / V2.1.25-dev', disabled: shared,
              style: { ...FIELD_STYLE, opacity: shared ? 0.7 : 1 },
              onChange: (event: { target: { value: string } }) => { onBranch(event.target.value) },
            })),
        shared
          ? h('label', null,
            h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '知识类型（准入闸门要看它）'),
            h('select', {
              value: knowledgeKind, 'aria-label': '知识类型',
              style: { ...FIELD_STYLE, height: 34 },
              onChange: (event: { target: { value: string } }) => { onKind(event.target.value as 'mechanism' | 'convention') },
            },
            h('option', { value: 'mechanism' }, 'mechanism · 机制'),
            h('option', { value: 'convention' }, 'convention · 约定')))
          : null),

      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 10, overflowWrap: 'anywhere' } },
        '将移动到：', h('code', null, target)),

      h('div', { style: { marginTop: 12, display: 'flex', gap: 8 } },
        Btn({ label: '取消', onClick: onCancel }),
        Btn({ label: '确认归类', primary: true, disabled: !ready, onClick: onConfirm }))))
  )
}

/**
 * 「记一条」对话框：手动新建一条记忆，默认落到本工作域。
 *
 * 与「归类」共享 `FIELD_STYLE`、与「驳回 / 删除」共享抽屉结构。
 * 落点预览必须显示：作用域是从目录推出来的，写错目录的后果是
 * **写完自己看不见**（可见性诊断里最常见的三类问题之一）。
 */
function ComposeDialog({ scope, project, branch, kind, title, body, onScope, onProject, onBranch, onKind, onTitle, onBody, onCancel, onConfirm }: {
  scope: 'work' | 'personal'
  project: string
  branch: string
  kind: string
  title: string
  body: string
  onScope: (value: 'work' | 'personal') => void
  onProject: (value: string) => void
  onBranch: (value: string) => void
  onKind: (value: string) => void
  onTitle: (value: string) => void
  onBody: (value: string) => void
  onCancel: () => void
  onConfirm: () => void
}): ReactNode {
  const work = scope === 'work'
  const ready = title.trim() !== '' && (!work || (project.trim() !== '' && branch.trim() !== ''))
  const dir = work
    ? `work/${project.trim() === '' ? '…' : project.trim()}/${branch.trim() === '' ? '…' : branch.trim()}`
    : 'personal/notes'
  return h('div', { className: 'mo10-overlay', onClick: onCancel, role: 'presentation' },
    h('aside', {
      className: 'mo10-drawer', style: { width: 'min(520px,94vw)' }, role: 'dialog', 'aria-modal': 'true', 'aria-label': '记一条',
      onClick: (event: { stopPropagation(): void }) => { event.stopPropagation() },
    },
    h('div', { className: 'mo10-drawer-h' }, h('h3', null, '记一条'), Btn({ label: '取消', small: true, onClick: onCancel })),
    h('div', { className: 'mo10-drawer-b' },
      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-sm)', lineHeight: 1.6 } },
        '直接落成档案（已确认），不是写进 INBOX 记录流。落点由作用域决定——写错目录，它在当前会话里就看不见。'),
      h('div', { style: { marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 } },
        h('label', null,
          h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '标题（会变成文件名）'),
          h('input', {
            type: 'text', value: title, 'aria-label': '标题', placeholder: '例：提交前先跑 pnpm typecheck',
            style: FIELD_STYLE,
            onChange: (event: { target: { value: string } }) => { onTitle(event.target.value) },
          })),
        h('label', null,
          h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '作用域'),
          h('select', {
            value: scope, 'aria-label': '作用域', style: { ...FIELD_STYLE, height: 34 },
            onChange: (event: { target: { value: string } }) => { onScope(event.target.value as 'work' | 'personal') },
          },
          h('option', { value: 'work' }, '本工作域（项目 / 分支）'),
          h('option', { value: 'personal' }, '个人域'))),
        work
          ? h('div', { style: { display: 'flex', gap: 10 } },
            h('label', { style: { flex: 1 } },
              h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '项目'),
              h('input', {
                type: 'text', value: project, 'aria-label': '项目名', placeholder: '例：memory-ops-dsh',
                style: FIELD_STYLE,
                onChange: (event: { target: { value: string } }) => { onProject(event.target.value) },
              })),
            h('label', { style: { flex: 1 } },
              h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '分支'),
              h('input', {
                type: 'text', value: branch, 'aria-label': '分支名', placeholder: '例：main',
                style: FIELD_STYLE,
                onChange: (event: { target: { value: string } }) => { onBranch(event.target.value) },
              })))
          : null,
        h('label', null,
          h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '知识类型（进 _shared 时要看它）'),
          h('select', {
            value: kind, 'aria-label': '知识类型', style: { ...FIELD_STYLE, height: 34 },
            onChange: (event: { target: { value: string } }) => { onKind(event.target.value) },
          },
          h('option', { value: 'convention' }, 'convention · 约定 / 规则'),
          h('option', { value: 'mechanism' }, 'mechanism · 机制'),
          h('option', { value: 'architecture' }, 'architecture · 架构'),
          h('option', { value: 'mapping' }, 'mapping · 映射'),
          h('option', { value: 'contract' }, 'contract · 契约'))),
        h('label', null,
          h('div', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginBottom: 5 } }, '正文（可选）'),
          h('textarea', {
            value: body, 'aria-label': '正文', rows: 5,
            placeholder: '写清楚「做什么 / 为什么 / 例外」；空着也能先记标题。',
            style: { ...FIELD_STYLE, height: 'auto', minHeight: 96, padding: '8px 10px', resize: 'vertical' },
            onChange: (event: { target: { value: string } }) => { onBody(event.target.value) },
          }))),
      h('p', { className: 'mo10-muted', style: { fontSize: 'var(--fs-xs)', marginTop: 10, overflowWrap: 'anywhere' } },
        '将写入：', h('code', null, `${dir}/<标题>.md`)),
      h('div', { style: { marginTop: 12, display: 'flex', gap: 8 } },
        Btn({ label: '取消', onClick: onCancel }),
        Btn({ label: '记下来', primary: true, disabled: !ready, onClick: onConfirm }))))
  )
}