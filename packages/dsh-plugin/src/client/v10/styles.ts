/**
 * v10 样式表 —— 落自 `design/memory-bank/tokens.css` 与锁定方向卡（暗色「真相控制台」）。
 *
 * 约定：
 *   - 全部选择器以 `.mo10` 为根，避免污染宿主；
 *   - 只引用语义 / 组件级令牌，规则里禁止裸色值（两套调色板各定义一份）；
 *   - 状态不只用颜色（徽章带文字、状态词与刻度同时出现）；
 *   - `prefers-reduced-motion` 下关闭位移与 morph，保留数值直显。
 *
 * ## 主题怎么跟随 DSH
 *
 * 宿主（`@deepseek-ai/dsh-client-ui-theme` 的 ThemePresenter）**只用一个信号**表示暗色：
 * `body` 上的 `data-ds-dark-theme` 属性；没有它就是亮色。所以这里：
 *   - `.mo10` 默认 = 亮色那套令牌；
 *   - `body[data-ds-dark-theme] .mo10` = 暗色覆盖。
 * 两套令牌**同名同序**，切换不需要任何 JS、不需要重渲染，用户改设置即时生效。
 * 早先写过一个 `.mo10[data-theme="light"]`，但**没有任何地方写这个属性**，
 * 于是界面上永远是暗色——块存在、从不触发，比没有更坏，已删。
 */

const STYLE_ID = 'dsh-memory-ops-v10-style'

export const V10_CSS = `
.mo10{
  --graphite-950:#0B0E11; --graphite-900:#0E1114; --graphite-850:#121820;
  --graphite-800:#151A20; --graphite-700:#1B222B; --graphite-600:#26303A;
  --graphite-500:#3A4652; --graphite-400:#566472; --graphite-300:#7A8794;
  --graphite-200:#9AA6B2; --graphite-100:#C7D0D9; --graphite-50:#E8ECF0;
  --teal-600:#1F8C7E; --teal-500:#2FA593; --teal-400:#35B7A6; --teal-300:#5FD0BE;
  --green-400:#45C08A; --green-300:#6FE0B0;
  --blue-400:#5B8DEF; --blue-300:#8FB4FF;
  --amber-500:#C98A22; --amber-400:#E0A53C; --amber-300:#F0C36A;
  --red-500:#C0453A; --red-400:#E2654A; --red-300:#F08A75;
  /* ── 亮色（默认）── 宿主没挂 data-ds-dark-theme 就是亮色 */
  --bg-canvas:#F4F6F8; --bg-panel:#FFFFFF; --bg-raised:#F0F3F6;
  --border-default:#DDE3E9; --border-subtle:#EAEEF2; --border-strong:#C4CDD6;
  --text-primary:#101519; --text-secondary:#48535E; --text-muted:#6B7681;
  --text-inverse:#FFFFFF;
  --interactive-primary:#1F8C7E; --interactive-hover:#166F64; --on-primary:#FFFFFF; --focus-ring:#1F8C7E;
  --tier-fact-fg:#1C7A52; --tier-fact-dot:#2E9E6B; --tier-fact-soft:rgba(46,158,107,.14);
  --tier-principle-fg:#2F5FB5; --tier-principle-dot:#4A78E0; --tier-principle-soft:rgba(74,120,224,.12);
  --tier-inference-fg:#8A5D0E; --tier-inference-dot:#C98A22; --tier-inference-soft:rgba(201,138,34,.16);
  --status-ok:#1C7A52; --status-warn:#8A5D0E; --status-danger:#B03A2E; --status-danger-strong:#93301F;
  --cost-index:#1F8C7E; --cost-resident:#2F5FB5; --cost-rules:#2E9E6B; --cost-reclaim:#A26A12;
  /* 树图热度：亮色下用浅底 + 深字（深底浅字在白底上会糊成一团） */
  --heat-1:#EDF6F4; --heat-2:#C9E4DF; --heat-3:#8FCBC0; --heat-4:#4FAE9E;
  --on-heat:#04201C; --heat-badge-bg:rgba(255,255,255,.78); --heat-badge-fg:#04201C;
  --heat-focus:inset 0 0 0 2px #04201C,inset 0 0 0 4px rgba(255,255,255,.9);
  /* 日历热力：琥珀色底，最深一档配白字 */
  --heat-day-1:rgba(201,138,34,.16); --heat-day-2:rgba(201,138,34,.34); --heat-day-3:rgba(201,138,34,.62);
  --on-heat-day:#FFFFFF;
  --scrim:rgba(15,23,32,.38);
  color-scheme:light;
  --font-sans:Inter,'Segoe UI','Microsoft YaHei',system-ui,sans-serif;
  --font-mono:'JetBrains Mono','Consolas','Microsoft YaHei',monospace;
  --fs-xs:11px; --fs-sm:12px; --fs-md:13px; --fs-body:14px; --fs-lg:16px; --fs-xl:20px; --fs-2xl:26px; --fs-3xl:32px;
  --lh-tight:1.2; --lh-normal:1.5; --lh-relaxed:1.7;
  --fw-regular:400; --fw-medium:500; --fw-semibold:600; --fw-bold:700; --fw-black:800;
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:20px; --sp-6:24px; --sp-8:32px;
  --r-xs:3px; --r-sm:6px; --r-md:8px; --r-lg:10px; --r-xl:14px; --r-pill:999px;
  --size-touch:24px; --size-control:32px; --size-row:44px; --size-topbar:54px;
  --shadow-sm:0 1px 2px rgba(15,23,32,.08); --shadow-md:0 6px 20px rgba(15,23,32,.16);
  --shadow-focus:0 0 0 2px var(--bg-canvas),0 0 0 4px var(--focus-ring);
  --motion-fast:120ms; --motion-base:200ms; --motion-slow:320ms;
  --ease:cubic-bezier(.2,.6,.2,1); --ease-emphasis:cubic-bezier(.34,1.3,.5,1);
  --badge-h:20px; --badge-pad-x:8px; --badge-r:999px;
  --btn-h:var(--size-control); --btn-pad-x:12px; --btn-r:var(--r-md);
  --ledger-bar-h:14px; --treemap-r:var(--r-sm);
  height:100%; min-height:520px; display:flex; flex-direction:column; overflow:hidden;
  background:var(--bg-canvas); color:var(--text-primary); font-family:var(--font-sans);
  font-size:var(--fs-body); line-height:var(--lh-normal); -webkit-font-smoothing:antialiased;
}
/* ── 暗色：宿主在 body 上挂 data-ds-dark-theme（与 design-platform.css 同一信号）──
   同名覆盖，缺一项就是「暗色下那块不换色」，所以两套必须一一对应。 */
body[data-ds-dark-theme] .mo10{
  color-scheme:dark;
  --bg-canvas:var(--graphite-900); --bg-panel:var(--graphite-800); --bg-raised:var(--graphite-700);
  --border-default:var(--graphite-600); --border-subtle:var(--graphite-850); --border-strong:var(--graphite-500);
  --text-primary:var(--graphite-50); --text-secondary:var(--graphite-200); --text-muted:var(--graphite-300);
  --text-inverse:var(--graphite-950);
  --interactive-primary:var(--teal-400); --interactive-hover:var(--teal-300); --on-primary:var(--graphite-950);
  --focus-ring:var(--teal-300);
  --tier-fact-fg:var(--green-300); --tier-fact-dot:var(--green-400); --tier-fact-soft:rgba(111,224,176,.15);
  --tier-principle-fg:var(--blue-300); --tier-principle-dot:var(--blue-400); --tier-principle-soft:rgba(143,180,255,.15);
  --tier-inference-fg:var(--amber-300); --tier-inference-dot:var(--amber-400); --tier-inference-soft:rgba(240,195,106,.15);
  --status-ok:var(--green-300); --status-warn:var(--amber-300); --status-danger:var(--red-300); --status-danger-strong:var(--red-400);
  --cost-index:var(--teal-500); --cost-resident:var(--blue-400); --cost-rules:var(--green-400); --cost-reclaim:var(--amber-400);
  --heat-1:#63B5A4; --heat-2:#3FA892; --heat-3:var(--teal-400); --heat-4:var(--teal-500);
  --on-heat:#FFFFFF; --heat-badge-bg:rgba(0,0,0,.28); --heat-badge-fg:#FFFFFF;
  --heat-focus:inset 0 0 0 2px #FFFFFF,inset 0 0 0 4px rgba(0,0,0,.55);
  --heat-day-1:rgba(224,165,60,.20); --heat-day-2:rgba(224,165,60,.46); --heat-day-3:rgba(201,138,34,.80);
  --on-heat-day:#1A1206;
  --shadow-sm:0 1px 2px rgba(0,0,0,.35); --shadow-md:0 6px 20px rgba(0,0,0,.45);
  --scrim:rgba(0,0,0,.5);
}
.mo10 *{box-sizing:border-box}
.mo10 button{font-family:inherit;cursor:pointer}
.mo10 :focus-visible{outline:none;box-shadow:var(--shadow-focus);border-radius:var(--r-sm)}
.mo10 .mo10-grow{flex:1}
.mo10 .mo10-muted{color:var(--text-muted)}
.mo10 .mo10-num{font-family:var(--font-mono)}

/* ── topbar ── */
.mo10-topbar{height:var(--size-topbar);flex:0 0 auto;display:flex;align-items:center;gap:var(--sp-4);
  padding:0 var(--sp-5);border-bottom:1px solid var(--border-default);background:var(--bg-panel)}
.mo10-brand{display:flex;align-items:center;gap:var(--sp-2);font-weight:var(--fw-bold);font-size:var(--fs-lg)}
.mo10-mark{width:20px;height:20px;border-radius:6px;background:var(--interactive-primary);color:var(--on-primary);display:grid;place-items:center;flex:0 0 auto;box-shadow:0 0 0 3px color-mix(in srgb, var(--interactive-primary) 18%, transparent)}
.mo10-nav{display:flex;gap:3px}
.mo10-navbtn{background:none;border:none;color:var(--text-secondary);font-size:var(--fs-md);padding:7px 13px;border-radius:var(--r-sm);font-weight:var(--fw-medium)}
.mo10-navbtn:hover{background:var(--bg-raised);color:var(--text-primary)}
.mo10-navbtn.on{background:color-mix(in srgb, var(--interactive-primary) 14%, transparent);color:var(--text-primary);font-weight:var(--fw-semibold)}
.mo10-search{display:flex;align-items:center;gap:7px;background:var(--bg-canvas);border:1px solid var(--border-default);
  border-radius:var(--r-sm);padding:7px 11px;color:var(--text-muted);font-size:var(--fs-sm);width:220px}
.mo10-search input{background:none;border:none;color:var(--text-primary);font-family:inherit;font-size:var(--fs-sm);width:100%;outline:none}
.mo10-ledgerbtn{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 11px;border-radius:var(--r-sm);
  border:1px solid var(--border-default);background:var(--bg-raised);color:var(--text-primary);font-size:var(--fs-sm)}
.mo10-ledgerbtn b{font-family:var(--font-mono);color:var(--interactive-primary)}

/* ── main ── */
.mo10-main{flex:1;min-height:0;overflow:auto;padding:var(--sp-4) var(--sp-5)}
.mo10-notice{flex:0 0 auto;display:flex;align-items:center;gap:8px;margin:0 var(--sp-5);margin-top:var(--sp-3);
  padding:8px 12px;border-radius:var(--r-md);font-size:var(--fs-sm);border:1px solid var(--border-default);background:var(--bg-raised)}
.mo10-notice[data-tone="ok"]{border-color:color-mix(in srgb, var(--status-ok) 40%, transparent)}
.mo10-notice[data-tone="err"]{border-color:var(--status-danger-strong);color:var(--status-danger)}
.mo10-notice button{margin-left:auto;background:none;border:none;color:var(--interactive-primary);font-size:var(--fs-sm);font-weight:var(--fw-semibold)}

/* ── generic ── */
.mo10-panel{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);display:flex;flex-direction:column;overflow:hidden}
.mo10-panel-h{padding:11px 14px;border-bottom:1px solid var(--border-default);font-size:var(--fs-md);font-weight:var(--fw-semibold);display:flex;align-items:center;justify-content:space-between;gap:8px;flex:0 0 auto}
.mo10-panel-h .mo10-hint{font-size:var(--fs-xs);font-weight:var(--fw-regular);color:var(--text-muted)}
.mo10-panel-b{padding:12px 14px;overflow:hidden}
.mo10-btn{border:1px solid var(--border-default);background:var(--bg-raised);color:var(--text-primary);
  border-radius:var(--r-md);padding:0 var(--sp-3);height:var(--size-control);font-size:var(--fs-sm);
  display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;
  transition:background var(--motion-fast) var(--ease),border-color var(--motion-fast) var(--ease)}
.mo10-btn:hover{background:var(--border-default)}
.mo10-btn.pri{background:var(--interactive-primary);border-color:var(--interactive-primary);color:var(--on-primary);font-weight:var(--fw-semibold)}
.mo10-btn.pri:hover{background:var(--interactive-hover);border-color:var(--interactive-hover)}
.mo10-btn.danger{color:var(--status-danger)}
.mo10-btn.sm{height:26px;padding:0 9px;font-size:var(--fs-xs)}
.mo10-btn:disabled{opacity:.5;cursor:not-allowed}
.mo10-badge{display:inline-flex;align-items:center;gap:5px;height:var(--badge-h);padding:0 var(--badge-pad-x);border-radius:var(--badge-r);font-size:var(--fs-xs);font-weight:var(--fw-semibold);white-space:nowrap}
.mo10-b-fact{background:var(--tier-fact-soft);color:var(--tier-fact-fg)}
.mo10-b-pr{background:var(--tier-principle-soft);color:var(--tier-principle-fg)}
.mo10-b-inf{background:var(--tier-inference-soft);color:var(--tier-inference-fg)}
.mo10-b-gray{background:var(--bg-raised);color:var(--text-muted)}
.mo10-b-bad{background:color-mix(in srgb, var(--status-danger-strong) 15%, transparent);color:var(--status-danger)}
.mo10-b-ok{background:color-mix(in srgb, var(--status-ok) 14%, transparent);color:var(--status-ok)}
.mo10-dot{width:8px;height:8px;border-radius:50%;flex:0 0 auto}
.mo10-chip{font-size:var(--fs-xs);padding:4px 9px;border-radius:var(--r-sm);background:var(--bg-canvas);border:1px solid var(--border-default);color:var(--text-muted)}
.mo10-chip.on{background:color-mix(in srgb, var(--interactive-primary) 14%, transparent);border-color:transparent;color:var(--text-primary);font-weight:var(--fw-semibold)}
.mo10-sec{font-size:var(--fs-xs);font-weight:var(--fw-bold);letter-spacing:.08em;text-transform:uppercase;color:var(--text-muted)}
.mo10-tinybar{height:6px;border-radius:3px;background:var(--border-default);overflow:hidden}
.mo10-tinybar i{display:block;height:100%;border-radius:3px;background:var(--interactive-primary);transition:width var(--motion-slow) var(--ease)}

/* ── today ── */
.mo10-today{display:flex;flex-direction:column;gap:12px}
.mo10-coststrip{display:flex;align-items:center;gap:22px;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px 18px;flex-wrap:wrap}
.mo10-coststrip .label{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-coststrip .big{font-size:var(--fs-2xl);font-weight:var(--fw-black);line-height:1.1;font-family:var(--font-mono)}
.mo10-coststrip .big small{font-size:var(--fs-sm);font-weight:var(--fw-semibold);color:var(--text-muted);font-family:var(--font-sans)}
.mo10-stack{display:flex;height:var(--ledger-bar-h);border-radius:5px;overflow:hidden;width:330px;background:var(--border-default)}
.mo10-stack i{height:100%;transition:width var(--motion-slow) var(--ease)}
.mo10-legend{display:flex;gap:14px;font-size:var(--fs-xs);color:var(--text-muted);margin-top:7px;flex-wrap:wrap}
.mo10-legend b{color:var(--text-primary);font-weight:var(--fw-semibold);font-family:var(--font-mono)}
.mo10-lg{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;vertical-align:middle}
.mo10-kpis{display:flex;gap:12px}
.mo10-kpi{flex:1;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px 14px;position:relative;overflow:hidden}
.mo10-kpi .label{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-kpi .val{font-size:var(--fs-xl);font-weight:var(--fw-black);margin:3px 0 2px;font-family:var(--font-mono)}
.mo10-kpi .val small{font-size:var(--fs-sm);font-weight:var(--fw-semibold);color:var(--text-muted);font-family:var(--font-sans)}
.mo10-kpi .sub{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-kpi .viz{position:absolute;right:12px;top:12px}
.mo10-main2{display:grid;grid-template-columns:1.55fr 1fr;gap:12px;min-height:0}
.mo10-rightcol{display:flex;flex-direction:column;gap:12px;min-width:0}
.mo10-act{display:flex;align-items:center;gap:12px;padding:11px 10px;border-bottom:1px solid var(--border-subtle)}
.mo10-act:last-child{border-bottom:none}
.mo10-act .txt{flex:1;min-width:0}
.mo10-act .txt .t{font-size:var(--fs-md);font-weight:var(--fw-semibold);line-height:1.35}
.mo10-act .txt .m{font-size:var(--fs-xs);color:var(--text-muted);margin-top:4px;display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.mo10-impact{font-size:var(--fs-xs);color:var(--text-muted);text-align:right;white-space:nowrap;line-height:1.4}
.mo10-impact b{color:var(--interactive-primary);font-weight:var(--fw-bold);font-family:var(--font-mono)}
.mo10-actbtns{display:flex;gap:6px;flex-wrap:wrap}
.mo10-lrow{display:flex;align-items:center;gap:9px;padding:8px 0;border-bottom:1px dashed var(--border-subtle)}
.mo10-lrow:last-child{border-bottom:none}
.mo10-lrow .nm{width:118px;font-size:var(--fs-sm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mo10-lrow .bar{flex:1}
.mo10-lrow .tk{width:52px;text-align:right;font-size:var(--fs-xs);color:var(--text-muted);font-family:var(--font-mono)}
.mo10-off{opacity:.45;text-decoration:line-through}
.mo10-health3{display:flex;gap:14px;align-items:center}
.mo10-kv{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-kv b{display:block;font-size:var(--fs-lg);color:var(--text-primary);font-weight:var(--fw-bold);font-family:var(--font-mono)}
.mo10-fn{display:flex;align-items:center;gap:8px;font-size:var(--fs-xs);margin:6px 0}
.mo10-fn .fl{width:56px;color:var(--text-muted)}
.mo10-fn .fb{height:14px;border-radius:4px}
.mo10-fn .fv{width:40px;text-align:right;font-family:var(--font-mono);font-weight:var(--fw-semibold)}
.mo10-brow{display:flex;align-items:center;gap:8px;font-size:var(--fs-xs);margin:7px 0}
.mo10-brow .bl{width:56px;color:var(--text-muted)}
.mo10-brow .bt{flex:1;height:8px;background:var(--border-default);border-radius:4px;overflow:hidden}
.mo10-brow .bt i{display:block;height:100%;border-radius:4px}
.mo10-brow .bv{width:20px;text-align:right;font-family:var(--font-mono);font-weight:var(--fw-semibold)}

/* ── board ── */
.mo10-boardwrap{display:flex;flex-direction:column;gap:14px;height:100%}
.mo10-subbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.mo10-subbar h2{font-size:var(--fs-2xl);font-weight:var(--fw-black);letter-spacing:-.01em;margin:0}
.mo10-board{display:flex;gap:11px;flex:1;min-height:0;overflow:auto}
.mo10-col{flex:1;min-width:198px;display:flex;flex-direction:column;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);overflow:hidden}
.mo10-col.drop{outline:2px dashed var(--interactive-primary);outline-offset:-4px;background:color-mix(in srgb, var(--interactive-primary) 6%, transparent)}
.mo10-col-h{padding:10px 12px;display:flex;align-items:center;gap:8px;border-bottom:2px solid var(--border-default)}
.mo10-col-h .nm{font-size:var(--fs-md);font-weight:var(--fw-bold)}
.mo10-col-h .cnt{font-size:var(--fs-xs);font-weight:var(--fw-bold);color:var(--on-primary);border-radius:20px;padding:1px 8px}
.mo10-col-h .vol{margin-left:auto;font-size:var(--fs-xs);color:var(--text-muted);font-family:var(--font-mono)}
.mo10-colbar{height:3px;opacity:.55}
.mo10-cards{flex:1;overflow:auto;padding:9px;display:flex;flex-direction:column;gap:9px}
.mo10-card{background:var(--bg-raised);border:1px solid var(--border-default);border-radius:var(--r-md);padding:10px 11px;cursor:grab}
.mo10-card:active{cursor:grabbing}
.mo10-card.dragging{opacity:.45}
.mo10-card .bt{font-size:var(--fs-sm);font-weight:var(--fw-semibold);line-height:1.4;margin-bottom:6px}
.mo10-card .bmeta{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px}
.mo10-card .brow2{display:flex;align-items:center;gap:7px;margin:6px 0;font-size:var(--fs-xs)}
.mo10-card .brow2 .blab{width:26px;color:var(--text-muted);flex:0 0 auto}
.mo10-card .brow2 .tb2bar{flex:1;height:5px;background:var(--border-default);border-radius:3px;overflow:hidden}
.mo10-card .brow2 .tb2bar i{display:block;height:100%;background:var(--interactive-primary);border-radius:3px}
.mo10-card .brow2 .bnum{font-family:var(--font-mono);color:var(--text-muted)}
.mo10-card .bacts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
.mo10-card .bacts .mo10-btn{flex:1}
.mo10-card.info{background:var(--bg-canvas);cursor:default}
.mo10-bempty{font-size:var(--fs-xs);color:var(--text-muted);padding:16px 6px;text-align:center}
.mo10-bhead{display:flex;gap:6px;align-items:flex-start}
.mo10-bhead .bt{flex:1;margin-bottom:0}
.mo10-grip{cursor:grab;color:var(--text-muted);font-size:15px;line-height:1;padding:1px 2px;touch-action:none;user-select:none}

/* ── library ── */
.mo10-lib{display:flex;flex-direction:column;gap:14px;height:100%}
.mo10-seg{display:flex;background:var(--bg-raised);border-radius:var(--r-md);padding:3px}
.mo10-seg button{background:none;border:none;color:var(--text-muted);font-size:var(--fs-sm);font-weight:var(--fw-semibold);padding:6px 14px;border-radius:6px}
.mo10-seg button.on{background:var(--bg-panel);color:var(--text-primary);box-shadow:var(--shadow-sm)}
.mo10-libbody{display:grid;grid-template-columns:210px 1fr;gap:14px;flex:1;min-height:0}
.mo10-filters{display:flex;flex-direction:column;gap:12px;overflow:auto}
.mo10-fbox{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:11px 12px}
.mo10-fbox .mo10-sec{margin-bottom:9px}
.mo10-fitem{display:flex;align-items:center;gap:8px;font-size:var(--fs-sm);padding:5px 6px;border-radius:6px;color:var(--text-primary);background:none;border:none;width:100%;text-align:left}
.mo10-fitem:hover{background:var(--bg-raised)}
.mo10-fitem.on{background:color-mix(in srgb, var(--interactive-primary) 12%, transparent)}
.mo10-fitem .fb{height:6px;border-radius:3px;background:var(--border-default);flex:1;overflow:hidden}
.mo10-fitem .fb i{display:block;height:100%;background:var(--interactive-primary)}
.mo10-fitem .fc{width:26px;text-align:right;color:var(--text-muted);font-size:var(--fs-xs);font-family:var(--font-mono)}
.mo10-contentpane,.mo10-costpane{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto}
/* 成本面/对照右栏里的卡片必须按内容撑高，不能作为 flex 子项被压扁。
   否则 .mo10-panel 被 shrink 到剩余高度，里面的逐条明细（含置顶行）
   被 .mo10-panel{overflow:hidden} 直接裁掉，滚也滚不到——截图 2026-12-03
   「最下方内容看不全」。容器已是 overflow:auto，撑高后由它滚动即可。 */
.mo10-costpane > *{flex:0 0 auto}
.mo10-listpanel{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);overflow:hidden}
.mo10-li{display:flex;align-items:center;gap:11px;padding:12px 14px;border-bottom:1px solid var(--border-subtle);cursor:pointer;background:none;border-left:none;border-right:none;border-top:none;width:100%;text-align:left;color:inherit}
.mo10-li:last-child{border-bottom:none}
.mo10-li:hover{background:var(--bg-raised)}
.mo10-li.sel{background:color-mix(in srgb, var(--interactive-primary) 12%, transparent);box-shadow:inset 2px 0 0 var(--interactive-primary)}
.mo10-li .txt{flex:1;min-width:0;display:block}
.mo10-li .t{font-size:var(--fs-md);font-weight:var(--fw-semibold)}
.mo10-li .m{font-size:var(--fs-xs);color:var(--text-muted);margin-top:3px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.mo10-li .right{display:flex;align-items:center;gap:10px;flex:0 0 auto}
.mo10-li .sz{width:64px;text-align:right}
.mo10-li .sz .tk{font-size:var(--fs-xs);color:var(--text-muted);font-family:var(--font-mono)}
.mo10-tmap{position:relative;height:240px;background:var(--bg-raised);border-radius:var(--r-sm);overflow:hidden}
.mo10-tmblock{position:absolute;border:none;border-radius:6px;padding:8px 9px;display:flex;flex-direction:column;justify-content:space-between;color:var(--on-heat);cursor:pointer;overflow:hidden;text-align:left;font-family:inherit;transition:filter var(--motion-fast)}
.mo10-tmblock:hover{filter:brightness(1.08)}
.mo10-tmblock:focus-visible{outline:none;box-shadow:var(--heat-focus)}
.mo10-tmblock .nm{font-size:var(--fs-sm);font-weight:var(--fw-bold);line-height:1.2}
.mo10-tmblock .tk{font-size:var(--fs-xs);opacity:.92;font-family:var(--font-mono)}
.mo10-tmblock .heat{position:absolute;right:7px;top:7px;font-size:9.5px;background:var(--heat-badge-bg);color:var(--heat-badge-fg);padding:1px 5px;border-radius:5px}
.mo10-legend2{display:flex;align-items:center;gap:10px;font-size:var(--fs-xs);color:var(--text-muted);margin-top:8px;flex-wrap:wrap}
.mo10-heatscale{display:flex;gap:3px}
.mo10-heatscale i{width:14px;height:8px;border-radius:2px}

/* ── detail ── */
.mo10-detail{display:flex;flex-direction:column;gap:12px;height:100%}
.mo10-crumbs{display:flex;align-items:center;gap:8px;font-size:var(--fs-sm)}
.mo10-dbody{display:grid;grid-template-columns:250px 1fr 280px;gap:12px;flex:1;min-height:0}
.mo10-dleft{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);overflow:auto}
.mo10-dcenter{display:flex;flex-direction:column;gap:12px;overflow:auto;padding-right:2px;min-width:0}
.mo10-dright{display:flex;flex-direction:column;gap:12px;overflow:auto}
.mo10-dhead .t{font-size:var(--fs-2xl);font-weight:var(--fw-black);line-height:1.25;letter-spacing:-.01em}
.mo10-dhead .meta{display:flex;gap:8px;align-items:center;margin-top:9px;flex-wrap:wrap}
.mo10-content{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:14px 16px;font-size:var(--fs-body);line-height:var(--lh-relaxed);white-space:pre-wrap;word-break:break-word}
.mo10-tw{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:13px 16px}
.mo10-tw .mo10-sec{margin-bottom:11px}
.mo10-axis{margin-bottom:12px}
.mo10-axis .lab{font-size:var(--fs-xs);color:var(--text-muted);margin-bottom:5px;display:flex;justify-content:space-between;gap:8px}
.mo10-axis .track{height:12px;border-radius:6px;background:var(--bg-raised);position:relative;overflow:hidden}
.mo10-axis .track i{position:absolute;top:0;height:100%;border-radius:6px}
.mo10-axis .track .mk{position:absolute;top:-2px;width:2px;height:16px;background:var(--text-primary)}
.mo10-evi{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:4px 16px}
.mo10-evi-h{padding:11px 0;border-bottom:1px solid var(--border-default);font-size:var(--fs-md);font-weight:var(--fw-bold);display:flex;justify-content:space-between;align-items:center;gap:8px}
.mo10-ev{display:flex;gap:11px;padding:8px 0;position:relative}
.mo10-ev .rail{width:2px;background:var(--border-default);position:absolute;left:5px;top:16px;bottom:-8px}
.mo10-ev:last-child .rail{display:none}
.mo10-ev .kd{width:12px;height:12px;border-radius:50%;border:2px solid var(--interactive-primary);background:var(--bg-panel);margin-top:2px;flex:0 0 auto;z-index:1}
.mo10-ev .bd{flex:1;min-width:0}
.mo10-ev .r1{font-size:var(--fs-sm);font-weight:var(--fw-semibold)}
.mo10-ev .r2{font-size:var(--fs-xs);color:var(--text-muted);margin-top:2px;line-height:1.5}
.mo10-actor{font-size:9.5px;padding:1px 6px;border-radius:4px;font-weight:var(--fw-bold);margin-right:6px}
.mo10-a-human{background:var(--tier-fact-soft);color:var(--tier-fact-fg)}
.mo10-a-agent{background:var(--tier-principle-soft);color:var(--tier-principle-fg)}
.mo10-a-system{background:var(--tier-inference-soft);color:var(--tier-inference-fg)}
.mo10-sbox{border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px 14px;background:var(--bg-panel)}
.mo10-sbox .label{font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-sbox .big{font-size:var(--fs-xl);font-weight:var(--fw-black);margin:3px 0;font-family:var(--font-mono)}
.mo10-sbox .big small{font-size:var(--fs-sm);color:var(--text-muted);font-family:var(--font-sans);font-weight:var(--fw-semibold)}
.mo10-chart{display:flex;align-items:flex-end;gap:5px;height:44px;margin-top:8px}
.mo10-chart i{flex:1;background:var(--interactive-primary);border-radius:2px 2px 0 0;opacity:.8}
.mo10-vis{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.mo10-vis li{font-size:var(--fs-xs);color:var(--text-muted);padding-left:12px;position:relative;line-height:1.55}
.mo10-vis li::before{content:"·";position:absolute;left:2px;color:var(--interactive-primary);font-weight:800}
.mo10-vis li.ok b{color:var(--status-ok)}
.mo10-vis li.bad{color:var(--status-danger)}
/* 文字与动作各占一行：右栏只有 360px，挤在同一行会互相压住（截图 2026-11-30） */
.mo10-vis li .txt{display:block;overflow-wrap:anywhere}
.mo10-vis li .act{display:block;margin-top:5px}
.mo10-vis li .act .mo10-chip{white-space:normal;height:auto;line-height:1.45;padding:3px 8px;text-align:left;max-width:100%}
.mo10-acts{display:flex;flex-direction:column;gap:8px;margin-top:auto}
.mo10-acts .mo10-btn{height:36px;width:100%}

/* ── rhythm ── */
.mo10-rhythm{display:grid;grid-template-columns:280px 1fr 260px;gap:12px;height:100%;min-height:0}
.mo10-calcol{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto}
.mo10-hero{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:16px}
.mo10-hero .date{font-size:var(--fs-xs);color:var(--text-muted);letter-spacing:.03em}
.mo10-hero .judge{font-size:var(--fs-xl);font-weight:var(--fw-black);line-height:1.35;margin:8px 0 14px}
.mo10-hero .judge b{color:var(--interactive-primary)}
.mo10-duo{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.mo10-calpanel{background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:14px}
.mo10-wk{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;font-size:var(--fs-xs);color:var(--text-muted);text-align:center;margin-bottom:5px}
.mo10-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.mo10-day{height:40px;border-radius:6px;display:flex;align-items:flex-start;justify-content:flex-end;padding:4px 6px;font-size:var(--fs-xs);color:var(--text-secondary);border:none;cursor:pointer;font-family:inherit;background:var(--bg-raised);transition:outline var(--motion-fast)}
.mo10-day.blank{background:transparent;cursor:default}
.mo10-day.h1{background:var(--heat-day-1);color:var(--tier-inference-fg)}
.mo10-day.h2{background:var(--heat-day-2);color:var(--on-heat-day);font-weight:700}
.mo10-day.h3{background:var(--heat-day-3);color:var(--on-heat-day);font-weight:800}
.mo10-day.sel{outline:2px solid var(--interactive-primary);outline-offset:-2px}
.mo10-three{display:flex;gap:12px}
.mo10-task{flex:1;min-width:0;background:var(--bg-panel);border:1px solid var(--border-default);border-radius:var(--r-lg);padding:12px;display:flex;flex-direction:column;gap:8px}
.mo10-task .tt{font-size:var(--fs-md);font-weight:var(--fw-bold);line-height:1.4}
.mo10-task .imp{font-size:var(--fs-xs);color:var(--text-secondary);line-height:1.6}
.mo10-task .imp b{color:var(--text-primary)}
.mo10-task .cost{font-size:var(--fs-xs);color:var(--status-danger);background:color-mix(in srgb, var(--status-danger-strong) 10%, transparent);border-radius:6px;padding:5px 8px}
.mo10-task .tag{font-size:var(--fs-xs);font-weight:var(--fw-bold);letter-spacing:.06em;color:var(--interactive-primary)}

/* ── ledger drawer ── */
/* 顶部让开宿主标题栏：Windows/macOS 的最小化/关闭按钮在右上角，浮层从 0 开始会被压住。 */
.mo10-overlay{position:fixed;inset:var(--dsh-frame-overlay-top, 0px) 0 0 0;background:var(--scrim);z-index:9000;display:flex;justify-content:flex-end}
.mo10-drawer{width:min(460px,92vw);height:100%;background:var(--bg-panel);border-left:1px solid var(--border-strong);display:flex;flex-direction:column;overflow:hidden;box-shadow:var(--shadow-md)}
.mo10-drawer-h{padding:14px 16px;border-bottom:1px solid var(--border-default);display:flex;align-items:center;justify-content:space-between;gap:10px}
.mo10-drawer-h h3{margin:0;font-size:var(--fs-lg);font-weight:var(--fw-bold)}
.mo10-drawer-b{padding:14px 16px;overflow:auto;display:flex;flex-direction:column;gap:10px}
.mo10-drow{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-bottom:1px dashed var(--border-subtle)}
.mo10-drow:last-child{border-bottom:none}
.mo10-drow .top{display:flex;align-items:center;gap:8px}
.mo10-drow .nm{flex:1;font-size:var(--fs-sm);font-weight:var(--fw-semibold)}
.mo10-drow .tk{font-family:var(--font-mono);font-size:var(--fs-xs);color:var(--text-muted)}
.mo10-drow .meta{font-size:var(--fs-xs);color:var(--text-muted);display:flex;gap:10px;flex-wrap:wrap}
.mo10-drow.big .nm{font-size:var(--fs-md)}
.mo10-drow .mo10-tinybar{height:8px}

/* ── state blocks ── */
.mo10-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:40px 20px;text-align:center;border:1px dashed var(--border-default);border-radius:var(--r-lg);background:var(--bg-panel)}
.mo10-state h3{margin:0;font-size:var(--fs-lg);font-weight:var(--fw-bold)}
.mo10-state p{margin:0;font-size:var(--fs-sm);color:var(--text-muted);max-width:560px;line-height:1.6}
.mo10-state .hint{font-family:var(--font-mono);font-size:var(--fs-xs)}
.mo10-skel{display:flex;flex-direction:column;gap:8px}
.mo10-skel i{display:block;height:44px;border-radius:var(--r-md);background:linear-gradient(90deg,var(--bg-raised),var(--border-default),var(--bg-raised));background-size:200% 100%;animation:mo10-shimmer 1.4s infinite}
@keyframes mo10-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}

/* ── responsive ── */
@media (max-width:1100px){
  .mo10-main2{grid-template-columns:1fr}
  .mo10-dbody{grid-template-columns:1fr}
  .mo10-libbody{grid-template-columns:1fr}
  .mo10-rhythm{grid-template-columns:1fr}
  .mo10-board{flex-wrap:wrap}
  .mo10-col{flex-basis:46%}
}
@media (max-width:768px){
  .mo10-search{display:none}
  .mo10-main{padding:12px}
  .mo10-kpis{flex-wrap:wrap}
  .mo10-kpi{flex-basis:45%}
  .mo10-subbar h2{font-size:var(--fs-xl)}
  .mo10-board{flex-direction:column;flex-wrap:nowrap;overflow:auto}
  .mo10-col{flex:0 0 auto;min-width:100%;max-height:none}
  .mo10-three{flex-direction:column}
  .mo10-rhythm{grid-template-columns:1fr}
}
@media (prefers-reduced-motion: reduce){
  .mo10 *{transition:none !important;animation:none !important}
}
`

/** 注入 v10 样式，返回卸载函数（固定 id，重复注入幂等）。 */
export function installV10Styles(): () => void {
  if (typeof document === 'undefined') return () => {}
  const existing = document.getElementById(STYLE_ID)
  if (existing !== null) return () => {}
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = V10_CSS
  document.head.append(style)
  return () => { style.remove() }
}