// 规则可追溯自检：R1..R28 在 PRD（规则表 / 验收）、流程图、确认单中的落点
// 用法：node trace-rules.mjs
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const root = 'requirements/core-design-extract'
const prd = readFileSync(path.join(root, 'prd.md'), 'utf8')
const conf = readFileSync(path.join(root, 'confirmation.md'), 'utf8')
const flowFiles = readdirSync(path.join(root, 'flows')).filter(f => f.endsWith('.mmd'))
const flows = Object.fromEntries(flowFiles.map(f => [f, readFileSync(path.join(root, 'flows', f), 'utf8')]))

/** 以 R 编号为边界匹配，避免 R2 命中 R20。 */
function hits(text, id) {
  const re = new RegExp(`${id}(?![0-9])`, 'g')
  return (text.match(re) ?? []).length
}

const rows = []
for (let n = 1; n <= 28; n += 1) {
  const id = `R${n}`
  const defined = new RegExp(`\\|\\s*\\*\\*${id}\\*\\*\\s*\\|`).test(prd)
  const accepted = hits(prd.split('## 四、验收要点')[1] ?? '', id) > 0
  const inFlows = flowFiles.filter(f => hits(flows[f], id) > 0)
  const inConf = hits(conf, id) > 0
  rows.push({ id, defined, accepted, flows: inFlows.join(',') || '—', conf: inConf })
}

/**
 * 非流程节点类规则：它们是「实现约束」而不是「某个角色会走的步骤」，
 * 因此没有流程图落点，属可解释豁免（理由写在 review.md §2）。
 */
const EXEMPT = {
  R19: '项目解析顺序是读取前的纯函数判定，不是可点击的流程分支',
  R25: '单一实现与三率口径是架构约束，落在模块边界而非流程节点',
}

const missingDefine = rows.filter(r => !r.defined).map(r => r.id)
const missingAccept = rows.filter(r => !r.accepted).map(r => r.id)
const missingFlow = rows.filter(r => r.flows === '—' && EXEMPT[r.id] === undefined).map(r => r.id)

console.log('R 编号 | 规则表定义 | 验收回指 | 流程图落点 | 确认单提及')
for (const r of rows) {
  const flag = !r.defined || !r.accepted ? '  <== 缺' : ''
  console.log(`${r.id.padEnd(4)} | ${String(r.defined).padEnd(9)} | ${String(r.accepted).padEnd(7)} | ${r.flows.padEnd(40)} | ${r.conf}${flag}`)
}
console.log('')
console.log('规则表缺定义：', missingDefine.join(', ') || '无')
console.log('验收缺回指：', missingAccept.join(', ') || '无')
console.log('流程图无落点（含豁免）：', rows.filter(r => r.flows === '—').map(r => r.id).join(', ') || '无')
console.log('其中未豁免（不合格）：', missingFlow.join(', ') || '无')
process.exit(missingDefine.length + missingAccept.length === 0 ? 0 : 1)