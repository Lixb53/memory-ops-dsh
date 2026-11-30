/**
 * v10 详情：引用柱三态的单测。
 *
 * ## 为什么这条必须有单测
 *
 * 上一版详情右栏写的是 `MiniBars({ values: [Math.max(1, cites)] })`：
 * 单值柱自归一化成满格，于是「被引用 0 次」的条目也顶着一条满格柱——
 * 数字说 0、图形说满（截图评审 2026-11-30 圈的就是它）。
 *
 * 这类 bug 没有逻辑分支可测、也不会让写盘测试变红，只能靠「读数投影」这一层
 * 被断言钉住：取不到 / 真 0 / 有数据 必须是三种不同的结果，不许互相冒充。
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

const LOGIC = await import('../lib/client-logic.mjs')
const { citeChartOf, heatColor } = LOGIC

describe('树图热度色：只回令牌，不回裸色值', () => {
  it('四档分别落到 --heat-1..4，切主题不用改 TS', () => {
    assert.equal(heatColor(10, 10), 'var(--heat-4)')
    assert.equal(heatColor(6, 10), 'var(--heat-3)')
    assert.equal(heatColor(3, 10), 'var(--heat-2)')
    assert.equal(heatColor(1, 10), 'var(--heat-1)')
  })

  it('没有任何引用（max 为 0）也不除以零、不返回裸色', () => {
    assert.equal(heatColor(0, 0), 'var(--heat-1)')
    for (const value of [heatColor(0, 0), heatColor(5, 5), heatColor(2, 9)]) {
      assert.match(value, /^var\(--heat-[1-4]\)$/, `出现非令牌颜色：${value}`)
    }
  })
})

describe('引用柱三态（取不到 / 真 0 / 有数据）', () => {
  it('取不到流水：给 missing，写「—」，不冒充 0', () => {
    for (const value of [undefined, []]) {
      const chart = citeChartOf(value, null)
      assert.equal(chart.mode, 'missing')
      assert.match(chart.caption, /读不到/)
      assert.equal('bars' in chart, false, '取不到时不许带柱子数据')
    }
  })

  it('真 0：单独一态，写明「一条 cite 都没有」，绝不画柱', () => {
    const chart = citeChartOf([0, 0, 0, 0, 0, 0, 0, 0], null)
    assert.equal(chart.mode, 'zero')
    assert.equal(chart.weeks, 8)
    assert.match(chart.caption, /一条 cite 都没有/)
    assert.match(chart.caption, /不画柱/)
    assert.equal('bars' in chart, false, '0 次还带柱子数据，界面就会画出满格假图')
  })

  it('有数据：原样给出周序列，周数照数组长度标注', () => {
    const chart = citeChartOf([0, 0, 0, 0, 0, 0, 1, 1], '2026-11-19T08:00:00Z')
    assert.equal(chart.mode, 'bars')
    assert.deepEqual(chart.bars, [0, 0, 0, 0, 0, 0, 1, 1])
    assert.match(chart.caption, /8 格 = 近 8 周/)
    assert.match(chart.caption, /最近 2026-11-19/, '最近一次引用只取日期部分')
    assert.equal(chart.bars.length, 8, '周数由 core 定，界面照长度标注，不许两边各写一个 8')
  })

  it('有数据但没有最近引用时间：只给区间，不编日期', () => {
    const chart = citeChartOf([1, 0, 0], null)
    assert.equal(chart.mode, 'bars')
    assert.match(chart.caption, /3 格 = 近 3 周/)
    assert.equal(chart.caption.includes('最近'), false)
  })
})
