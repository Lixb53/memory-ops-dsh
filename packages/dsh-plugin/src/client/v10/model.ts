/**
 * v10 视图模型 —— 桥数据 → 界面读数与行规格（纯函数，可单测）。
 *
 * ## 为什么单独一层
 *
 * 设计稿的画面元素都是「派生读数」：判定句、KPI、动作流、看板列、树图、日历热力。
 * 若散在组件里，`T0 唯一`、`判定句 ≤20 字`、`三段之和 = 合计`、`空态说真话`
 * 这几条硬规则就没人守。这里只做投影，组件只负责画。
 *
 * ## 口径
 *
 * - 常驻前缀 = `bill.total`（每请求付费；bill 与 overview 同源）。
 * - 记忆条目 = `snapshot.entries` 去掉 INBOX。
 * - 待你处理 = 待拍板（hypothesis/observed）+ 待复核（stale）。
 * - `null` 表示「算不出来 / 没观测」，显示 `—`；空态才显示 0。
 */

import type {
  BillView, EntryView, InboxView, MissItemView, MissesView, OverviewView,
  QueueItem, RhythmView, SnapshotView,
} from '../api.ts'

export const LEDE_MAX = 20

export function num(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return value.toLocaleString('zh-CN')
}

export function clip(text: string, max = LEDE_MAX): string {
  const chars = [...text]
  return chars.length <= max ? text : `${chars.slice(0, max - 1).join('')}…`
}

export function pct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return `${(value * 100).toFixed(1).replace(/\.0$/, '')}%`
}

/** 可信层级（设计稿的 事实 / 原则 / 推断）。 */
export type Tier = 'fact' | 'principle' | 'inference'

/**
 * 层级判定（可解释的映射，不是猜）：
 *   - G1 = 人亲口陈述 → 事实；
 *   - 已确认 / 已强化 → 原则（人已认可它作为规则）；
 *   - 其余（G2–G4 且未确认）→ 推断，界面必须带「待确认」。
 */
export function tierOf(entry: Pick<EntryView, 'origin' | 'status'>): Tier {
  if (entry.origin === 'G1') return 'fact'
  if (entry.status === 'confirmed' || entry.status === 'reinforced') return 'principle'
  return 'inference'
}

export function tierLabel(tier: Tier): string {
  if (tier === 'fact') return '事实'
  if (tier === 'principle') return '原则'
  return '推断'
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'hypothesis': return '候选'
    case 'observed': return '观察到'
    case 'reinforced': return '已强化'
    case 'confirmed': return '已确认'
    case 'rejected': return '已驳回'
    case 'stale': return '待复核'
    case 'archived': return '已归档'
    case 'active': return '有效'
    default: return status
  }
}

export function actorLabel(actor: 'human' | 'agent' | 'system'): string {
  if (actor === 'human') return '人'
  if (actor === 'agent') return 'agent'
  return '系统'
}

export function memoryEntries(snapshot: SnapshotView | undefined): EntryView[] {
  if (snapshot === undefined) return []
  return snapshot.entries.filter(entry => !entry.id.endsWith('.INBOX'))
}

export function openInboxRows(inbox: InboxView | undefined): InboxView['entries'] {
  if (inbox === undefined) return []
  return inbox.entries.filter(row => row.state === 'open' || row.state === 'todo')
}

/** 全部派生读数。 */
export interface Counts {
  entries: number
  pending: number
  /** 静默期内的已驳回：仍属「待你处理」（R15），但动作是撤销而不是确认。 */
  rejectedSilent: number
  stale: number
  archived: number
  confirmed: number
  retire: number
  unscoped: number
  flow: number
  fillable: number
  observing: number
  verifying: number
  misses: number
  resident: number | null
  injected: number | null
  pinned: number
  frame: number
  catalog: number
  overLimit: number
  cards: number
}

export function countsOf(input: {
  snapshot?: SnapshotView
  overview?: OverviewView
  bill?: BillView
  inbox?: InboxView
  misses?: MissesView
  rhythm?: RhythmView
}): Counts {
  const entries = memoryEntries(input.snapshot)
  const counts = input.snapshot?.stats.counts
  const missesCounts = input.misses?.counts
  /**
   * 静默期内的已驳回直接从 queue 数：后端已用 needsDecision 把「超过 30 天」的
   * rejected 滤掉，所以 queue 里剩下的 rejected 就是「还在静默期、可撤销」的那批。
   * 不数 entries 的原因：entries 里 rejected 没有 refutedAt，前端算不出静默期。
   */
  const rejectedSilent = (input.snapshot?.queue ?? []).filter(item => item.status === 'rejected').length
  return {
    entries: entries.length,
    pending: entries.filter(entry => entry.status === 'hypothesis' || entry.status === 'observed').length,
    rejectedSilent,
    stale: counts?.stale ?? entries.filter(entry => entry.status === 'stale').length,
    archived: counts?.archived ?? 0,
    confirmed: counts?.confirmed ?? 0,
    retire: entries.filter(entry => entry.expiry.level === 'retire' && entry.status !== 'archived').length,
    unscoped: entries.filter(entry => entry.unscoped).length,
    flow: openInboxRows(input.inbox).length,
    fillable: missesCounts?.['should-fill'] ?? 0,
    observing: missesCounts?.observing ?? 0,
    verifying: missesCounts?.verifying ?? 0,
    misses: input.misses?.total ?? 0,
    resident: input.bill?.total ?? input.overview?.kpi.residentTokens ?? null,
    injected: input.bill?.rows.find(row => row.id === 'pinned')?.tokens ?? input.overview?.resident.injectedTokens ?? null,
    pinned: input.bill?.pinnedCount ?? entries.filter(entry => entry.pinned).length,
    frame: input.bill?.rows.find(row => row.id === 'frame')?.tokens ?? input.overview?.resident.frameTokens ?? 0,
    catalog: input.bill?.rows.find(row => row.id === 'catalog')?.tokens ?? input.overview?.resident.catalogTokens ?? 0,
    overLimit: input.snapshot?.stats.overLimit ?? 0,
    cards: input.rhythm?.cards.length ?? 0,
  }
}

/* ============================================================
 * 今天：动作流
 * ============================================================ */

export type ActionKind =
  | 'confirm' | 'reject' | 'undo-reject' | 'archive' | 'keep' | 'restore'
  | 'draft' | 'dismiss' | 'expire' | 'done' | 'drop'
  | 'open-detail' | 'open-ledger' | 'goto-library' | 'goto-todo' | 'goto-rhythm'

export interface ActionButton {
  label: string
  kind: ActionKind
  primary?: boolean
  path?: string
  query?: string
  lineIndex?: number
}

export interface ActionItem {
  id: string
  title: string
  meta: string
  badges: { label: string; cls: string }[]
  impact: string
  buttons: ActionButton[]
  tone: 'warn' | 'err' | 'idle'
}

export function todayActions(input: {
  snapshot?: SnapshotView
  overview?: OverviewView
  bill?: BillView
  inbox?: InboxView
  misses?: MissesView
  rhythm?: RhythmView
}): ActionItem[] {
  const counts = countsOf(input)
  const items: ActionItem[] = []
  const queue = input.snapshot?.queue ?? []
  const entries = memoryEntries(input.snapshot)

  const firstEvidence = (item: QueueItem): string => {
    const evidence = item.evidence[0]
    if (evidence === undefined) return item.reason
    return evidence.excerpt ?? evidence.gate ?? item.reason
  }

  /*
   * 待确认：必须排除「静默期内的已驳回」。
   *
   * 驳回后条目仍留在 queue 里（R15：静默期内的 rejected 算待你处理），
   * 但它已经**不是待确认**了。早先这里只按 kind==='confirm' 取，把已驳回
   * 的条目又画成「待你确认」，用户点了驳回后看到的还是同一行、同一组
   * 「驳回/确认」按钮——这就是「驳回了却没有任何改变」的根因。
   */
  for (const item of queue.filter(entry => entry.kind === 'confirm' && entry.status !== 'rejected').slice(0, 3)) {
    const tier = tierOf({ origin: item.origin, status: item.status })
    items.push({
      id: `decide:${item.path}`,
      title: `${tier === 'inference' ? '系统推断' : '规则草稿'}「${clip(item.title, 22)}」—— 待你确认`,
      meta: `凭什么：${clip(firstEvidence(item), 40)} · 等 ${num(item.days)} 天`,
      badges: [{ label: tierLabel(tier), cls: tier === 'inference' ? 'mo10-b-inf' : 'mo10-b-pr' }],
      impact: '确认后进入检索',
      tone: 'warn',
      buttons: [
        { label: '查看', kind: 'open-detail', path: item.path },
        { label: '驳回', kind: 'reject', path: item.path },
        { label: '确认', kind: 'confirm', path: item.path, primary: true },
      ],
    })
  }

  /* 已驳回（静默期内）：单独一行，动作是撤销而不是再确认/再驳回。 */
  for (const item of queue.filter(entry => entry.kind === 'confirm' && entry.status === 'rejected').slice(0, 2)) {
    items.push({
      id: `rejected:${item.path}`,
      title: `「${clip(item.title, 22)}」已驳回 · 30 天静默中`,
      meta: '驳回不算完：静默期内还能撤销，撤销后回到「已强化」(0.7)，不是原状态',
      badges: [{ label: '已驳回', cls: 'mo10-b-bad' }],
      impact: '撤销可恢复',
      tone: 'idle',
      buttons: [
        { label: '查看', kind: 'open-detail', path: item.path },
        { label: '撤销驳回', kind: 'undo-reject', path: item.path, primary: true },
      ],
    })
  }

  const fillable = (input.misses?.pipeline['should-fill'] ?? []).slice(0, 2)
  for (const miss of fillable) {
    items.push({
      id: `fill:${miss.query}`,
      title: `缺口：${clip(miss.query, 24)}（问过 ${num(miss.count)} 次 / ${num(miss.sessions)} 个会话）`,
      meta: '草稿只进 INBOX，落档仍需你确认；7 天内有命中才算验证通过',
      badges: [{ label: '未命中积压', cls: 'mo10-b-bad' }],
      impact: `补 1 条可减少 ${num(miss.count)} 次`,
      tone: 'warn',
      buttons: [
        { label: '不需要', kind: 'dismiss', query: miss.query },
        { label: '写草稿', kind: 'draft', query: miss.query, primary: true },
      ],
    })
  }
  if (fillable.length === 0 && counts.observing > 0) {
    items.push({
      id: 'observe',
      title: `${num(counts.observing)} 个问题只被问过一两次`,
      meta: `满 ${num(input.misses?.fillThreshold ?? 3)} 次才建议补库`,
      badges: [{ label: '观察中', cls: 'mo10-b-gray' }],
      impact: '现在补也行，但可能不值得',
      tone: 'idle',
      buttons: [{ label: '看明细', kind: 'goto-todo' }],
    })
  }

  for (const item of queue.filter(entry => entry.kind === 'retire').slice(0, 2)) {
    items.push({
      id: `retire:${item.path}`,
      title: `「${clip(item.title, 20)}」已到退役线，仍未退役`,
      meta: `${item.reason} · 归档不删除，历史仍可追溯`,
      badges: [{ label: '到期退役', cls: 'mo10-b-inf' }],
      impact: `${num(item.days)} 天未用，可归档`,
      tone: 'idle',
      buttons: [
        { label: '再留 90 天', kind: 'keep', path: item.path },
        { label: '归档', kind: 'archive', path: item.path, primary: true },
      ],
    })
  }

  for (const item of queue.filter(entry => entry.kind === 'anchor').slice(0, 2)) {
    items.push({
      id: `anchor:${item.path}`,
      title: `「${clip(item.title, 20)}」依据失效，待复核`,
      meta: '锚点指向的代码变了；待复核不等于错，降权但不清除',
      badges: [{ label: '依据失效', cls: 'mo10-b-bad' }],
      impact: '影响 1 条',
      tone: 'warn',
      buttons: [
        { label: '归档', kind: 'archive', path: item.path },
        { label: '复核通过', kind: 'confirm', path: item.path, primary: true },
      ],
    })
  }

  if (counts.overLimit > 0) {
    items.push({
      id: 'compact',
      title: `${num(counts.overLimit)} 篇超过 80 行`,
      meta: '单文件硬上限 80 行；降到上限内才能被一次读完',
      badges: [{ label: '可整理', cls: 'mo10-b-gray' }],
      impact: '影响 ' + num(counts.overLimit) + ' 篇',
      tone: 'idle',
      buttons: [{ label: '去库看', kind: 'goto-library' }],
    })
  }

  if (counts.unscoped > 0) {
    items.push({
      id: 'unscoped',
      title: `${num(counts.unscoped)} 条记录尚未归类，无法被检索`,
      meta: '未归类条目不会出现在任何分支作用域视图里',
      badges: [{ label: '尚未归类', cls: 'mo10-b-gray' }],
      impact: '影响 ' + num(counts.unscoped) + ' 条',
      tone: 'idle',
      buttons: entries.find(entry => entry.unscoped)?.path === undefined
        ? [{ label: '看诊断', kind: 'goto-library' }]
        : [{ label: '看诊断', kind: 'open-detail', path: entries.find(entry => entry.unscoped)?.path }],
    })
  }

  if ((counts.injected ?? 0) > 0) {
    items.push({
      id: 'cost',
      title: `每请求 ${num(counts.resident)} tokens，其中 ${num(counts.injected)} 你能关`,
      meta: `框架 ${num(counts.frame)} 由宿主生成 · skill ${num(counts.catalog)}`,
      badges: [{ label: '可降', cls: 'mo10-b-gray' }],
      impact: '关一行立刻省 ' + num(counts.injected),
      tone: 'idle',
      buttons: [{ label: '展开账本', kind: 'open-ledger', primary: true }],
    })
  }

  if (counts.flow > 0) {
    items.push({
      id: 'flow',
      title: `${num(counts.flow)} 条记了还没结`,
      meta: '超过 7 天会降权，但不会被删；做完标完成，不做就丢掉',
      badges: [{ label: '流转中', cls: 'mo10-b-gray' }],
      impact: '影响 ' + num(counts.flow) + ' 条',
      tone: 'idle',
      buttons: [{ label: '去流转', kind: 'goto-todo' }],
    })
  }

  return items.slice(0, 6)
}

/* ============================================================
 * 待办：按状态分列
 * ============================================================ */

export type ColumnId = 'pending' | 'review' | 'fill' | 'flow' | 'archived'

export interface BoardCard {
  id: string
  column: ColumnId
  title: string
  tier: Tier
  status: string
  domain: string
  tokens: number | null
  cites: number | null
  meta: string
  path?: string
  query?: string
  lineIndex?: number
  actions: ActionButton[]
  /** 信息卡（补库 / 流转）不参与拖拽。 */
  info: boolean
}

export interface BoardColumn {
  id: ColumnId
  name: string
  color: string
  cards: BoardCard[]
  volume: number
  emptyText: string
}

export function boardColumns(input: {
  snapshot?: SnapshotView
  inbox?: InboxView
  misses?: MissesView
}): BoardColumn[] {
  const queue = input.snapshot?.queue ?? []
  const entries = memoryEntries(input.snapshot)

  const pending: BoardCard[] = queue
    .filter(item => item.kind === 'confirm' && item.status !== 'rejected')
    .map(item => {
      const entry = entries.find(candidate => candidate.path === item.path)
      return {
        id: `p:${item.path}`,
        column: 'pending' as const,
        title: item.title,
        tier: tierOf({ origin: item.origin, status: item.status }),
        status: item.status,
        domain: item.domainLabel,
        tokens: entry?.tokens ?? null,
        cites: entry?.citeCount ?? null,
        meta: `${item.reason} · 等 ${num(item.days)} 天`,
        path: item.path,
        actions: [
          { label: '驳回', kind: 'reject' as const, path: item.path },
          { label: '确认', kind: 'confirm' as const, path: item.path, primary: true },
        ],
        info: false,
      }
    })

  const reviewPaths = new Set<string>()
  const review: BoardCard[] = []
  for (const item of queue.filter(entry => entry.kind === 'anchor')) {
    if (reviewPaths.has(item.path)) continue
    reviewPaths.add(item.path)
    const entry = entries.find(candidate => candidate.path === item.path)
    review.push({
      id: `r:${item.path}`,
      column: 'review',
      title: item.title,
      tier: tierOf({ origin: item.origin, status: item.status }),
      status: item.status,
      domain: item.domainLabel,
      tokens: entry?.tokens ?? null,
      cites: entry?.citeCount ?? null,
      meta: item.reason,
      path: item.path,
      actions: [
        { label: '归档', kind: 'archive', path: item.path },
        { label: '复核通过', kind: 'keep', path: item.path, primary: true },
      ],
      info: false,
    })
  }
  for (const entry of entries.filter(candidate => candidate.status === 'stale')) {
    if (reviewPaths.has(entry.path)) continue
    reviewPaths.add(entry.path)
    review.push({
      id: `r:${entry.path}`,
      column: 'review',
      title: entry.title,
      tier: tierOf(entry),
      status: entry.status,
      domain: entry.domainLabel,
      tokens: entry.tokens,
      cites: entry.citeCount,
      meta: `降权仍可检索 · ${num(entry.expiry.days)} 天未引用`,
      path: entry.path,
      actions: [
        { label: '归档', kind: 'archive', path: entry.path },
        { label: '复核通过', kind: 'keep', path: entry.path, primary: true },
      ],
      info: false,
    })
  }
  /*
   * 静默期内的已驳回：归「待复核」而不是「待拍板」。
   * 它已经拍过板（否掉了），现在能做的是撤销；放进待拍板会让人
   * 以为还没处理，且卡片会带「驳回/确认」两个按钮，等于把结论推翻重来。
   */
  for (const item of queue.filter(entry => entry.kind === 'confirm' && entry.status === 'rejected')) {
    if (reviewPaths.has(item.path)) continue
    reviewPaths.add(item.path)
    const entry = entries.find(candidate => candidate.path === item.path)
    review.push({
      id: `rj:${item.path}`,
      column: 'review',
      title: item.title,
      tier: tierOf({ origin: item.origin, status: item.status }),
      status: item.status,
      domain: item.domainLabel,
      tokens: entry?.tokens ?? null,
      cites: entry?.citeCount ?? null,
      meta: '已驳回 · 30 天静默中，撤销后可恢复',
      path: item.path,
      actions: [{ label: '撤销驳回', kind: 'undo-reject', path: item.path, primary: true }],
      info: false,
    })
  }

  const fill: BoardCard[] = []
  const pipeline = input.misses?.pipeline ?? {}
  const stageOf = (miss: MissItemView): string => miss.state
  for (const miss of [...(pipeline['should-fill'] ?? []), ...(pipeline.observing ?? [])]) {
    fill.push({
      id: `f:${miss.query}`,
      column: 'fill',
      title: `缺口：${clip(miss.query, 28)}`,
      tier: 'inference',
      status: stageOf(miss),
      domain: '未命中',
      tokens: null,
      cites: miss.count,
      meta: `问过 ${num(miss.count)} 次 · ${num(miss.sessions)} 个会话`,
      query: miss.query,
      actions: [
        { label: '不需要', kind: 'dismiss', query: miss.query },
        { label: '写草稿', kind: 'draft', query: miss.query, primary: true },
      ],
      info: true,
    })
  }
  for (const miss of pipeline.verifying ?? []) {
    fill.push({
      id: `v:${miss.query}`,
      column: 'fill',
      title: `验证中：${clip(miss.query, 26)}`,
      tier: 'inference',
      status: 'verifying',
      domain: '未命中',
      tokens: null,
      cites: miss.hits,
      meta: miss.remainingDays === null
        ? '验证期剩余天数算不出来'
        : `剩 ${num(miss.remainingDays)} 天 · 已命中 ${num(miss.hits)} 次`,
      query: miss.query,
      actions: miss.remainingDays === 0
        ? [{ label: '退回（超期未验证）', kind: 'expire', query: miss.query, primary: true }]
        : [{ label: '不需要', kind: 'dismiss', query: miss.query }],
      info: true,
    })
  }

  const flow: BoardCard[] = openInboxRows(input.inbox).map(row => ({
    id: `i:${row.lineIndex}`,
    column: 'flow' as const,
    title: row.content,
    tier: 'fact' as const,
    status: row.state,
    domain: row.kind,
    tokens: null,
    cites: null,
    meta: `${row.kind} · 记于 ${row.date}`,
    lineIndex: row.lineIndex,
    actions: [
      { label: '丢掉', kind: 'drop', lineIndex: row.lineIndex },
      { label: '完成', kind: 'done', lineIndex: row.lineIndex, primary: true },
    ],
    info: true,
  }))

  const archived: BoardCard[] = entries
    .filter(entry => entry.status === 'archived')
    .map(entry => ({
      id: `a:${entry.path}`,
      column: 'archived' as const,
      title: entry.title,
      tier: tierOf(entry),
      status: entry.status,
      domain: entry.domainLabel,
      tokens: entry.tokens,
      cites: entry.citeCount,
      meta: `已归档 · ${num(entry.expiry.days)} 天前活跃`,
      path: entry.path,
      actions: [{ label: '恢复', kind: 'restore' as const, path: entry.path, primary: true }],
      info: false,
    }))

  return [
    { id: 'pending', name: '待拍板', color: 'var(--tier-inference-dot)', cards: pending, volume: pending.reduce((sum, card) => sum + (card.tokens ?? 0), 0), emptyText: '没有等你拍板的' },
    { id: 'review', name: '待复核', color: 'var(--cost-resident)', cards: review, volume: review.reduce((sum, card) => sum + (card.tokens ?? 0), 0), emptyText: '没有待复核的' },
    { id: 'fill', name: '待补库', color: 'var(--status-danger-strong)', cards: fill, volume: 0, emptyText: '没有待补库的缺口' },
    { id: 'flow', name: '流转中', color: 'var(--interactive-primary)', cards: flow, volume: 0, emptyText: '记录流里没有开着的条目' },
    { id: 'archived', name: '已归档', color: 'var(--text-muted)', cards: archived, volume: 0, emptyText: '暂无归档' },
  ]
}

/* ============================================================
 * 库：域统计 / 树图 / 行
 * ============================================================ */

export interface DomainStat {
  domain: string
  tokens: number
  cites: number
  count: number
}

export function domainStats(entries: EntryView[]): DomainStat[] {
  const map = new Map<string, DomainStat>()
  for (const entry of entries) {
    const label = entry.domainLabel || entry.domain || '未归类'
    const current = map.get(label) ?? { domain: label, tokens: 0, cites: 0, count: 0 }
    current.tokens += entry.tokens
    current.cites += entry.citeCount
    current.count += 1
    map.set(label, current)
  }
  return [...map.values()].sort((a, b) => b.tokens - a.tokens)
}

export interface TreemapRect {
  domain: string
  tokens: number
  cites: number
  count: number
  x: number
  y: number
  w: number
  h: number
}

/** squarified treemap：面积严格 ∝ token，方块尽量接近正方形（Bruls 算法）。 */
export function squarify(items: DomainStat[], width: number, height: number): TreemapRect[] {
  const total = items.reduce((sum, item) => sum + item.tokens, 0) || 1
  const nodes = items.map(item => ({ ...item, area: (item.tokens / total) * width * height }))
  const rects: TreemapRect[] = []
  let index = 0
  let x = 0
  let y = 0
  let w = width
  let h = height

  const worst = (row: typeof nodes, side: number): number => {
    const sum = row.reduce((acc, item) => acc + item.area, 0)
    const max = Math.max(...row.map(item => item.area))
    const min = Math.min(...row.map(item => item.area))
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min))
  }

  while (index < nodes.length) {
    const side = Math.min(w, h)
    let row = [nodes[index]!]
    let cursor = index + 1
    while (cursor < nodes.length) {
      const next = [...row, nodes[cursor]!]
      if (worst(next, side) <= worst(row, side)) { row = next; cursor += 1 } else break
    }
    const sum = row.reduce((acc, item) => acc + item.area, 0)
    if (w >= h) {
      const stripW = sum / h
      let offsetY = y
      for (const item of row) {
        const itemH = item.area / stripW
        rects.push({ domain: item.domain, tokens: item.tokens, cites: item.cites, count: item.count, x, y: offsetY, w: stripW, h: itemH })
        offsetY += itemH
      }
      x += stripW
      w -= stripW
    } else {
      const stripH = sum / w
      let offsetX = x
      for (const item of row) {
        const itemW = item.area / stripH
        rects.push({ domain: item.domain, tokens: item.tokens, cites: item.cites, count: item.count, x: offsetX, y, w: itemW, h: stripH })
        offsetX += itemW
      }
      y += stripH
      h -= stripH
    }
    index = cursor
  }
  return rects
}

/**
 * 引用热度色阶（冷 → 热）。
 *
 * 返回令牌而不是裸色值：亮/暗两套调色板各自定义 `--heat-1..4`，
 * 切主题时这里一个字都不用改——早先这里硬编码了 `#63B5A4` / `#3FA892`，
 * 亮色主题下就是两块洗不掉的深绿。
 */
export function heatColor(cites: number, max: number): string {
  const ratio = max <= 0 ? 0 : cites / max
  if (ratio > 0.75) return 'var(--heat-4)'
  if (ratio > 0.5) return 'var(--heat-3)'
  if (ratio > 0.25) return 'var(--heat-2)'
  return 'var(--heat-1)'
}

export interface LibraryFilter {
  domain: string
  tier: Tier | 'all'
  status: string
  query: string
}

export function libraryRows(entries: EntryView[], filter: LibraryFilter, sort: 'cost' | 'content'): EntryView[] {
  const query = filter.query.trim().toLowerCase()
  let rows = entries.filter((entry) => {
    if (filter.domain !== 'all' && (entry.domainLabel || entry.domain) !== filter.domain) return false
    if (filter.tier !== 'all' && tierOf(entry) !== filter.tier) return false
    if (filter.status !== 'all' && entry.status !== filter.status) return false
    if (query !== '' && !`${entry.title} ${entry.path} ${entry.domainLabel}`.toLowerCase().includes(query)) return false
    return true
  })
  rows = sort === 'cost'
    ? [...rows].sort((a, b) => b.tokens - a.tokens)
    : [...rows].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.citeCount - a.citeCount || b.updatedAt.localeCompare(a.updatedAt))
  return rows
}

/* ============================================================
 * 节律：判定句 / 日历热力
 * ============================================================ */

export function todayJudge(counts: Counts): string {
  if (counts.cards > 0) return clip(`这周有 ${counts.cards} 件该做的事`)
  if (counts.fillable > 0) return clip(`先补 ${counts.fillable} 个缺口`)
  if (counts.retire > 0) return clip(`先退役 ${counts.retire} 条`)
  return '这周不用管'
}

export function todayLede(counts: Counts): string {
  if (counts.pending > 0) return clip(`先拍板这 ${counts.pending} 件`)
  if (counts.retire > 0) return clip(`先退役这 ${counts.retire} 条`)
  if (counts.fillable > 0) return clip(`先补这 ${counts.fillable} 个缺口`)
  return '现在没有压着的事'
}

export function rhythmJudge(counts: Counts): string {
  return counts.cards > 0 ? clip(`这周有 ${counts.cards} 件该做的事`) : '这周不用管'
}

export function todoJudge(counts: Counts): string {
  const total = counts.pending + counts.stale + counts.rejectedSilent + counts.fillable + counts.observing + counts.verifying + counts.flow
  if (total === 0) return '三段都空了'
  return clip(`${total} 件压着，先清待拍板`)
}

/* ============================================================
 * 详情：引用柱的三态
 * ============================================================ */

/**
 * 引用柱读数：取不到 / 真 0 / 有数据。
 *
 * ## 为什么要在模型层定三态
 *
 * 详情右栏过去画的是 `MiniBars({ values: [Math.max(1, cites)] })`——单值柱自归一化成
 * 满格，于是**从没被引用（0 次）**的记忆也顶着一条满格柱：数字说 0、图形说满，
 * 而那根柱根本不含数据（截图评审 2026-11-30 圈出来的就是它）。
 *
 * 「取不到」和「真的是 0」必须分开：前者写 `—`（读不到 ≠ 0），
 * 后者要明说「一条 cite 都没有」并**不画柱**，不许拿图形凑画面。
 * 组件只负责按 mode 画，判断与文案都收在这里，能被单测钉住。
 */
export type CiteChart =
  | { mode: 'missing'; caption: string }
  | { mode: 'zero'; caption: string; weeks: number }
  | { mode: 'bars'; bars: number[]; caption: string }

export function citeChartOf(citeWeeks: number[] | undefined, lastCitedAt: string | null): CiteChart {
  if (citeWeeks === undefined || citeWeeks.length === 0) {
    return { mode: 'missing', caption: '读不到引用流水，先当「—」，不当事 0' }
  }
  const weeks = citeWeeks.length
  const span = `${weeks} 格 = 近 ${weeks} 周（每格 7 天）`
  if (citeWeeks.every(value => value === 0)) {
    return { mode: 'zero', weeks, caption: `${span} · 一条 cite 都没有，所以不画柱` }
  }
  const recent = lastCitedAt === null || lastCitedAt === '' ? '' : ` · 最近 ${lastCitedAt.slice(0, 10)}`
  return { mode: 'bars', bars: citeWeeks, caption: `${span}${recent}` }
}

export interface CalendarDay {
  day: number
  level: 0 | 1 | 2 | 3
  count: number
  items: string[]
}

/**
 * 本月维护热力：按条目「最近活动日期」落在本月、且到期分级不是 fresh 的条数着色。
 *
 * 为什么可以这样做：设计稿的日历是「维护负荷」，而真实数据里唯一带日期的
 * 就是条目的 `updatedAt` / `createdAt`。用「这些条目在哪天活跃」着色，
 * 比编一条假趋势诚实——它回答的是「哪天积下了这些待维护条目」。
 */
export function calendarOf(entries: EntryView[], year: number, month: number): CalendarDay[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const heat = new Map<number, { count: number; items: string[] }>()
  for (const entry of entries) {
    if (entry.expiry.level === 'fresh' && !entry.unscoped) continue
    const at = Date.parse(entry.updatedAt !== '' && entry.updatedAt !== '—' ? entry.updatedAt : entry.createdAt)
    if (!Number.isFinite(at)) continue
    const date = new Date(at)
    if (date.getFullYear() !== year || date.getMonth() !== month) continue
    const bucket = heat.get(date.getDate()) ?? { count: 0, items: [] }
    bucket.count += 1
    if (bucket.items.length < 3) bucket.items.push(entry.title)
    heat.set(date.getDate(), bucket)
  }
  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1
    const bucket = heat.get(day)
    const count = bucket?.count ?? 0
    const level: 0 | 1 | 2 | 3 = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3
    return { day, level, count, items: bucket?.items ?? [] }
  })
}
