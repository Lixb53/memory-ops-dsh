/**
 * store/types.ts —— 数据结构定义（无逻辑）
 *
 * 从 `store.ts` 拆出。这些接口被 `store`、`actions`、`stats` 三方共用，
 * 放在最底层可以避免循环依赖。
 */

/**
 * 一次召回里的一条命中明细（v10 召回审计，R36/R37）。
 *
 * 为什么要把明细写进事件而不是另建一张表：召回记录必须是事件流的**派生视图**，
 * 否则会变成两份「事实」（一张说命中过、一张说没命中过）。
 */
export interface RecallHit {
  id: string
  /** 命中理由：索引层 / 正文 / 置顶 / 显式指定。 */
  reason: 'index' | 'body' | 'pinned' | 'explicit'
  /** 相关度分（`search.ts::scoreOf`）。 */
  score: number
  /** 注入片段 tokens（不是条目体积）。 */
  tokens: number
}

/** 一条事件（append-only）。 */
export interface MemoryEvent {
  at: string
  session?: string
  kind: string
  ids?: string[]
  query?: string
  /** 归一后的词项（召回审计用；`search` 记录时写入）。 */
  terms?: string[]
  /** 召回作用域标签（如 `personal` / `work:x`）；空表示未限定。 */
  scope?: string | null
  /** 召回时点 t（ISO）；缺省 = 记录时刻。旧事件没有这一项。 */
  t?: string
  /** 命中明细。旧事件只有 `ids`，因此 UI 必须容忍这一项缺失。 */
  hits?: RecallHit[]
  /** 本次召回注入的 tokens 合计（片段口径，不是条目体积）。 */
  injectedTokens?: number
  /** 被时间轴 / 作用域排除的条目与原因（供 `whyNotRecalled`）。 */
  excluded?: { id: string; reason: string }[]
  /** 采纳三态：客观被引用 / 人判断 / 未观测到。 */
  adopt?: 'cited' | 'human' | 'unobserved'
  /** 人判断「用过」(true) /「没用」(false)；仅 `adopt: 'human'` 时有意义。 */
  used?: boolean
  /** 诊断原因码（未命中 / 未召回）。 */
  reason?: string
}

/** 一条未命中记录。 */
export interface MissRecord {
  at: string
  lastAt?: string
  session: string
  query: string
  /** 命中次数：草稿落库后，同一个 query 再次检索时命中的次数（验证期用）。 */
  hits: number
  count?: number
  state?: string
  stateAt?: string
  scope?: string
  drafts?: string[]
  /**
   * 出现过的会话集合。
   *
   * 为什么单独记：`count` 只回答「问过几次」，但「3 个会话都在问」比
   * 「一个会话里问了 3 次」重要得多——前者说明这是**共性问题**，后者可能只是一次困惑。
   * UI 上「N 次 / M 个会话」两个数字必须分开显示。
   */
  sessions?: string[]
  /**
   * 草稿落库后所在路径（验证期内点开能跳过去）。
   *
   * 设计稿写的是「已进 INBOX 第 N 行」，但实现里草稿落成独立 md 文件
   * （personal/misses/日期-slug.md），不是 INBOX 的一行。
   * 差异原因是：草稿是「一条结论」，适合独立成篇；
   * 而 INBOX 是「待流转的速记」。所以 UI 显示路径而不是行号——
   * 两者都指向「它落到哪了」，但如实反映实际落点更重要。
   */
  draftPath?: string
  /** 进入验证期的时间；配合 MISS_VERIFY_DAYS 算剩余天数。 */
  verifyAt?: string
  /**
   * 软删静默截止时间（v10 `missDismiss`）。
   *
   * 与硬删的区别：计数与验证记录都保留，只是到点前不再出现在待补库清单里。
   * 30 天后自动回到流水线——「暂时不需要」不等于「这个问题不存在」。
   */
  dismissedUntil?: string
}
