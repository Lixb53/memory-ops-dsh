/**
 * actions/v10.ts —— v10 新增的 10 条能力（产品：一个工作面 + 三条可解释性）。
 *
 * 与旧 34 条的关系：**只增不改**。旧路由、旧字段、旧行为一字不动；
 * 本文件只提供「账本 / 证据链 / 可见性解释 / 节律 / 未命中出口 / 召回审计」。
 *
 * ## 三条硬口径（每条都能在 product-core.md 找到出处）
 *
 * 1. **读不到 ≠ 0**：缺数据一律给原因（`—` 或 `null` + 说明），不返回 0 冒充「是零」。
 * 2. **事件只追加**：召回 / 采纳 / 退回 / dismiss 都写 `events.jsonl`，不建第二张表。
 * 3. **单一实现**：口径（命中理由、影响预估、四要素）只在这里算一次，
 *    组件不许自己另算一份。
 */

import {
  MISS_VERIFY_DAYS, RESIDENT_TOKEN_BUDGET, expiryOf, estimateTokens,
} from '../schema.ts'
import { PINNED_MAX_TOKENS } from '../pinned.ts'
import { SKILL_CATALOG_FRAME_TOKENS } from './constants.ts'
import {
  branchMatches, isEntryVisible, projectLineage, projectParentsOf, resolveScope,
  type ScopeResolution,
} from '../scope.ts'
import { projectAliasesOf } from '../project.ts'
import type { MemoryEvent } from '../store/types.ts'
import { guard, type ActionContext } from './context.ts'
import type { ResidentSkill } from './read.ts'

const DAY = 86_400_000

/** 事件的行动者（人 / agent / 系统）。事件流没有显式字段，按 kind 归因。 */
type Actor = 'human' | 'agent' | 'system'

/** 解析时间；无法解析返回 null（不当作 0，避免「1970 之前都可见」）。 */
function parseMs(value: unknown): number | null {
  const at = Date.parse(String(value ?? ''))
  return Number.isFinite(at) ? at : null
}

/** 30 天内每条 id 的 cite 次数。 */
function citeCountsSince(events: MemoryEvent[], sinceMs: number): Map<string, number> {
  const map = new Map<string, number>()
  for (const event of events) {
    if (event.kind !== 'cite') continue
    const at = parseMs(event.at)
    if (at === null || at < sinceMs) continue
    for (const id of event.ids ?? []) map.set(id, (map.get(id) ?? 0) + 1)
  }
  return map
}

/** 30 天内每条 id 出现在哪些会话（证据链的「计数来源」）。 */
function recallSessionsSince(events: MemoryEvent[], sinceMs: number): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>()
  for (const event of events) {
    if (event.kind !== 'recall') continue
    const at = parseMs(event.at)
    if (at === null || at < sinceMs) continue
    const session = event.session ?? 'unknown'
    for (const id of event.ids ?? []) {
      const set = map.get(id) ?? new Set<string>()
      set.add(session)
      map.set(id, set)
    }
  }
  return map
}

/** 按事件类型归因行动者（启发式，但比「全标成系统」诚实）。 */
function actorOf(kind: string): Actor {
  if (['confirm', 'reject', 'undo-reject', 'archive', 'keep', 'write-body', 'miss-confirm'].includes(kind)) return 'human'
  if (['cite', 'recall', 'miss', 'adopt'].includes(kind)) return 'agent'
  return 'system'
}

/** G1–G4 闸门的中文说明。 */
function gateLabel(origin: string): string {
  if (origin === 'G1') return 'G1 · 你亲口说过'
  if (origin === 'G2') return 'G2 · 捕获（带证据）'
  if (origin === 'G3') return 'G3 · 压缩（带证据）'
  if (origin === 'G4') return 'G4 · 巩固（带证据）'
  return origin === '' ? '来源未知' : origin
}

export function createV10Actions({ store, now }: ActionContext) {
  /* ============================================================
   * 1 · 账本（R29）：每请求成本拆成可关的行
   * ============================================================ */
  async function bill({ skillDescriptions = [], pinnedTokens = 0 }: {
    skillDescriptions?: ResidentSkill[]
    pinnedTokens?: number
  } = {}) {
    return guard(async () => {
      const entries = await store.scan()
      const events = await store.readEvents()
      const since = now() - 30 * DAY
      const cites = citeCountsSince(events, since)
      const frame = SKILL_CATALOG_FRAME_TOKENS
      const catalog = skillDescriptions.reduce((sum, skill) => sum + (skill.descriptionTokens ?? 0), 0)
      /**
       * 逐 skill 的 description 成本明细。
       *
       * 为什么账本要把它拆到「每个 skill 一行」：`catalog` 那一行通常是常驻前缀里
       * **最大的一块**（本机 423 / 652），只报一个总数，用户根本看不出是哪几个
       * skill 在吃钱，也就无从决定「这几个我到底需不需要」。拆开之后，「关掉哪个
       * skill / 停用哪个插件能省多少」才变成可执行的判断，而不是一个抽象数字。
       */
      const catalogEntries = skillDescriptions
        .map(skill => ({ name: skill.name, tokens: skill.descriptionTokens ?? 0 }))
        .filter(entry => entry.tokens > 0)
        .sort((a, b) => b.tokens - a.tokens)
      const pinnedEntries = entries.filter(entry => entry.pinned)
      const pinnedCites = pinnedEntries.reduce((sum, entry) => sum + (cites.get(entry.id) ?? 0), 0)
      /**
       * 置顶逐条成本按**注入时的渲染格式**估算（`- [id] 标题`），
       * 不是条目体积——注入的是这一行，不是整篇正文（见 ui.md §12 的「注入量 ≠ 条目体积」）。
       */
      const pinnedRows = pinnedEntries.map(entry => ({
        id: entry.id,
        path: entry.path,
        title: entry.title,
        tokens: estimateTokens(`- [${entry.id}] ${entry.title}`),
        cites: cites.get(entry.id) ?? 0,
      }))
      const rows = [
        {
          id: 'frame', name: '框架', tokens: frame,
          cites: null as number | null, closable: false,
          note: '目录骨架：关了就没了 skill 目录', detail: '宿主内置，插件无权改',
        },
        {
          id: 'catalog', name: 'skill descriptions', tokens: catalog,
          cites: null as number | null, closable: false,
          note: '可减：删 skill / 缩短 description', detail: `${skillDescriptions.length} 个 skill 的 description`,
        },
        {
          id: 'pinned', name: '置顶注入', tokens: pinnedTokens,
          cites: pinnedCites, closable: true,
          note: '唯一可由本产品直接关闭的行', detail: `${pinnedEntries.length} 条 pinned 条目 · 段预算 ${PINNED_MAX_TOKENS}`,
        },
      ]
      return {
        rows,
        /** 逐 skill 明细：把「skill descriptions」那一行的 423 tokens 拆到每个 skill。 */
        catalogEntries,
        total: frame + catalog + pinnedTokens,
        budget: RESIDENT_TOKEN_BUDGET,
        pinnedBudget: PINNED_MAX_TOKENS,
        pinnedCount: pinnedEntries.length,
        /** 置顶逐条明细：账本的「按行关闭」必须落到具体条目。 */
        pinnedEntries: pinnedRows,
        /** 唯一可关的部分：当前置顶注入量。 */
        closableTokens: pinnedTokens,
        /**
         * 只有一小部分能由本产品关闭：其余要用户去调整外部配置。
         * 这就是「账本只展示与建议，不开放自由配置」的数据依据。
         */
        closableRows: rows.filter(row => row.closable).length,
        generatedAt: new Date(now()).toISOString(),
      }
    })
  }

  /* ============================================================
   * 2 · 证据链（R30）：为什么相信它
   * ============================================================ */
  async function evidence({ path }: { path: string }) {
    return guard(async () => {
      const entry = await store.readEntry(path)
      const events = await store.readEvents()
      const refs = events.filter(event => (event.ids ?? []).includes(entry.id))
      const since = now() - 30 * DAY
      const cites = citeCountsSince(events, since).get(entry.id) ?? 0
      const sessions = recallSessionsSince(events, since).get(entry.id) ?? new Set<string>()

      interface TimelineItem { at: string; actor: Actor; kind: string; text: string; note?: string }
      const timeline: TimelineItem[] = []
      const created = entry.createdAt !== '' && entry.createdAt !== '—' ? entry.createdAt : entry.asOf

      if (entry.origin !== '' && entry.origin !== '—') {
        timeline.push({
          at: created, actor: entry.origin === 'G1' ? 'human' : 'agent',
          kind: 'created', text: gateLabel(entry.origin), note: entry.title,
        })
      }
      for (const item of entry.evidence) {
        timeline.push({
          at: created,
          actor: item.gate === 'G1' ? 'human' : 'agent',
          kind: 'evidence',
          text: item.excerpt ?? '（无摘要）',
          note: item.session === undefined ? undefined : `会话 ${item.session}`,
        })
      }
      for (const event of refs) {
        const actor = actorOf(event.kind)
        let text = event.kind
        if (event.kind === 'cite') text = `被引用 ${(event.ids ?? []).length} 条（会话 ${event.session ?? '—'}）`
        else if (event.kind === 'recall') text = `被检索命中（会话 ${event.session ?? '—'}）`
        else if (event.kind === 'confirm') text = '人确认'
        else if (event.kind === 'reject') text = `人驳回：${event.query ?? ''}`
        else if (event.kind === 'undo-reject') text = '撤销驳回'
        else if (event.kind === 'archive') text = `归档：${event.query ?? ''}`
        else if (event.kind === 'keep') text = '再留 90 天'
        else if (event.kind === 'promote-auto') text = '系统自动升级'
        else if (event.kind === 'anchor-verify') text = '锚点校验'
        timeline.push({ at: event.at, actor, kind: event.kind, text, note: event.query })
      }
      timeline.sort((a, b) => (parseMs(a.at) ?? 0) - (parseMs(b.at) ?? 0))

      const completeness = {
        origin: entry.origin !== '' && entry.origin !== '—',
        evidence: entry.evidence.length > 0,
        cited: cites > 0,
        reviewed: entry.lastCitedAt !== undefined || entry.status === 'confirmed',
      }
      const pending = entry.status === 'hypothesis' || entry.status === 'observed'
      const basis = pending
        ? (sessions.size > 0 ? `跨 ${sessions.size} 个会话被引用，尚无反驳` : '尚未被引用，等待你确认')
        : entry.status === 'confirmed' ? '你已确认' : ''

      return {
        id: entry.id, path: entry.path, title: entry.title, status: entry.status,
        origin: entry.origin, timeline, completeness, cites,
        sessions: [...sessions], basis,
        /** 四要素缺哪一项说清楚，不画空白。 */
        missing: Object.entries(completeness).filter(([, ok]) => !ok).map(([key]) => key),
      }
    })
  }

  /* ============================================================
   * 3 · 可见性解释（R31）：为什么看不到
   * ============================================================ */
  async function whyNotVisible({ path, cwd, branch }: {
    path?: string; cwd?: string; branch?: string
  } = {}) {
    return guard(async () => {
      const entries = await store.scan()
      let scope: ScopeResolution | null = null
      if ((typeof cwd === 'string' && cwd.trim() !== '') || (typeof branch === 'string' && branch.trim() !== '')) {
        const projects = projectAliasesOf(entries)
        const resolved = typeof cwd === 'string' && cwd.trim() !== ''
          ? await resolveScope({ cwd, projects, entries })
          : { project: null, branch: null, branchSource: null, cwd: null, reasons: [] as string[], detail: '', parents: projectParentsOf(entries) }
        scope = typeof branch === 'string' && branch.trim() !== ''
          ? { ...resolved, branch: branch.trim() }
          : resolved
      }
      const view = scope === null
        ? null
        : { project: scope.project, branch: scope.branch, parents: scope.parents ?? projectParentsOf(entries) }
      const unscopedCount = entries.filter(entry => entry.unscoped).length

      interface Reason {
        code: string; title: string; detail: string
        fix: { kind: string; label: string; payload?: Record<string, string> }
      }
      const reasons: Reason[] = []
      const target = path === undefined || path === '' ? undefined : entries.find(entry => entry.path === path || entry.id === path)

      if (target !== undefined) {
        if (view !== null) {
          const visible = isEntryVisible({ project: target.project, branch: target.branch }, view)
          if (!visible) {
            /* R31 顺序：分支 > 父子 > 未归类。先给最可能的那一条。 */
            const branchOk = branchMatches(target.branch, view.branch)
            const lineage = view.project === null ? [] : projectLineage(view.project, view.parents)
            const projectOk = target.project === null || view.project === null
              ? true
              : lineage.includes(target.project)
            if (!projectOk && target.project !== null && view.project !== null) {
              reasons.push({
                code: 'parent-undeclared',
                title: `「${target.project}」未声明「${view.project}」为父项目`,
                detail: `当前会话在 ${view.project}，条目属于 ${target.project}，而 ${target.project}/index.md 没有声明 parent: ${view.project}。`,
                fix: { kind: 'declare-parent', label: `在 ${target.project}/index.md 声明 parent: ${view.project}`, payload: { project: target.project, parent: view.project } },
              })
            } else if (!branchOk) {
              reasons.push({
                code: 'branch-mismatch',
                title: `条目分支「${target.branch ?? '项目级'}」与会话分支「${view.branch ?? '未识别'}」互不匹配`,
                detail: '条目只对它自己的分支可见；会话分支必须等于它或以 `-` 为前缀。',
                fix: { kind: 'move-shared', label: '移到 _shared（仅机制 / 约定类）', payload: { path: target.path } },
              })
            }
          }
        }
        if (target.unscoped) {
          reasons.push({
            code: 'unscoped', title: '条目尚未归类到任何分支目录',
            detail: '未归类条目不会出现在任何分支作用域视图里。',
            fix: { kind: 'categorize', label: '归到某分支（同时计入节律待办）', payload: { path: target.path } },
          })
        }
        return {
          path: target.path, visible: reasons.length === 0, reasons, scope: view, unscopedCount,
          target: { id: target.id, title: target.title, branch: target.branch, project: target.project },
        }
      }

      /* 没有指定条目：给出三类可能原因 + 全库未归类计数。 */
      reasons.push(
        { code: 'branch-mismatch', title: '分支不匹配', detail: '条目分支与会话分支互不为前缀时不可见。', fix: { kind: 'new-in-branch', label: '在会话分支下新建' } },
        { code: 'parent-undeclared', title: '父子关系未声明', detail: '条目属于 work/A、会话在 work/B，A 未声明 parent 时不可见。', fix: { kind: 'declare-parent', label: '声明 parent（需人确认）' } },
        { code: 'unscoped', title: '尚未归类', detail: `${unscopedCount} 条条目还没落到分支目录。`, fix: { kind: 'categorize', label: '一键归类' } },
      )
      return { path: null, visible: false, reasons, scope: view, unscopedCount }
    })
  }

  /* ============================================================
   * 4 · 节律（R32）：本周 ≤3 件
   * ============================================================ */
  async function rhythm() {
    return guard(async () => {
      const entries = await store.scan()
      const misses = await store.readMisses()
      const nowMs = now()
      interface Card {
        id: string; tag: string; source: string; title: string
        impact: { entries: number; tokens: number | null; summary: string }
        costOfInaction: string
        action: { kind: string; label: string; paths?: string[]; queries?: string[] }
      }
      const cards: Card[] = []

      const retire = entries.filter(entry => {
        const ex = expiryOf(entry, nowMs)
        return ex.level === 'retire' && entry.status !== 'archived' && entry.status !== 'rejected'
      })
      if (retire.length > 0) {
        const tokens = retire.reduce((sum, entry) => sum + entry.tokens, 0)
        cards.push({
          id: 'retire', tag: '到期退役', source: 'retire',
          title: `${retire.length} 条已越过退役线，仍未退役`,
          impact: { entries: retire.length, tokens, summary: `归档可省 ${tokens.toLocaleString('zh-CN')} tokens` },
          costOfInaction: '不做的代价：到期条目继续占位；若被置顶，每个请求都在为它付费。',
          action: { kind: 'archive', label: `归档这 ${retire.length} 条`, paths: retire.map(entry => entry.path) },
        })
      }

      const stale = entries.filter(entry => entry.status === 'stale')
      if (stale.length > 0) {
        cards.push({
          id: 'stale', tag: '依据失效', source: 'anchor',
          title: `${stale.length} 条结论的依据失效或过期，待复核`,
          impact: { entries: stale.length, tokens: stale.reduce((sum, entry) => sum + entry.tokens, 0), summary: `影响 ${stale.length} 条记忆` },
          costOfInaction: '不做的代价：检索可能返回已经过时的结论。',
          action: { kind: 'review', label: '去复核', paths: stale.map(entry => entry.path) },
        })
      }

      const backlog = misses.filter(miss => miss.state === 'should-fill')
      if (backlog.length > 0) {
        const asked = backlog.reduce((sum, miss) => sum + (miss.count ?? 1), 0)
        cards.push({
          id: 'miss', tag: '未命中积压', source: 'miss',
          title: `${asked} 次未命中集中在 ${backlog.length} 个缺口`,
          impact: { entries: backlog.length, tokens: null, summary: `补 ${backlog.length} 条可减少 ${asked} 次未命中` },
          costOfInaction: '不做的代价：同类问题会被反复问，每次都要多试一轮。',
          action: { kind: 'fill', label: '去补库', queries: backlog.map(miss => miss.query) },
        })
      }

      /* 有 impact.tokens 的按 tokens 排，否则按影响条数排；只留 3 件，绝不凑数。 */
      cards.sort((a, b) => (b.impact.tokens ?? b.impact.entries) - (a.impact.tokens ?? a.impact.entries))
      const top = cards.slice(0, 3)
      return { cards: top, empty: top.length === 0, generatedAt: new Date(nowMs).toISOString() }
    })
  }

  /* ============================================================
   * 5 · 未命中出口（R34）：超期退回 / 软删
   * ============================================================ */
  async function missExpire({ query, apply = false, session = 'plugin' }: {
    query?: string; apply?: boolean; session?: string
  } = {}) {
    return guard(async () => {
      const misses = await store.readMisses()
      const nowMs = now()
      const expired = (miss: { state?: string; verifyAt?: string; stateAt?: string; lastAt?: string; at: string }): boolean => {
        if (miss.state !== 'verifying') return false
        const start = parseMs(miss.verifyAt ?? miss.stateAt ?? miss.lastAt ?? miss.at)
        return start !== null && start + MISS_VERIFY_DAYS * DAY <= nowMs
      }
      const targets = misses.filter(miss => (query === undefined || query === '' || miss.query === query) && expired(miss))
      const changed: string[] = []
      const failed: { query: string; error?: string }[] = []
      if (apply) {
        for (const target of targets) {
          try {
            /* 直接改内存副本再整体写回：保留 verifyAt / hits / count / sessions（验证记录不丢）。 */
            target.state = 'should-fill'
            target.stateAt = new Date(nowMs).toISOString()
            changed.push(target.query)
          } catch (error) {
            failed.push({ query: target.query, error: error instanceof Error ? error.message : String(error) })
          }
        }
        if (changed.length > 0) {
          await store.writeMisses(misses)
          await store.appendEvent({ session, kind: 'miss-expire', query: changed.join(' · ') })
        }
      }
      return {
        targets: targets.map(miss => ({
          query: miss.query, count: miss.count ?? 1,
          sessions: (miss.sessions ?? [miss.session]).length,
          verifyAt: miss.verifyAt ?? null,
        })),
        applied: apply, changed, failed, verifyDays: MISS_VERIFY_DAYS,
      }
    })
  }

  async function missDismiss({ query, until, session = 'plugin' }: {
    query: string; until?: string; session?: string
  }) {
    return guard(async () => {
      const text = String(query ?? '').trim()
      if (text === '') throw new Error('要 dismiss 的 query 不能为空')
      const misses = await store.readMisses()
      const target = misses.find(miss => miss.query === text)
      if (target === undefined) throw new Error(`未命中不存在：${text}`)
      const untilIso = typeof until === 'string' && until.trim() !== ''
        ? until
        : new Date(now() + 30 * DAY).toISOString()
      target.dismissedUntil = untilIso
      await store.writeMisses(misses)
      await store.appendEvent({ session, kind: 'miss-dismiss', query: text, reason: untilIso })
      return { query: text, dismissedUntil: untilIso, count: target.count ?? 1 }
    })
  }

  /* ============================================================
   * 6 · 召回审计（R36–R39）
   * ============================================================ */
  async function recallLog({ limit = 50, session, since }: {
    limit?: number; session?: string; since?: string
  } = {}) {
    return guard(async () => {
      const events = await store.readEvents()
      const sinceMs = since === undefined || since === '' ? null : parseMs(since)
      const recalls = events.filter(event => event.kind === 'recall'
        && (session === undefined || session === '' || event.session === session)
        && (sinceMs === null || (parseMs(event.at) ?? 0) >= sinceMs))
      const recent = recalls.slice(-Math.max(1, Math.min(200, limit))).reverse()
      const adoptEvents = events.filter(event => event.kind === 'adopt')
      return {
        records: recent.map(event => {
          const hits = event.hits ?? (event.ids ?? []).map(id => ({ id, reason: 'index' as const, score: 0, tokens: 0 }))
          const ids = new Set(event.ids ?? hits.map(hit => hit.id))
          const adoptForIds = adoptEvents.filter(adopt => (adopt.ids ?? []).some(id => ids.has(id)))
          const cited = adoptForIds.filter(adopt => adopt.adopt === 'cited').reduce((sum, adopt) => sum + (adopt.ids ?? []).length, 0)
          const human = adoptForIds.filter(adopt => adopt.adopt === 'human').reduce((sum, adopt) => sum + (adopt.ids ?? []).length, 0)
          return {
            at: event.at, session: event.session ?? '', query: event.query ?? '',
            t: event.t ?? event.at,
            hits: hits.length,
            injectedTokens: event.injectedTokens ?? null,
            /* 没有 adopt 数据时返回 null：未观测 ≠ 没用到。 */
            adoption: adoptForIds.length > 0
              ? { cited, human, unobserved: Math.max(0, ids.size - cited - human) }
              : null,
            excluded: (event.excluded ?? []).length,
          }
        }),
        total: recalls.length,
        note: recalls.length === 0 ? '还没有召回记录（旧库或尚未检索）。这不是「零命中」，是「没观测」。' : '',
      }
    })
  }

  async function recallDetail({ at, session }: { at: string; session?: string }) {
    return guard(async () => {
      const events = await store.readEvents()
      const recall = events.find(event => event.kind === 'recall' && event.at === at
        && (session === undefined || session === '' || event.session === session))
      if (recall === undefined) {
        return { found: false, reason: `没有找到时点 ${at} 的召回记录（可能未记录或已轮转）。`, hits: [], excluded: [] }
      }
      const hits = recall.hits ?? (recall.ids ?? []).map(id => ({ id, reason: 'index' as const, score: 0, tokens: 0 }))
      const adoptEvents = events.filter(event => event.kind === 'adopt'
        && (event.ids ?? []).some(id => (recall.ids ?? []).includes(id)))
      const adoptionOf = (id: string): 'cited' | 'human' | 'unobserved' => {
        const related = adoptEvents.filter(adopt => (adopt.ids ?? []).includes(id))
        if (related.some(adopt => adopt.adopt === 'human')) return 'human'
        if (related.some(adopt => adopt.adopt === 'cited')) return 'cited'
        return 'unobserved'
      }
      return {
        found: true,
        at: recall.at, session: recall.session ?? '', query: recall.query ?? '', t: recall.t ?? recall.at,
        injectedTokens: recall.injectedTokens ?? null,
        hits: hits.map(hit => ({ ...hit, adoption: adoptionOf(hit.id) })),
        excluded: recall.excluded ?? [],
      }
    })
  }

  async function recallAdopt({ ids = [], adopt = 'human', used, at, session = 'plugin' }: {
    ids?: string[]; adopt?: 'cited' | 'human'; used?: boolean; at?: string; session?: string
  }) {
    return guard(async () => {
      if (ids.length === 0) throw new Error('要标采纳的条目 id 不能为空')
      const event = await store.appendEvent({ session, kind: 'adopt', ids, adopt, used, query: at })
      return { adopt, ids, used: used ?? null, at: event.at }
    })
  }

  async function whyNotRecalled({ path, query, at }: {
    path?: string; query?: string; at?: string
  } = {}) {
    return guard(async () => {
      const entries = await store.scan()
      const events = await store.readEvents()
      const atMs = at === undefined || at === '' ? now() : parseMs(at)
      const recalls = events.filter(event => event.kind === 'recall'
        && (query === undefined || query === '' || event.query === query))
      const last = recalls.length === 0 ? undefined : recalls[recalls.length - 1]
      const target = path === undefined || path === '' ? undefined : entries.find(entry => entry.path === path || entry.id === path)

      if (target !== undefined) {
        if (target.status === 'archived' || target.status === 'rejected') {
          return { path: target.path, reason: 'state-excluded', reasonLabel: `状态为 ${target.status}，检索已排除`, fix: { kind: 'restore', label: '恢复后再查', payload: { path: target.path } } }
        }
        const asOf = parseMs(target.asOf)
        const observedAt = parseMs(target.observedAt)
        if (atMs !== null && ((asOf !== null && asOf > atMs) || (observedAt !== null && observedAt > atMs))) {
          return { path: target.path, reason: 'temporal-filtered', reasonLabel: '被双时间轴过滤', detail: `asOf=${target.asOf} · observedAt=${target.observedAt}`, fix: { kind: 'change-time', label: '改事实 / 得知时间或换查询时点', payload: { path: target.path } } }
        }
        if (last !== undefined && (last.excluded ?? []).some(item => item.id === target.id)) {
          return { path: target.path, reason: 'temporal-filtered', reasonLabel: '被双时间轴过滤', detail: (last.excluded ?? []).find(item => item.id === target.id)?.reason, fix: { kind: 'change-time', label: '改时间或换查询时点' } }
        }
        if (last !== undefined && !(last.ids ?? []).includes(target.id)) {
          const lastScope = last.scope ?? null
          const scopeMatches = lastScope === null
            || target.project === null
            || lastScope === 'personal'
            || lastScope === `work:${target.project}`
          return scopeMatches
            ? { path: target.path, reason: 'not-matched', reasonLabel: '词项未匹配', fix: { kind: 'change-query', label: '换同义词 / 收窄词项再查' } }
            : { path: target.path, reason: 'scope-filtered', reasonLabel: '被作用域过滤', fix: { kind: 'change-scope', label: '切换项目 / 分支或移到 _shared' } }
        }
        return { path: target.path, reason: 'matched', reasonLabel: '最近一次召回命中过它', fix: null }
      }

      return {
        path: null, reason: null,
        reasons: [
          { code: 'not-matched', title: '词项未匹配', detail: '换同义词、拆词或收窄查询。', fix: { kind: 'change-query', label: '换词再查' } },
          { code: 'temporal-filtered', title: '被时间轴过滤', detail: '事实当时尚未成立 / 当时尚未得知。', fix: { kind: 'change-time', label: '改时间或换查询时点' } },
          { code: 'scope-filtered', title: '被作用域过滤', detail: '分支 / 父子 / 项目不匹配。', fix: { kind: 'change-scope', label: '切换作用域' } },
          { code: 'state-excluded', title: '被状态排除', detail: '条目已归档 / 驳回。', fix: { kind: 'restore', label: '恢复条目' } },
        ],
      }
    })
  }

  /* ============================================================
   * 7 · 账本的唯一开关（R29）与可见性改正（R31/R26）
   * ============================================================ */
  /**
   * 关闭 / 打开一条置顶。
   *
   * 为什么用 `mergeMeta` 而不是 `patchMeta`：`patchMeta` 会刷新 `updated`，
   * 等于把「刚被人工动过」记成「这条记忆还新鲜」——会偷偷重置 134 天退役倒计时。
   * 置顶开关只改一个布尔字段，不该改变这条记忆的「最近使用」时间。
   */
  async function setPinned({ path, pinned = true, session = 'plugin' }: {
    path: string; pinned?: boolean; session?: string
  }) {
    return guard(async () => {
      const entry = await store.readEntry(path)
      await store.mergeMeta(path, { pinned }, { overwrite: ['pinned'] })
      await store.appendEvent({
        session, kind: pinned ? 'pin-on' : 'pin-off', ids: [entry.id], query: path,
      })
      return {
        path, id: entry.id, pinned,
        /** 关掉这一条能省多少（注入行口径）。 */
        savedTokens: pinned ? 0 : estimateTokens(`- [${entry.id}] ${entry.title}`),
      }
    })
  }

  /**
   * 声明父项目（结构变更，必须 `apply:true` 且由人二次确认）。
   *
   * 只改 `work/<project>/index.md` 的 `parent` 字段，不碰任何条目的正文。
   */
  async function declareParent({ project, parent, apply = false, session = 'plugin' }: {
    project: string; parent: string; apply?: boolean; session?: string
  }) {
    return guard(async () => {
      const safeProject = String(project ?? '').trim()
      const safeParent = String(parent ?? '').trim()
      if (safeProject === '' || safeParent === '') throw new Error('project / parent 都不能为空')
      if (safeProject === safeParent) throw new Error('不能把自己声明为父项目')
      const indexPath = `work/${safeProject}/index.md`
      const planned = { project: safeProject, parent: safeParent, path: indexPath, applied: false }
      if (!apply) return planned

      let existed = true
      let previous: string | null = null
      try {
        const current = await store.readEntry(indexPath)
        const value = current.frontmatter.parent
        previous = typeof value === 'string' ? value : null
      } catch {
        existed = false
      }
      if (!existed) {
        await store.createEntry({
          relPath: indexPath,
          frontmatter: {
            title: safeProject, kind: 'convention', layer: 'l0', status: 'confirmed', origin: 'G1',
            parent: safeParent,
          },
          body: `\n# ${safeProject}\n\n项目索引（由「可见性解释」创建）。\n`,
        })
      } else {
        await store.mergeMeta(indexPath, { parent: safeParent }, { overwrite: ['parent'] })
      }
      await store.appendEvent({ session, kind: 'declare-parent', query: `${safeProject} ← ${safeParent}` })
      return { ...planned, applied: true, created: !existed, previous }
    })
  }

  return {
    bill, evidence, whyNotVisible, rhythm,
    missExpire, missDismiss,
    recallLog, recallDetail, recallAdopt, whyNotRecalled,
    setPinned, declareParent,
  }
}
