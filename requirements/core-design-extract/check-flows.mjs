// 轻量结构自检：env 无 mermaid 时的替代校验（解析级校验仍需 mmdc / mermaid.live）
// 检查项：代码块外无中文括号污染 id、引号成对、节点括号配对、subgraph/end 配对、箭头格式
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const dir = process.argv[2] ?? 'requirements/core-design-extract/flows'
let failures = 0
for (const file of readdirSync(dir).filter(name => name.endsWith('.mmd'))) {
  const full = path.join(dir, file)
  const lines = readFileSync(full, 'utf8').split(/\r?\n/)
  const problems = []
  let depth = 0
  let declared = 0
  let ended = 0
  lines.forEach((line, index) => {
    const text = line.trim()
    if (text === '' || text.startsWith('#')) return
    const at = `${file}:${index + 1}`
    const quotes = (text.match(/"/g) ?? []).length
    if (quotes % 2 !== 0) problems.push(`${at} 引号不成对：${text}`)
    if (/^subgraph\b/.test(text)) { declared += 1; depth += 1 }
    if (/^end$/.test(text)) { ended += 1; depth -= 1 }
    if (depth < 0) problems.push(`${at} 多余的 end`)
    // 节点/判断形状：标签只允许出现在双引号内
    const shape = text.match(/\[[^\]]*\]|\{[^}]*\}|\([^)]*\)/g) ?? []
    for (const piece of shape) {
      const inner = piece.slice(1, -1)
      if (inner !== '' && !inner.startsWith('"')) {
        problems.push(`${at} 标签未加引号：${piece}`)
      }
    }
    // 箭头：只允许 --> / -.-> / ==> 前面有节点
    if (/--[^->]/.test(text) && !/-->\|-?/.test(text)) {
      const bad = text.match(/(?<![-\s])--(?![->])/g)
      if (bad !== null) problems.push(`${at} 可疑连线语法（应使用 -->|文字|）：${text}`)
    }
  })
  if (depth !== 0) problems.push(`${file} subgraph 与 end 不配对（差 ${depth}）：subgraph ${declared} / end ${ended}`)
  if (!/^flowchart (TB|TD|LR)/m.test(lines.find(line => line.trim().startsWith('flowchart')) ?? '')) {
    problems.push(`${file} 首行不是 flowchart TB/TD/LR`)
  }
  if (problems.length === 0) {
    console.log(`OK   ${file}  (subgraph ${declared}, end ${ended})`)
  } else {
    failures += problems.length
    console.log(`FAIL ${file}`)
    for (const problem of problems) console.log(`     - ${problem}`)
  }
}
process.exit(failures === 0 ? 0 : 1)