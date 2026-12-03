/**
 * v10 原语与图形 —— 徽章 / 按钮 / 环 / 折线 / 迷你柱 / 堆叠条 / 行动者标签。
 *
 * 三条不可退让的规则（memory-bank components.md）：
 *   1. 状态不只靠颜色：徽章必须带文字，行动者用文字标签；
 *   2. 数字缺失显示「—」，不显示 0；
 *   3. 破坏性操作用 danger 语义，不借主色。
 */

import { createElement, type ReactNode } from 'react'

import { actorLabel, num, statusLabel, tierLabel, type Tier } from './model.ts'

export const h = createElement

export function TierBadge({ tier }: { tier: Tier }): ReactNode {
  const cls = tier === 'fact' ? 'mo10-b-fact' : tier === 'principle' ? 'mo10-b-pr' : 'mo10-b-inf'
  return h('span', { className: `mo10-badge ${cls}` }, tierLabel(tier))
}

export function StatusBadge({ status }: { status: string }): ReactNode {
  let cls = 'mo10-b-gray'
  if (status === 'confirmed' || status === 'reinforced' || status === 'active') cls = 'mo10-b-ok'
  else if (status === 'hypothesis' || status === 'observed' || status === 'stale' || status === 'verifying') cls = 'mo10-b-inf'
  else if (status === 'rejected') cls = 'mo10-b-bad'
  return h('span', { className: `mo10-badge ${cls}` }, statusLabel(status))
}

export function Badge({ label, cls }: { label: string; cls: string }): ReactNode {
  return h('span', { className: `mo10-badge ${cls}` }, label)
}

export function Btn({ label, onClick, primary, danger, small, disabled, title }: {
  label: string
  onClick: () => void
  primary?: boolean
  danger?: boolean
  small?: boolean
  disabled?: boolean
  title?: string
}): ReactNode {
  const cls = ['mo10-btn', primary === true ? 'pri' : '', danger === true ? 'danger' : '', small === true ? 'sm' : '']
    .filter(Boolean).join(' ')
  return h('button', { type: 'button', className: cls, disabled: disabled === true, title, onClick: disabled === true ? undefined : onClick }, label)
}

export function ActorTag({ actor }: { actor: 'human' | 'agent' | 'system' }): ReactNode {
  const cls = actor === 'human' ? 'mo10-a-human' : actor === 'agent' ? 'mo10-a-agent' : 'mo10-a-system'
  return h('span', { className: `mo10-actor ${cls}` }, actorLabel(actor))
}

/** 环：value 为 0–1；null 表示「算不出来」，环画虚位并标 —。 */
export function Donut({ value, size = 52, color = 'var(--status-ok)', label }: {
  value: number | null
  size?: number
  color?: string
  label?: string
}): ReactNode {
  const ratio = value === null ? 0 : Math.max(0, Math.min(1, value))
  const radius = size / 2 - 6
  const circumference = 2 * Math.PI * radius
  const dash = circumference * ratio
  return h('svg', {
    width: size, height: size, viewBox: `0 0 ${size} ${size}`,
    role: 'img', 'aria-label': label ?? (value === null ? '算不出来' : `${Math.round(ratio * 100)}%`),
  },
  h('circle', { cx: size / 2, cy: size / 2, r: radius, fill: 'none', stroke: 'var(--border-default)', strokeWidth: 7 }),
  h('circle', {
    cx: size / 2, cy: size / 2, r: radius, fill: 'none', stroke: color, strokeWidth: 7,
    strokeDasharray: `${dash} ${circumference}`, strokeLinecap: 'round',
    transform: `rotate(-90 ${size / 2} ${size / 2})`,
  }),
  value === null
    ? h('text', { x: '50%', y: '55%', textAnchor: 'middle', dominantBaseline: 'middle', fill: 'var(--text-muted)', fontSize: 13 }, '—')
    : null)
}

/** 折线：values 为空或全等时画一条平线。 */
export function Spark({ values, width = 120, height = 32, color = 'var(--interactive-primary)' }: {
  values: number[]
  width?: number
  height?: number
  color?: string
}): ReactNode {
  if (values.length === 0) return h('span', { className: 'mo10-muted' }, '—')
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1
  const points = values.map((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * width
    const y = height - ((value - min) / span) * (height - 4) - 2
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
  return h('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' },
    h('polyline', { points, fill: 'none', stroke: color, strokeWidth: 2 }))
}

/**
 * 迷你柱：数量级对比。
 *
 * ⚠️ 只接受**多个同类量**。单值不要传：柱高会自归一化（value / max = 1），
 * 1 根柱恒为满格——详情「被引用」栏就因为传了 `[Math.max(1, cites)]`，
 * 让 0 次的条目也画出一条满格柱（2026-11-30 截图评审）。单值请看
 * `citeChartOf`（v10/model.ts）的三态处理。
 */
export function MiniBars({ values, width = 60, height = 30, color = 'var(--interactive-primary)' }: {
  values: number[]
  width?: number
  height?: number
  color?: string
}): ReactNode {
  if (values.length === 0) return h('span', { className: 'mo10-muted' }, '—')
  const max = Math.max(...values) || 1
  const barWidth = width / values.length
  /*
   * 0 值不消失，画一条 2px 的淡底痕。
   *
   * 早先 0 高度 = 0，三桶里两个 0 时整块只剩一根孤立竖条（2026-11 截图：
   * 「待你处理 1 条」旁边一根绿柱，看着像渲染坏了，实际只是两个空桶不可见）。
   * 空桶必须能看见——否则读者没法知道这里到底有几个桶。
   */
  return h('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true' },
    values.map((value, index) => {
      const barHeight = value === 0 ? 2 : Math.max(2, (value / max) * (height - 2))
      return h('rect', {
        key: index,
        x: (index * barWidth + 1).toFixed(1),
        y: (height - barHeight).toFixed(1),
        width: (barWidth - 2).toFixed(1),
        height: barHeight.toFixed(1),
        fill: color,
        fillOpacity: value === 0 ? 0.15 : 1,
        rx: 1,
      })
    }))
}

/** 堆叠条：段宽 = 各段 token / 合计。 */
export function StackBar({ segments }: { segments: { value: number; color: string }[] }): ReactNode {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1
  return h('div', { className: 'mo10-stack', role: 'img', 'aria-label': '成本构成' },
    segments.map((segment, index) => h('i', {
      key: index,
      style: { width: `${(segment.value / total) * 100}%`, background: segment.color },
    })))
}

/** 体积条宽度（体积相对上限的视觉编码，仅用于可扫读）。 */
export function sizeWidth(tokens: number, maxTokens: number): string {
  if (maxTokens <= 0) return '0%'
  return `${Math.max(4, Math.min(100, (tokens / maxTokens) * 100)).toFixed(1)}%`
}

export function KV({ label, value }: { label: string; value: string }): ReactNode {
  return h('div', { className: 'mo10-kv' }, label, h('b', null, value))
}

/** 占位数字：null → —。 */
export function figure(value: number | null | undefined): string {
  return num(value)
}