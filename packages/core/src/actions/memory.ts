/**
 * actions/memory.ts —— 记忆条目自身的写操作（状态机 / 正文 / 归档）
 *
 * ## 为什么 memory 是最底层
 *
 * 依赖分析（拆分前实测）显示，跨领域调用只有两条：
 *   `compact → writeBody`（维护 → 记忆）
 *   `promoteInbox → writeBody`（INBOX → 记忆）
 *
 * 两条都指向本模块，而本模块**不反向依赖任何领域**。
 * 所以它先被创建，再作为参数传给 inbox / maintenance。
 * 这样不会出现循环引用，也不需要事件总线之类的间接层。
 *
 * ## 状态机的两条表必须分清楚
 *
 * `setStatus` 用的是 **`canHumanTransition`（人的表）**，不是 `canTransition`（自动的表）。
 * 这是踩过真事故的地方：早先用自动表校验，而待处理队列里最常见的就是
 * hypothesis，于是每次点「确认」都报「非法状态迁移：hypothesis → confirmed」，
 * 且总览入口连这句都不显示——用户看到的是「点了没反应」。
 * 详见 `schema.ts` 的 `HUMAN_STATE_TRANSITIONS` 注释。
 */

import {
  CONFIDENCE_STATES, STATE_CONFIDENCE, canHumanTransition,
  type ConfidenceState,
} from '../schema.ts'
import { inspectText, auditRecord } from '../privacy.ts'
import type { MemoryEntry } from '../store.ts'
import { guard, type ActionContext } from './context.ts'

/** 一条记忆写操作的结果形状。 */

/** 建记忆领域的能力集。 */
export function createMemoryActions({ store, now }: ActionContext) {
  /** 写回正文（保留 frontmatter）。带隐私闸门。 */
  async function writeBody({ path, body, session = 'plugin' }: {
    path: string; body: string; session?: string
  }) {
    const privacy = inspectText(body)
    if (privacy.blocked) {
      return {
        ok: false as const,
        kind: 'blocked' as const,
        blocked: true,
        reason: privacy.reason,
        masked: privacy.masked,
        audit: auditRecord(body, privacy.findings),
        hint: '正文里有疑似密钥，已拒写。改完再存，或用脱敏版本。',
      }
    }
    return guard(async () => {
      const entry = await store.writeBody(path, body)
      await store.appendEvent({ session, kind: 'write', ids: [entry.id] })
      return { entry: { id: entry.id, path: entry.path, tokens: entry.tokens, lines: entry.lines } }
    })
  }

  /** 改状态（含驳回、确认、降级）。 */
  async function setStatus({ path, status, reason, session = 'plugin' }: {
    path: string; status: string; reason?: string; session?: string
  }) {
    if (!CONFIDENCE_STATES.includes(status as ConfidenceState)) {
      return {
        ok: false as const,
        kind: 'invalid-state' as const,
        error: `状态必须是 ${CONFIDENCE_STATES.join(' / ')}`,
        hint: '记忆状态只能是置信度状态机里的值。',
      }
    }
    if (status === 'rejected' && String(reason ?? '').trim() === '') {
      return {
        ok: false as const,
        kind: 'invalid-input' as const,
        error: '驳回必须写一句理由（30 天后可复查）',
        hint: '驳回会静默 30 天，没有理由就无法在复核时判断当初为什么否掉它。',
      }
    }
    return guard(async () => {
      const current = await store.readEntry(path)
      /**
       * 必须用**人**的迁移表，不是自动爬升的那张。
       * 这一条调用就是 UI 上「确认」按钮的实现，详见文件头注释。
       */
      if (!canHumanTransition(current.status, status)) {
        throw new Error(`非法状态迁移：${current.status} → ${status}`)
      }
      const patch: Record<string, unknown> = {
        status,
        confidence: STATE_CONFIDENCE[status as ConfidenceState] ?? current.confidence,
      }
      if (status === 'rejected') {
        patch.refuted_reason = String(reason).trim()
        patch.refuted_at = new Date(now()).toISOString()
      }
      if (status === 'confirmed') patch.confirmed_at = new Date(now()).toISOString()
      const entry = await store.patchMeta(path, patch)
      await store.appendEvent({
        session, kind: 'status', ids: [entry.id], query: `${current.status} → ${status}`,
      })
      return { entry: { id: entry.id, path: entry.path, status: entry.status } }
    })
  }

  /** 确认推断。 */
  async function confirm({ path, session = 'plugin' }: { path: string; session?: string }) {
    return setStatus({ path, status: 'confirmed', session })
  }

  /** 驳回推断（30 天静默）。 */
  async function reject({ path, reason, session = 'plugin' }: {
    path: string; reason: string; session?: string
  }) {
    return setStatus({ path, status: 'rejected', reason, session })
  }

  /** 撤销驳回。 */
  async function undoReject({ path, session = 'plugin' }: { path: string; session?: string }) {
    return setStatus({ path, status: 'reinforced', session })
  }

  /** 归档退役。 */
  async function archive({ path, reason = '到期退役', session = 'plugin' }: {
    path: string; reason?: string; session?: string
  }) {
    return guard(async () => {
      const result = await store.archiveEntry({ relPath: path, reason })
      await store.appendEvent({ session, kind: 'archive', ids: [path] })
      return { archived: result }
    })
  }

  /** 再留 90 天。 */
  async function keep({ path, session = 'plugin' }: { path: string; session?: string }) {
    return guard(async () => {
      const entry = await store.keepLonger({ relPath: path })
      await store.appendEvent({ session, kind: 'keep', ids: [entry.id] })
      return { kept: { id: entry.id, path: entry.path, updatedAt: entry.updatedAt } }
    })
  }

  /**
   * 彻底删除某条记忆（不可恢复）。
   *
   * 为什么必须带理由：删完正文就没了，唯一剩下的痕迹是事件流里那条 `delete`。
   * 理由为空时拒绝执行——否则三个月后没人知道当初为什么删。
   * 这是**人**的逃生口；agent 工具（memory_write）不暴露它。
   */
  async function deleteEntry({ path, reason }: { path: string; reason: string }) {
    return guard(async () => {
      const trimmed = reason.trim()
      if (trimmed === '') throw new Error('彻底删除要写理由：删完只剩事件流里那一条记录')
      const deleted = await store.deleteEntryPhysical({ relPath: path, reason: trimmed })
      return { deleted }
    })
  }

  /**
   * 归类 / 移动：把条目搬到目标分支目录（`work/<project>/<branch>/`，或 `personal/`）。
   *
   * 这是「可见性诊断」里那几条（未归类 / 分支不匹配 / 移到 _shared）**唯一能治病的手**：
   * 诊断只解释原因，不搬文件；真正让条目进作用域的是这个动作。
   * 不传 project 就是个人域；`_shared` 需要 knowledgeKind，准入闸门仍在 store 里。
   */
  async function reclassifyEntry({ path, project, branch, knowledgeKind, reason = '界面归类' }: {
    path: string
    project?: string
    branch?: string
    knowledgeKind?: string
    reason?: string
  }) {
    return guard(async () => {
      const moved = await store.moveEntry({ relPath: path, project, branch, knowledgeKind, reason })
      return { moved }
    })
  }

  /**
   * 人手动新建一条记忆条目（「记一条规则」）。
   *
   * ## 为什么不绕 INBOX
   *
   * 投递口（`/remember`、快速捕获）只负责「先记下来」；而一条已经想清楚的规则
   * 应当直接落成档案。早先面板只能投递、不能新建，用户想手动记一条本工作域的
   * 规则时找不到任何入口——这正是 `ui.md` 里 `new-in-branch` 那个「改正动作」
   * 一直只有文案、没有实现留下的洞。
   *
   * 落点规则与 `reclassifyEntry` 一致：不给 project 就是个人域；工作域必须给分支；
   * `_shared` 的 knowledgeKind 准入仍由 store 把关（写错会抛中文原因）。
   * 状态直接 `confirmed`：R9 人的判断不受计数器约束，人写下的规则就是拍过板。
   */
  async function createMemory({ title, body = '', project = '', branch = '', knowledgeKind, session = 'plugin' }: {
    title: string; body?: string; project?: string; branch?: string; knowledgeKind?: string; session?: string
  }) {
    const name = String(title ?? '').trim()
    if (name === '') {
      return {
        ok: false as const, kind: 'invalid-input' as const,
        error: '标题不能为空',
        hint: '一句话说清这条规则，例：「提交前先跑 pnpm typecheck」。',
      }
    }
    const text = String(body ?? '')
    const privacy = inspectText(`${name}\n${text}`)
    if (privacy.blocked) {
      return {
        ok: false as const, kind: 'blocked' as const, blocked: true,
        reason: privacy.reason, masked: privacy.masked,
        audit: auditRecord(name, privacy.findings),
        hint: '命中隐私闸门，已拒写。可用脱敏后的文本重存。',
      }
    }
    return guard(async () => {
      const projectName = String(project ?? '').trim()
      const branchName = String(branch ?? '').trim()
      if (projectName !== '' && branchName === '') {
        throw new Error('工作域必须给分支名（跨分支共享请用 _shared）')
      }
      const date = new Date(now()).toISOString().slice(0, 10)
      const dir = projectName === ''
        ? 'personal/notes'
        : branchName === '_shared' ? `work/${projectName}/_shared` : `work/${projectName}/${branchName}`
      const slug = slugOf(name, date)
      const kind = knowledgeKind === undefined ? '' : String(knowledgeKind).trim()
      let created: MemoryEntry | undefined
      for (let attempt = 0; attempt < 5 && created === undefined; attempt += 1) {
        const relPath = attempt === 0 ? `${dir}/${slug}.md` : `${dir}/${slug}-${attempt + 1}.md`
        try {
          created = await store.createEntry({
            relPath,
            frontmatter: {
              title: name,
              /** 条目类型：人写下的规则 = principle（界面按 origin G1 仍显示「事实」层级）。 */
              kind: 'principle',
              layer: 'l2',
              status: 'confirmed',
              confidence: 0.9,
              origin: 'G1',
              created: date,
              updated: date,
              /** `_shared` 准入只看这个字段，必须原样带上。 */
              ...(kind === '' ? {} : { knowledgeKind: kind }),
            },
            body: text,
          })
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          /* 同名文件已存在：换 -2/-3 再试；其它错误（含 _shared 准入）原样抛出。 */
          if (!message.includes('已存在')) throw error
        }
      }
      if (created === undefined) throw new Error(`同名条目太多，换个标题再试（${dir}/${slug}）`)
      await store.appendEvent({ session, kind: 'create', ids: [created.id], query: name.slice(0, 60) })
      return { created: { id: created.id, path: created.path, title: created.title } }
    })
  }

  /**
   * 批量归档。
   *
   * 必须报出失败数：部分失败却返回「已归档 N 条」会让人以为清干净了。
   * 这是既有行为，拆分时保留。
   */
  async function batchArchive({ paths = [], reason = '批量退役', session = 'plugin' }: {
    paths?: string[]; reason?: string; session?: string
  }) {
    const archived: { from: string; to: string }[] = []
    const failed: { path: string; error?: string }[] = []
    for (const path of paths) {
      const result = await archive({ path, reason, session })
      if (result.ok) archived.push(result.archived)
      else failed.push({ path, error: result.error })
    }
    return { ok: true as const, archived, failed }
  }

  return {
    writeBody, setStatus, confirm, reject, undoReject, archive, deleteEntry, reclassifyEntry,
    createMemory, keep, batchArchive,
  }
}

/**
 * 标题 → 文件名：去掉会破坏路径或 Markdown 解析的字符，截断 40 字。
 *
 * 中文标题原样保留（库里已有 `INBOX-提升-2026-…` 这类文件名），
 * 只处理 `\ / : * ? " < > | # %` 与空白、换行。
 */
function slugOf(title: string, stamp: string): string {
  const cleaned = title
    .replace(/[\\/:*?"<>|#%\r\n\t]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  return cleaned === '' ? `note-${stamp}` : cleaned
}
