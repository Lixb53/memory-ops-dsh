// docs 一致性校验：链接目标 / 锚点 slug / mermaid 与图源一致 / 流程图无孤儿 /
// R 编号覆盖 / 根 README 引用的章节号存在。
// 用法：node docs/check-docs.mjs        （只读，不改文件）
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve('docs')
const repo = process.cwd()
const mds = readdirSync(root).filter(name => name.endsWith('.md'))
const flows = readdirSync(path.join(root, 'flows')).filter(name => name.endsWith('.mmd'))

let failures = 0
const fail = (label, detail) => {
  failures += 1
  console.log(`FAIL  ${label}\n      ${detail}`)
}
const pass = (label, detail = '') => console.log(`OK    ${label}${detail ? '  ' + detail : ''}`)

/** GitHub 风格 slug：小写，去标点，空格→连字符，保留中文/字母/数字/-/_ */
function slugOf(title) {
  return title
    .replace(/`/g, '')
    .toLowerCase()
    .split('')
    .filter(ch => /[a-z0-9\u4e00-\u9fff\s\-_]/.test(ch))
    .join('')
    .trim()
    .replace(/\s+/g, '-')
}

const headings = new Map() // file -> Set(slug)
for (const file of mds) {
  const text = readFileSync(path.join(root, file), 'utf8')
  const set = new Set()
  for (const line of text.split(/\r?\n/)) {
    const matched = /^(#{1,6})\s+(.+)$/.exec(line.trim())
    if (matched) set.add(slugOf(matched[2].trim()))
  }
  headings.set(file, set)
}

// 1 · 相对链接：文件存在
const linkRe = /\[([^\]]*)\]\(([^)\s]+)\)/g
let linkCount = 0
for (const file of mds) {
  const text = readFileSync(path.join(root, file), 'utf8')
  for (const matched of text.matchAll(linkRe)) {
    const target = matched[2]
    if (/^(https?:|mailto:)/.test(target)) continue
    linkCount += 1
    const [relPath, anchor] = target.split('#')
    const resolved = relPath === '' ? file : path.relative(root, path.resolve(root, path.dirname(file), relPath)).replace(/\\/g, '/')
    if (relPath !== '' && !existsSync(path.join(root, resolved))) {
      fail(`链接目标不存在：${file} → ${target}`, `解析为 ${resolved}`)
      continue
    }
    if (anchor !== undefined && anchor !== '') {
      const set = headings.get(resolved)
      if (set === undefined) {
        fail(`锚点无法校验（目标是图或非 md）：${file} → ${target}`, '该目标不是本目录的 md 文件')
      } else if (!set.has(anchor)) {
        fail(`锚点不存在：${file} → ${target}`, `可用的相邻锚点：${[...set].filter(s => s.includes(anchor.slice(0, 4))).slice(0, 3).join(' | ') || '无'}`)
      }
    }
  }
}
if (linkCount > 0) pass(`相对链接 ${linkCount} 条全部可解析（文件 + 锚点）`)

// 2 · mermaid 块与图源一一对应
const MAP = {
  'product.md': ['info-architecture', 'confidence-states', 'temporal-visibility', 'cost-layers'],
  'architecture.md': ['system-map'],
  'ui.md': ['bill-breakdown', 'evidence-trail', 'why-not-visible', 'rhythm-plan', 'recall-audit'],
}
const flowText = new Map(flows.map(name => [name.replace(/\.mmd$/, ''), readFileSync(path.join(root, 'flows', name), 'utf8').trim().replace(/\r\n/g, '\n')]))
let blockCount = 0
for (const [file, expected] of Object.entries(MAP)) {
  const text = readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n')
  const blocks = [...text.matchAll(/```mermaid\n([\s\S]*?)```/g)].map(m => m[1].trim())
  blockCount += blocks.length
  if (blocks.length !== expected.length) {
    fail(`${file} mermaid 块数量不符`, `期望 ${expected.length}，实际 ${blocks.length}`)
    continue
  }
  blocks.forEach((body, index) => {
    const name = expected[index]
    const source = flowText.get(name)
    if (source === undefined) {
      fail(`${file} 第 ${index + 1} 块：图源缺失`, `docs/flows/${name}.mmd 不存在`)
    } else if (source !== body) {
      fail(`${file} 第 ${index + 1} 块与图源不一致`, `docs/flows/${name}.mmd 与文档内嵌不同（改图要两边一起改）`)
    }
  })
}
if (blockCount > 0) pass(`mermaid 内嵌 ${blockCount} 块与 flows/ 图源一致`)

// 3 · 流程图无孤儿（引用来源：docs/*.md + docs/flows/README.md）
const allMd = [...mds, 'flows/README.md'].map(file => readFileSync(path.join(root, file), 'utf8')).join('\n')
for (const name of flows) {
  if (name === 'README.md') continue
  const stem = name.replace(/\.mmd$/, '')
  if (!allMd.includes(`flows/${name}`) && !allMd.includes(`flows/${stem}`) && !allMd.includes(`${stem}.mmd`)) {
    fail(`孤儿流程图：docs/flows/${name}`, '没有任何 md 引用它')
  }
}
pass(`流程图 ${flows.filter(n => n.endsWith('.mmd')).length} 张，均被文档引用`)

// 4 · R 编号：规则表定义 39 条、验收回指 R1–R39
const product = readFileSync(path.join(root, 'product.md'), 'utf8')
const ruleSection = product.split('## 九、规则矩阵')[1]?.split('## 十、')[0] ?? ''
const acceptSection = product.split('## 十九、验收要点')[1]?.split('## 二十、')[0] ?? ''
const ids = Array.from({ length: 39 }, (_, i) => `R${i + 1}`)
const defined = ids.filter(id => new RegExp(`\\|\\s*\\*\\*${id}\\*\\*\\s*\\|`).test(ruleSection))
const accepted = ids.filter(id => new RegExp(`${id}(?![0-9])`).test(acceptSection))
if (defined.length !== ids.length) fail('规则矩阵缺定义', `缺：${ids.filter(id => !defined.includes(id)).join(', ')}`)
else pass(`规则矩阵 R1–R${ids.length} 全部定义`)
if (accepted.length !== ids.length) fail('验收表缺回指', `缺：${ids.filter(id => !accepted.includes(id)).join(', ')}`)
else pass(`验收要点 R1–R${ids.length} 全部回指`)

// 4b · 新增 11 条必须在验收表出现（A26–A37 对应 R29–R39）
for (const id of ['R29', 'R30', 'R31', 'R32', 'R33', 'R34', 'R35', 'R36', 'R37', 'R38', 'R39']) {
  if (!new RegExp(`${id}(?![0-9])`).test(acceptSection)) fail(`R${id} 无验收回指`, 'v10 新增规则必须有验收项')
}
pass('v10 新增 R29–R39 均有验收项')

// 4f · 待确认项不得残留（QT 已全部按推荐落定，R34/R35 已批准）
for (const file of mds) {
  const text = readFileSync(path.join(root, file), 'utf8')
  if (/待确认（SR/.test(text)) fail(`残留待确认标记：${file}`, 'QT 已全部落定，规则不得再挂「待确认（SR…）」')
}
pass('无残留「待确认（SR…）」标记')

// 4g · open-questions 必须是已决 + 待办形态，不能再叫「未确认与被假设」
const oq = readFileSync(path.join(root, 'open-questions.md'), 'utf8')
if (oq.includes('未确认与被假设的问题')) fail('open-questions 仍为待确认形态', 'QT 已落定，标题应改为「已按推荐落定」')
else pass('open-questions 已转为「已决 + 待办」形态')
// 4e · 视觉细节不得出现在产品设计文档（用户要求：视觉归 UI 设计）
const visualPatterns = [
  /\b\d+px\b/, /1fr/, /\d+\.\d+:1/, /行高/, /#[0-9a-f]{6}\b/i, /色值/,
]
for (const file of mds) {
  const text = readFileSync(path.join(root, file), 'utf8')
  for (const pattern of visualPatterns) {
    const hit = pattern.exec(text)
    if (hit) fail(`出现视觉细节：${file}`, `「${hit[0]}」——视觉规格归 UI 设计，产品文档不写像素/行高/对比度/色值`)
  }
}
pass('docs 中无视觉细节（像素 / 行高 / 对比度 / 色值）')

// 4c · 产品设计边界：不得在 docs 下交付 UI 实现（用户要求 UI 由 UI 设计负责）
const uiImpl = ['prototype', 'index.html', '.css']
for (const file of [...mds.map(f => path.join(root, f)), ...readdirSync(root).filter(n => !n.endsWith('.md') && !n.endsWith('.mjs') && n !== 'flows').map(n => path.join(root, n))]) {
  if (uiImpl.some(ext => file.endsWith(ext))) fail('docs 下出现 UI 实现物', `${path.basename(file)}（产品设计阶段不交付 UI 实现）`)
}
if (readdirSync(root).includes('prototype')) fail('存在 prototype/ 目录', 'UI 实现应交给 UI 设计，不在 docs 交付')
else pass('docs 下无 UI 实现物（原型/组件/样式），符合「产品设计不实现 UI」')

// 4d · ui.md 必须声明与 UI 设计的分工
const uiText = readFileSync(path.join(root, 'ui.md'), 'utf8')
for (const needle of ['与 UI 设计的分工', 'UI 设计负责']) {
  if (!uiText.includes(needle)) fail('ui.md 未声明与 UI 设计的分工', `缺「${needle}」`)
}
pass('ui.md 声明了与 UI 设计的分工（产品侧只给骨架与规则）')

// 5 · 根 README 引用的章节号必须在 product.md / manual.md 存在
const rootReadme = readFileSync(path.join(repo, 'README.md'), 'utf8')
const sections = ['11.2', '11.3', '11.4', '11.6', '11.7', '8.1', '17.8', '17.10']
const missingSections = sections.filter(no => !product.includes(no))
if (missingSections.length > 0) fail('根 README 引用的 product.md 小节缺失', missingSections.join(', '))
else pass('根 README 引用的 product.md 小节（8.1 / 11.x / 17.x）全部存在')

for (const docPath of ['docs/README.md', 'docs/product.md', 'docs/manual.md']) {
  if (!existsSync(path.join(repo, docPath))) fail('根 README 指向的文档不存在', docPath)
}
if (rootReadme.includes('§负二')) {
  const manual = readFileSync(path.join(root, 'manual.md'), 'utf8')
  if (!manual.includes('§负二')) fail('manual.md 缺 §负二', '根 README 引用 docs/manual.md §负二')
  else pass('manual.md §负二 存在')
}

// 6 · ui.md 承接 design/brief.md 的关系必须写清
const ui = readFileSync(path.join(root, 'ui.md'), 'utf8')
if (!ui.includes('替代') || !ui.includes('design/brief.md')) {
  fail('ui.md 未声明替代关系', '必须说明它替代原 design/brief.md')
} else pass('ui.md 声明了替代 design/brief.md')

console.log('')
console.log(failures === 0 ? '全部通过（0 failure）' : `失败 ${failures} 项`)
process.exit(failures === 0 ? 0 : 1)