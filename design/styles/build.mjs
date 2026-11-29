#!/usr/bin/env node
/**
 * 生成 6 种视觉风格的 UI 图（同一屏：今天 / 工作台）。
 * 只依赖 product-core.md 的核心理念，示例数据为占位，仅用于风格评审。
 * 输出：design/styles/01-catalog.html ... 06-nocturne.html + gallery.html + styles.md
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

const BODY = `
<div class="app">
  <header class="topbar">
    <div class="brand">
      <div class="logo">记</div>
      <div><div class="pname">记忆库</div><div class="psub">你和 AI 共用的记忆库</div></div>
    </div>
    <div class="judgment">
      <div class="t0">3</div>
      <div class="jtext"><b>件该你拍板</b><span class="jsub">今天 · 先处理最贵的那件</span></div>
    </div>
    <div class="cost">
      <div class="cost-k">每请求常驻成本</div>
      <div class="cost-v">457 <span>tokens</span></div>
      <button class="link">账本 · 其中 96 可关 ›</button>
    </div>
  </header>

  <div class="body">
    <nav class="rail">
      <button class="tab active"><span class="idx">01</span><span class="tname">今天</span><span class="cnt">3</span></button>
      <button class="tab"><span class="idx">02</span><span class="tname">待办</span><span class="cnt">7</span></button>
      <button class="tab"><span class="idx">03</span><span class="tname">库</span><span class="cnt">1284</span></button>
      <button class="tab"><span class="idx">04</span><span class="tname">节律</span><span class="cnt">3</span></button>
      <div class="rail-grow"></div>
      <button class="tab ledger-tab"><span class="idx">账</span><span class="tname">账本</span><span class="cnt">457</span></button>
    </nav>

    <main class="work">
      <div class="work-head">
        <h1>今天</h1>
        <p class="lede">先拍板这 3 件；最贵的一件能省 <b>96 tokens</b>。</p>
      </div>

      <div class="cards">
        <article class="card sel">
          <div class="card-top">
            <span class="seal attention">待拍板</span>
            <h2 class="ctitle">你似乎偏好把周报留到周五下午</h2>
            <span class="ckind">推断 · 3 个会话</span>
          </div>
          <p class="cwhy">依据：连续 3 个不同会话出现同一模式，尚无反驳。确认后才写入个人档案，算「事实」。</p>
          <div class="cfoot">
            <span class="cimpact">确认后约 18 tokens</span>
            <div class="acts"><button class="btn primary">确认</button><button class="btn">驳回</button></div>
          </div>
        </article>

        <article class="card">
          <div class="card-top">
            <span class="seal stale">待复核</span>
            <h2 class="ctitle">分支 V2.1 的构建脚本约定</h2>
            <span class="ckind">长期未引用 · 94 天</span>
          </div>
          <p class="cwhy">90 天无人引用，已标灰降权，但仍可被检索。待复核不等于错，只有你能决定退役。</p>
          <div class="cfoot">
            <span class="cimpact">归档可省 <b>42 tokens</b></span>
            <div class="acts"><button class="btn">再留 90 天</button><button class="btn primary">归档</button></div>
          </div>
        </article>

        <article class="card">
          <div class="card-top">
            <span class="seal attention">待补库</span>
            <h2 class="ctitle">怎么导出会话记忆</h2>
            <span class="ckind">未命中 · 4 个会话问过</span>
          </div>
          <p class="cwhy">4 个不同会话在问同一件事，说明这是共性缺口，而不是一次困惑。补一条解答后可被检索到。</p>
          <div class="cfoot">
            <span class="cimpact">补一条解答后进入验证期</span>
            <div class="acts"><button class="btn">忽略</button><button class="btn primary">记一条解答</button></div>
          </div>
        </article>
      </div>

      <div class="work-foot">
        <span class="receipt"><i class="rcpt-dot"></i>刚归档 1 条 · <button class="link">撤销 30s</button></span>
        <a class="whylink">看不到某条记忆？看看是分支、父子还是未归类 ›</a>
      </div>

      <div class="legend">
        <span class="lg"><i class="dot attention"></i>待拍板</span>
        <span class="lg"><i class="dot ok"></i>已确认</span>
        <span class="lg"><i class="dot stale"></i>待复核</span>
        <span class="lg"><i class="dot danger"></i>已驳回</span>
        <span class="lg-note">示例数据 · 仅用于风格评审</span>
      </div>
    </main>

    <aside class="inspector">
      <div class="insp-head">证据链 · 为什么相信它</div>
      <ol class="timeline">
        <li><time>11-02</time><b>你亲口说过</b><span>「周报尽量别拖到下周」</span></li>
        <li><time>11-05</time><b>会话 s-3 引用</b><span>命中并采纳 1 次</span></li>
        <li><time>11-09</time><b>系统升级为「观察」</b><span>跨 2 个会话重复</span></li>
        <li><time>11-14</time><b>会话 s-7 引用</b><span>命中并采纳 1 次</span></li>
        <li><time>11-18</time><b>系统升级为「强化」</b><span>跨 3 个会话，无反驳</span></li>
        <li class="now"><time>今天</time><b>等你拍板</b><span>确认后才算「事实」</span></li>
      </ol>
      <div class="insp-note">系统凭什么自己相信：跨 3 个会话被引用且无反驳。<br>人能不能用：只有你能把它变成「事实」。</div>
    </aside>
  </div>
</div>`

const BASE = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{margin:0}
body{font-family:var(--font-sans);background:var(--bg);color:var(--fg);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.app{width:1440px;height:960px;display:flex;flex-direction:column;background:var(--bg);overflow:hidden;position:relative}
.topbar{flex:0 0 96px;height:96px;display:flex;align-items:center;gap:36px;padding:0 34px;background:var(--topbar);border-bottom:1px solid var(--line);position:relative;z-index:2}
.brand{display:flex;align-items:center;gap:12px;min-width:236px}
.logo{width:40px;height:40px;display:grid;place-items:center;border:1px solid var(--line2);color:var(--fg);font-family:var(--font-serif);font-size:19px;border-radius:var(--r-sm);background:var(--logo-bg,transparent)}
.pname{font-size:16px;font-weight:600;letter-spacing:.01em}
.psub{font-size:11px;color:var(--meta);margin-top:3px}
.judgment{display:flex;align-items:center;gap:12px;flex:1}
.t0{font-family:var(--font-num);font-size:54px;line-height:.85;font-weight:600;color:var(--fg);letter-spacing:-.02em}
.jtext{display:flex;flex-direction:column;gap:4px}
.jtext b{font-size:15px;font-weight:600;color:var(--fg)}
.jsub{font-size:12px;color:var(--meta)}
.cost{display:flex;flex-direction:column;align-items:flex-end;gap:3px;min-width:190px}
.cost-k{font-size:10px;letter-spacing:.12em;color:var(--meta);text-transform:uppercase}
.cost-v{font-family:var(--font-num);font-size:23px;font-weight:600;letter-spacing:-.01em}
.cost-v span{font-size:11px;font-weight:400;color:var(--meta);letter-spacing:.04em}
.link{font:inherit;font-size:11.5px;color:var(--accent);background:none;border:none;cursor:pointer;padding:0;letter-spacing:.01em}
.body{flex:1;display:grid;grid-template-columns:198px 1fr 336px;min-height:0}
.rail{background:var(--rail);border-right:1px solid var(--line);padding:16px 0;display:flex;flex-direction:column}
.rail-grow{flex:1}
.tab{display:flex;align-items:center;gap:10px;width:100%;padding:0 18px;height:52px;background:none;border:none;border-left:3px solid transparent;color:var(--soft);font-family:var(--font-sans);font-size:14px;cursor:pointer;text-align:left;position:relative}
.tab .idx{font-family:var(--font-num);font-size:11px;color:var(--meta);width:20px;flex:0 0 20px}
.tab .tname{flex:1}
.tab .cnt{font-family:var(--font-num);font-size:11px;color:var(--meta);min-width:26px;text-align:right}
.tab.active{color:var(--fg);border-left-color:var(--accent);background:var(--tab-active)}
.tab.active .cnt{color:var(--accent)}
.tab.ledger-tab{border-top:1px solid var(--line);height:58px;color:var(--fg)}
.tab.ledger-tab .idx{font-size:10px;border:1px solid var(--line2);border-radius:2px;width:20px;height:20px;display:grid;place-items:center}
.work{padding:26px 32px 18px;display:flex;flex-direction:column;min-width:0;overflow:hidden;background:var(--work)}
.work-head{margin-bottom:18px}
.work-head h1{font-family:var(--font-serif);font-size:24px;font-weight:600;letter-spacing:.01em}
.lede{margin-top:6px;font-size:13.5px;color:var(--soft)}
.lede b{color:var(--fg);font-weight:600}
.cards{display:flex;flex-direction:column;gap:12px;flex:0 0 auto;min-height:0}
.work-foot{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:13px 0 12px;border-top:1px solid var(--line)}
.receipt{display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--meta)}
.rcpt-dot{width:6px;height:6px;border-radius:50%;background:var(--ok);display:inline-block}
.receipt .link{font-size:11.5px;color:var(--accent)}
.whylink{font-size:11.5px;color:var(--accent);cursor:pointer;text-decoration:none}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:15px 18px;display:flex;flex-direction:column;gap:9px;position:relative;box-shadow:var(--shadow)}
.card.sel{border-color:var(--card-sel-border,var(--line2))}
.card-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.seal{font-size:11px;line-height:1;padding:4px 8px;border:1px solid;border-radius:var(--r-sm);letter-spacing:.04em;white-space:nowrap;font-weight:600}
.seal.attention{color:var(--warn);border-color:var(--warn);background:var(--warn-bg,transparent)}
.seal.stale{color:var(--meta);border-color:var(--line2);background:var(--stale-bg,transparent)}
.seal.ok{color:var(--ok);border-color:var(--ok);background:var(--ok-bg,transparent)}
.seal.danger{color:var(--danger);border-color:var(--danger)}
.ctitle{font-family:var(--font-serif);font-size:16.5px;font-weight:600;flex:1;min-width:0;letter-spacing:.01em}
.ckind{font-size:11px;color:var(--meta);white-space:nowrap}
.cwhy{font-size:12.5px;line-height:1.6;color:var(--soft)}
.cfoot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:1px}
.cimpact{font-size:11.5px;color:var(--meta)}
.cimpact b{color:var(--accent);font-weight:600}
.acts{display:flex;gap:8px}
.btn{font:inherit;font-size:12px;padding:6px 14px;border-radius:var(--r-sm);border:1px solid var(--line2);background:transparent;color:var(--soft);cursor:pointer;letter-spacing:.02em}
.btn.primary{background:var(--btn-bg);color:var(--btn-fg);border-color:var(--btn-bg)}
.legend{display:flex;align-items:center;gap:16px;margin-top:10px;padding-top:2px}
.lg{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--meta)}
.dot{width:7px;height:7px;border-radius:50%;display:inline-block}
.dot.attention{background:var(--warn)}.dot.ok{background:var(--ok)}.dot.stale{background:var(--line2)}.dot.danger{background:var(--danger)}
.lg-note{margin-left:auto;font-size:10.5px;color:var(--meta);letter-spacing:.02em}
.inspector{background:var(--insp);border-left:1px solid var(--line);padding:24px 22px;display:flex;flex-direction:column;min-height:0}
.insp-head{font-size:12px;letter-spacing:.1em;color:var(--meta);text-transform:uppercase;margin-bottom:16px}
.timeline{list-style:none;position:relative;padding-left:16px;overflow:hidden}
.timeline:before{content:"";position:absolute;left:3px;top:6px;bottom:6px;width:1px;background:var(--line2)}
.timeline li{position:relative;padding:0 0 15px 6px;display:flex;flex-direction:column;gap:2px}
.timeline li:before{content:"";position:absolute;left:-16px;top:5px;width:7px;height:7px;border-radius:50%;background:var(--insp-dot,var(--line2));border:1px solid var(--insp)}
.timeline li.now:before{background:var(--accent);border-color:var(--accent)}
.timeline time{font-family:var(--font-num);font-size:10.5px;color:var(--meta);letter-spacing:.03em}
.timeline b{font-size:12.5px;color:var(--fg);font-weight:600}
.timeline span{font-size:11.5px;color:var(--soft);line-height:1.5}
.insp-note{margin-top:auto;padding-top:14px;border-top:1px solid var(--line);font-size:11.5px;line-height:1.7;color:var(--meta)}
`

const THEMES = [
  {
    key: 'catalog',
    file: '01-catalog',
    name: '编目室 · Catalog Room',
    css: `.style-catalog{--bg:#e7e7dc;--topbar:#eceae0;--rail:#e7e7dc;--insp:#f1f0e4;--work:#f5f4ea;--card:#fbfaf1;--fg:#191a12;--soft:#4a4c3e;--meta:#5e6152;--line:#c9cab6;--line2:#9a9c88;--accent:#a03a20;--warn:#a03a20;--warn-bg:#f3e0d8;--ok:#235b3c;--ok-bg:#e4ead9;--danger:#7a1f12;--stale-bg:#e6e5d5;--r-sm:0px;--r-md:0px;--shadow:none;--font-sans:-apple-system,"PingFang SC","Microsoft YaHei","Segoe UI",sans-serif;--font-serif:"Songti SC","SimSun","Noto Serif SC",Georgia,serif;--font-num:"Songti SC","SimSun",Georgia,serif;--btn-bg:#191a12;--btn-fg:#fbfaf1;--tab-active:#f5f4ea;--logo-bg:#fbfaf1}`,
  },
  {
    key: 'terminal',
    file: '02-terminal',
    name: '终端台 · Terminal Ops',
    css: `.style-terminal{--bg:#0a0f0d;--topbar:#0d1310;--rail:#0b110e;--insp:#0c1210;--work:#0a0f0d;--card:#0f1713;--fg:#dfe8e0;--soft:#9db0a3;--meta:#6f8577;--line:#1c2a23;--line2:#2b3f34;--accent:#6fd08c;--warn:#e0b45a;--warn-bg:#2a2415;--ok:#6fd08c;--ok-bg:#13251b;--danger:#e2715f;--stale-bg:#141d18;--r-sm:0;--r-md:0;--shadow:none;--font-sans:"Cascadia Mono","Consolas","SFMono-Regular",monospace;--font-serif:"Cascadia Mono","Consolas",monospace;--font-num:"Cascadia Mono","Consolas",monospace;--btn-bg:#6fd08c;--btn-fg:#06100a;--tab-active:#101a15;--logo-bg:#0f1a14}
.style-terminal .work{background-image:repeating-linear-gradient(90deg,#101713 0 1px,transparent 1px 40px)}
.style-terminal .seal{border:none;background:none;padding:0;letter-spacing:.02em}
.style-terminal .seal:before{content:"["}
.style-terminal .seal:after{content:"]"}
.style-terminal .insp-head{letter-spacing:.24em}
.style-terminal .tab.active .tname:before{content:"> ";color:var(--accent)}
.style-terminal .lede b{color:var(--accent)}
.style-terminal .card{border-color:#1a2821}`,
  },
  {
    key: 'ledger',
    file: '03-ledger',
    name: '账簿 · Ledger',
    css: `.style-ledger{--bg:#efe4cf;--topbar:#f3ead8;--rail:#f0e6d3;--insp:#f7f0e0;--work:#fbf6ea;--card:#fbf6ea;--fg:#3a2f22;--soft:#6b5b46;--meta:#8a785f;--line:#cdbb9c;--line2:#b49f7c;--accent:#a3341f;--warn:#a3341f;--warn-bg:#f0dcc9;--ok:#3f6b3a;--ok-bg:#e6e7cf;--danger:#8a2b1a;--stale-bg:#e9dfc8;--r-sm:2px;--r-md:2px;--shadow:none;--font-sans:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;--font-serif:"Songti SC","SimSun",Georgia,serif;--font-num:Georgia,"Songti SC","SimSun",serif;--btn-bg:#3a2f22;--btn-fg:#fbf6ea;--tab-active:#fbf6ea;--logo-bg:#fbf6ea;--card-sel-border:#a3341f}
.style-ledger .card{border:none;border-bottom:1px double var(--line2);border-radius:0;padding:14px 8px 14px 16px;background:transparent}
.style-ledger .cards{gap:0}
.style-ledger .card:first-child{border-top:1px double var(--line2)}
.style-ledger .work-head h1{border-bottom:2px solid var(--fg);padding-bottom:6px;display:inline-block}
.style-ledger .ctitle{letter-spacing:.02em}`,
  },
  {
    key: 'editorial',
    file: '04-editorial',
    name: '瑞士编辑 · Swiss Editorial',
    css: `.style-editorial{--bg:#ffffff;--topbar:#ffffff;--rail:#fafafa;--insp:#ffffff;--work:#ffffff;--card:#ffffff;--fg:#111111;--soft:#555555;--meta:#8a8a8a;--line:#e6e6e0;--line2:#111111;--accent:#e5372b;--warn:#e5372b;--warn-bg:transparent;--ok:#1f7a4d;--ok-bg:transparent;--danger:#b3261e;--stale-bg:transparent;--r-sm:0;--r-md:0;--shadow:none;--font-sans:"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif;--font-serif:"Helvetica Neue",Arial,"PingFang SC",sans-serif;--font-num:"Helvetica Neue",Arial,sans-serif;--btn-bg:#111;--btn-fg:#fff;--tab-active:#f2f2f2;--logo-bg:#111;--card-sel-border:#111}
.style-editorial .logo{color:#fff;border-color:#111}
.style-editorial .t0{font-size:64px;font-weight:700;color:var(--accent)}
.style-editorial .card{border:none;border-top:1px solid var(--line);border-radius:0;padding:16px 0;box-shadow:none}
.style-editorial .cards{gap:0}
.style-editorial .work{padding:30px 40px}
.style-editorial .seal{border-radius:0;text-transform:uppercase;letter-spacing:.12em}
.style-editorial .card-top{gap:16px}
.style-editorial .work-head h1{font-size:22px;letter-spacing:.08em;text-transform:uppercase}
.style-editorial .lede{font-size:14px}`,
  },
  {
    key: 'cards',
    file: '05-cards',
    name: '卡片盒 · Index Cards',
    css: `.style-cards{--bg:#eae2d3;--topbar:#f4efe4;--rail:#efe8da;--insp:#f7f2e7;--work:#efe8da;--card:#fffdf7;--fg:#2c2a24;--soft:#6a6252;--meta:#8c8270;--line:#ddcfb6;--line2:#c4b696;--accent:#c25a2a;--warn:#c25a2a;--warn-bg:#f6e3d2;--ok:#3d6b46;--ok-bg:#e4ead7;--danger:#9c3b25;--stale-bg:#ece2cf;--r-sm:4px;--r-md:6px;--shadow:0 1px 2px rgba(60,48,28,.14);--font-sans:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;--font-serif:"Songti SC","SimSun",Georgia,serif;--font-num:Georgia,"Songti SC",serif;--btn-bg:#2c2a24;--btn-fg:#fffdf7;--tab-active:#fffdf7;--logo-bg:#d8c7a8}
.style-cards .rail{padding-top:20px}
.style-cards .tab.active{border-left-color:var(--accent);box-shadow:inset 0 -2px 0 var(--accent)}
.style-cards .card:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--accent);opacity:0;border-radius:6px 0 0 6px}
.style-cards .card.sel:before{opacity:1}`,
  },
  {
    key: 'nocturne',
    file: '06-nocturne',
    name: '夜间阅览 · Nocturne',
    css: `.style-nocturne{--bg:#17140f;--topbar:#1c1813;--rail:#1a1610;--insp:#1c1813;--work:#17140f;--card:#221d16;--fg:#ece3d3;--soft:#b9ac97;--meta:#8d8069;--line:#332b21;--line2:#473b2c;--accent:#d9a35b;--warn:#d9a35b;--warn-bg:#2e2416;--ok:#8fb083;--ok-bg:#1e2a1c;--danger:#c96a4f;--stale-bg:#241f18;--r-sm:2px;--r-md:2px;--shadow:none;--font-sans:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;--font-serif:"Songti SC","SimSun",Georgia,serif;--font-num:Georgia,"Songti SC",serif;--btn-bg:#d9a35b;--btn-fg:#1a1610;--tab-active:#221d16;--logo-bg:#221d16}
.style-nocturne .card{border-color:#2c251c}
.style-nocturne .work-head h1{letter-spacing:.04em}`,
  },
]

mkdirSync(here, { recursive: true })

for (const t of THEMES) {
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>${t.name}</title>
<style>
${BASE}
${t.css}
</style>
</head>
<body class="style-${t.key}">
${BODY}
</body>
</html>`
  writeFileSync(join(here, `${t.file}.html`), html, 'utf8')
}

// 说明文件
const md = `# 记忆库 · UI 风格探索（6 种）

> 依据 \`docs/product-core.md\` 生成。六张图**同一屏、同一份示例数据**（今天 / 工作台），
> 只换视觉语言，便于横向比较。示例数据仅用于风格评审，不代表真实库。
>
> 画面统一表达：T0 判定（3 件待你拍板）· 每请求常驻成本 + 可关账本 · 四个工作面 + 账本 ·
> 三类待处置（待拍板 / 待复核 / 待补库）· 证据链（为什么相信它）· 状态章。

| # | 风格 | 隐喻 | 主色 / 字体 | 适合 | 风险 |
|---|---|---|---|---|---|
| 01 | 编目室 Catalog Room | 档案馆编目抽屉 | 骨白 · 墨 · 朱；宋体标题 + 系统黑体 | 冷静、可信、长时使用；最贴「记忆库」 | 偏传统，年轻用户可能觉得沉闷 |
| 02 | 终端台 Terminal Ops | 运维控制台 | 深墨底 · 荧光绿 / 琥珀；等宽 | 开发者、高密度数据、成本监控 | 门槛感强，对非技术用户不友好 |
| 03 | 账簿 Ledger | 手工账本 / 批注 | 暖米纸 · 赭墨 · 印章红；衬线 | 强调「成本 / 到期 / 记账」的账房感 | 装饰性纸感偏重，规模化后易显旧 |
| 04 | 瑞士编辑 Swiss Editorial | 版面编辑 / 网格 | 白底 · 近黑 · 单点红；无衬线大字 | 干净、现代、易读；适合对外演示 | 个性偏弱，功能密度感低 |
| 05 | 卡片盒 Index Cards | 索引卡片柜 | 暖白 · 牛皮纸 · 墨绿 / 橙；衬线标题 | 亲和、有实体感，「一条一张卡」 | 易被误读为笔记卡片（需靠信息结构纠偏） |
| 06 | 夜间阅览 Nocturne | 夜间阅览室 | 暖黑 · 纸色字 · 琥珀；衬线 | 夜间 / 长时间浏览、低眩光 | 深色对小字号对比与打印不友好 |

## 推荐

- **首选 01 编目室**：最贴合「档案 / 记忆库 / 可信度」的语义，克制且不易过时，与现有方向 E 一脉相承。
- **次选 04 瑞士编辑**：若目标是更现代、更轻的对外形象，它的可读性与留白最好。
- **补充 02 终端台**：若核心用户是开发者、且要突出「每请求成本」的监控感。
- 其余三种作为备选方向保留。

## 复现

\`\`\`bash
node design/styles/build.mjs
\`\`\`

然后用无头 Chrome 把每个 \`*.html\` 渲染为 1440×960 PNG。
`
writeFileSync(join(here, 'styles.md'), md, 'utf8')

console.log('generated', THEMES.length, 'style html files at', here)
