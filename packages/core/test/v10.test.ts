/**
 * v10 能力测试：账本 / 证据链 / 可见性 / 节律 / 未命中出口 / 召回审计 / 双时间轴。
 *
 * 这些是 v10 新增的 10 条能力，它们共同兑现「一个工作面 + 三条可解释性」。
 * 测试重点不是「返回了对象」，而是三条硬口径：
 *   1. 三行之和 = total（账本不许自相矛盾）；
 *   2. 缺数据给 null/原因，不返回 0 冒充「是零」；
 *   3. 事件只追加：dismiss / expire / adopt 都能从事件流读回来。
 */

import assert from 'node:assert/strict'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

import { createActions } from '../src/actions.ts'
import { createStore } from '../src/store.ts'
import { INBOX_HEADER } from '../src/parse.ts'

/** 固定时间基准：2025-06-01，所有「多少天前」用例都相对它算。 */
const NOW = Date.parse('2025-06-01T00:00:00.000Z')
const DAY = 86_400_000

let root: string

before(async () => {
  root = await fsp.mkdtemp(path.join(os.tmpdir(), 'memory-ops-v10-'))
})

after(async () => {
  await fsp.rm(root, { recursive: true, force: true })
})

async function fresh(name: string, nowMs?: number) {
  const dir = path.join(root, name)
  const now = nowMs === undefined ? undefined : () => nowMs
  const store = createStore({ root: dir, now })
  await store.ensureLayout()
  await fsp.writeFile(
    path.join(dir, 'personal', 'INBOX.md'),
    `---\nid: personal.INBOX\ntitle: INBOX\nlayer: l2\nstatus: active\n---\n\n# INBOX\n\n${INBOX_HEADER}\n`,
    'utf8',
  )
  return { actions: createActions({ store, now }), store, dir }
}

function assertOk<T>(result: unknown): T {
  const record = result as { ok?: boolean; error?: string }
  assert.equal(record?.ok, true, record?.error ?? '期望成功')
  return result as T
}

async function seed(store: ReturnType<typeof createStore>, relPath: string, frontmatter: Record<string, unknown>, body: string) {
  return store.createEntry({ relPath, frontmatter, body: `\n# ${frontmatter.title ?? 'x'}\n\n${body}\n` })
}

describe('v10 · 账本 bill（R29）', () => {
  it('空库：三行之和 = total，框架与 skill 不可关、置顶可关', async () => {
    const { actions } = await fresh('bill-empty', NOW)
    const bill = assertOk<Record<string, unknown>>(await actions.bill({})) as {
      rows: { id: string; tokens: number; closable: boolean }[]
      total: number
    }
    assert.equal(bill.rows.length, 3)
    assert.equal(bill.rows.reduce((sum, row) => sum + row.tokens, 0), bill.total)
    assert.equal(bill.rows.find(row => row.id === 'frame')?.closable, false)
    assert.equal(bill.rows.find(row => row.id === 'catalog')?.closable, false)
    assert.equal(bill.rows.find(row => row.id === 'pinned')?.closable, true)
  })

  it('有 skill 与置顶：total = 框架 + skill + 置顶', async () => {
    const { actions } = await fresh('bill-filled', NOW)
    const bill = assertOk<Record<string, unknown>>(await actions.bill({
      skillDescriptions: [{ name: 'a', path: '', description: 'x', descriptionTokens: 50 }],
      pinnedTokens: 30,
    })) as { rows: { id: string; tokens: number }[]; total: number }
    const frame = bill.rows.find(row => row.id === 'frame')?.tokens ?? -1
    assert.equal(bill.total, frame + 50 + 30)
  })
})

describe('v10 · 证据链 evidence（R30）', () => {
  it('G1 录入的条目：来源齐备，但无 evidence 项时如实标缺', async () => {
    const { actions, store } = await fresh('evidence', NOW)
    await seed(store, 'personal/principles/cn.md', {
      title: '中文作答', kind: 'principle', layer: 'l2', status: 'confirmed',
      confidence: 0.9, origin: 'G1', created: '2024-01-01', updated: '2024-01-01',
    }, '一律中文。')
    const ev = assertOk<Record<string, unknown>>(await actions.evidence({ path: 'personal/principles/cn.md' })) as {
      timeline: unknown[]; completeness: Record<string, boolean>; basis: string
    }
    assert.ok(ev.timeline.length >= 1)
    assert.equal(ev.completeness.origin, true)
    assert.equal(ev.completeness.evidence, false)
    assert.equal(ev.basis, '你已确认')
  })
})

describe('v10 · 可见性解释 whyNotVisible（R31）', () => {
  it('个人域条目在无作用域时可见', async () => {
    const { actions, store } = await fresh('wnv-visible', NOW)
    await seed(store, 'personal/identity/me.md', {
      title: '我', kind: 'fact', layer: 'l2', status: 'confirmed', origin: 'G1',
      created: '2024-01-01', updated: '2024-01-01',
    }, '关于我。')
    const w = assertOk<Record<string, unknown>>(await actions.whyNotVisible({ path: 'personal/identity/me.md' })) as {
      visible: boolean; reasons: unknown[]
    }
    assert.equal(w.visible, true)
    assert.equal(w.reasons.length, 0)
  })

  it('不给条目时返回三类可能原因', async () => {
    const { actions } = await fresh('wnv-reasons', NOW)
    const w = assertOk<Record<string, unknown>>(await actions.whyNotVisible({})) as {
      reasons: { code: string }[]
    }
    assert.deepEqual(w.reasons.map(reason => reason.code), ['branch-mismatch', 'parent-undeclared', 'unscoped'])
  })
})

describe('v10 · 节律 rhythm（R32）', () => {
  it('超过 134 天未引用的条目成为「到期退役」卡', async () => {
    const { actions, store } = await fresh('rhythm-retire', NOW)
    await seed(store, 'personal/principles/old.md', {
      title: '旧原则', kind: 'principle', layer: 'l0', status: 'confirmed', origin: 'G1',
      created: '2020-01-01', updated: '2020-01-01',
    }, '过时了。')
    const r = assertOk<Record<string, unknown>>(await actions.rhythm()) as {
      cards: { tag: string }[]; empty: boolean
    }
    assert.ok(r.cards.length <= 3)
    assert.ok(r.cards.some(card => card.tag === '到期退役'))
    assert.equal(r.empty, false)
  })

  it('没有任何来源时说「这周不用管」，不凑数', async () => {
    const { actions } = await fresh('rhythm-empty', NOW)
    const r = assertOk<Record<string, unknown>>(await actions.rhythm()) as { cards: unknown[]; empty: boolean }
    assert.equal(r.cards.length, 0)
    assert.equal(r.empty, true)
  })
})

describe('v10 · 未命中出口（R34）', () => {
  it('dismiss 后从流水线消失，但计入 dismissed，不删计数', async () => {
    const { actions, store } = await fresh('dismiss', NOW)
    await store.recordMiss({ query: '如何部署', session: 's1' })
    const before = assertOk<Record<string, unknown>>(await actions.misses({})) as { total: number }
    assert.equal(before.total, 1)
    const dismissed = assertOk<Record<string, unknown>>(await actions.missDismiss({ query: '如何部署' })) as { dismissedUntil: string }
    assert.ok(dismissed.dismissedUntil.length > 0)
    const afterMiss = assertOk<Record<string, unknown>>(await actions.misses({})) as { total: number; dismissed: number }
    assert.equal(afterMiss.total, 0)
    assert.equal(afterMiss.dismissed, 1)
  })

  it('验证期超期 → 退回 should-fill，并保留 verifyAt 验证记录', async () => {
    const { actions, store } = await fresh('expire', NOW)
    await store.recordMiss({ query: '补丁怎么写', session: 's1' })
    await store.updateMiss({
      query: '补丁怎么写', state: 'verifying',
      verifyAt: new Date(NOW - 10 * DAY).toISOString(),
    })
    const dry = assertOk<Record<string, unknown>>(await actions.missExpire({})) as { targets: unknown[]; applied: boolean }
    assert.equal(dry.targets.length, 1)
    assert.equal(dry.applied, false)
    const applied = assertOk<Record<string, unknown>>(await actions.missExpire({ apply: true })) as { changed: string[] }
    assert.equal(applied.changed.length, 1)
    const miss = (await store.readMisses()).find(item => item.query === '补丁怎么写')
    assert.equal(miss?.state, 'should-fill')
    assert.ok(miss?.verifyAt !== undefined, '验证记录应被保留')
  })
})

describe('v10 · 账本唯一开关与结构变更', () => {
  it('setPinned(false) 真的关掉置顶，且不改「最近使用」日期', async () => {
    const { actions, store } = await fresh('pin', NOW)
    await seed(store, 'personal/principles/cn.md', {
      title: '中文作答', kind: 'principle', layer: 'l2', status: 'confirmed', origin: 'G1',
      created: '2024-01-01', updated: '2024-01-01', pinned: true,
    }, '一律中文。')
    const result = assertOk<Record<string, unknown>>(await actions.setPinned({
      path: 'personal/principles/cn.md', pinned: false,
    })) as { pinned: boolean; savedTokens: number }
    assert.equal(result.pinned, false)
    assert.ok(result.savedTokens > 0)
    const entry = await store.readEntry('personal/principles/cn.md')
    assert.equal(entry.pinned, false)
    /* 关置顶只改布尔字段：不许把 134 天退役倒计时偷偷清零。 */
    assert.equal(entry.updatedAt, '2024-01-01')
  })

  it('declareParent 默认 dry-run；apply 后 index 写入 parent', async () => {
    const { actions, store } = await fresh('parent', NOW)
    const dry = assertOk<Record<string, unknown>>(await actions.declareParent({
      project: 'child', parent: 'main',
    })) as { applied: boolean }
    assert.equal(dry.applied, false)

    const applied = assertOk<Record<string, unknown>>(await actions.declareParent({
      project: 'child', parent: 'main', apply: true,
    })) as { applied: boolean; created: boolean }
    assert.equal(applied.applied, true)
    const entry = await store.readEntry('work/child/index.md')
    assert.equal(entry.frontmatter.parent, 'main')
  })
})

describe('v10 · 召回审计（R36–R39）', () => {
  it('检索 → 召回记录 → 逐条明细 → 标采纳（human）', async () => {
    const { actions, store } = await fresh('recall', NOW)
    await seed(store, 'personal/identity/cn.md', {
      title: '中文作答规则', kind: 'principle', layer: 'l2', status: 'confirmed', origin: 'G1',
      created: '2024-01-01', updated: '2024-01-01',
    }, '回答一律中文。')
    assertOk(await actions.search({ query: '中文', record: true }))

    const log = assertOk<Record<string, unknown>>(await actions.recallLog({})) as {
      records: { at: string; session: string; query: string; injectedTokens: number | null }[]
    }
    assert.ok(log.records.length >= 1)
    const record = log.records[0]!
    assert.equal(record.query, '中文')
    assert.ok(record.injectedTokens !== null)

    const detail = assertOk<Record<string, unknown>>(await actions.recallDetail({ at: record.at, session: record.session })) as {
      found: boolean; hits: { id: string; adoption: string }[]
    }
    assert.equal(detail.found, true)
    assert.ok(detail.hits.length >= 1)
    const id = detail.hits[0]!.id

    assertOk(await actions.recallAdopt({ ids: [id], adopt: 'human', used: true }))
    const detail2 = assertOk<Record<string, unknown>>(await actions.recallDetail({ at: record.at, session: record.session })) as {
      hits: { id: string; adoption: string }[]
    }
    assert.equal(detail2.hits.find(hit => hit.id === id)?.adoption, 'human')
  })

  it('双时间轴：asOf 在未来的条目默认查不到，换查询时点后可见', async () => {
    const { actions, store } = await fresh('temporal', NOW)
    await seed(store, 'personal/plans/future.md', {
      title: '未来计划', kind: 'plan', layer: 'l2', status: 'confirmed', origin: 'G1',
      created: '2024-01-01', updated: '2024-01-01', as_of: '2030-01-01',
    }, '上线时间待定。')

    const nowRes = assertOk<Record<string, unknown>>(await actions.search({ query: '未来计划', record: false })) as { total: number }
    assert.equal(nowRes.total, 0)

    const withExcluded = assertOk<Record<string, unknown>>(await actions.search({
      query: '未来计划', record: false, includeTemporalFiltered: true,
    })) as { excluded?: { id: string }[] }
    assert.ok((withExcluded.excluded ?? []).some(item => item.id.includes('future')))

    const futureRes = assertOk<Record<string, unknown>>(await actions.search({
      query: '未来计划', record: false, at: '2031-01-01',
    })) as { total: number }
    assert.equal(futureRes.total, 1)

    const why = assertOk<Record<string, unknown>>(await actions.whyNotRecalled({ path: 'personal/plans/future.md' })) as { reason: string }
    assert.equal(why.reason, 'temporal-filtered')
  })
})
