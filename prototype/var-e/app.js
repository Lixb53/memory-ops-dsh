/* app.js — 方向 E · 编目室（Catalog Room）· 引擎
 *
 * 结构差异（与 A/B/C/D 无关，见 design/brief-e.md §2）：
 *   没有右检视栏：证据在卡背面，同一张卡翻过来。
 *   导航是抽屉标签：标签上直接写「这一层有几件等你」。
 *   列表行是卡边（ruled slip），不是卡片容器；不画框、不投影。
 *
 * 数据口径沿用产品示例库：常驻 457 = 框架 171 + skill 190 + 置顶 96；索引 286；全库 4812。
 * 四态：?phase=ok|loading|error|empty。
 */
(function () {
  var MO = (window.MO = window.MO || {});
  var q = new URLSearchParams(location.search);

  var S = (MO.state = {
    lens: q.get('lens') || 'today',
    phase: q.get('phase') || 'ok',
    open: q.get('open') || '',
    faceMap: {},
    memFace: 'content',
    kind: '想法',
    query: '',
    draft: '',
    composing: false,
    pending: 0,
    receipt: null,
    timer: 0,
    armed: ''
  });

  MO.UNDO_MS = 30000;
  MO.COST = { frame: 171, skills: 190, resident: 457, index: 286, total: 4812 };

  /* ---------------- 示例库 ---------------- */

  S.pins = [
    { id: 'B-0021', tokens: 41, cites: 12, title: '思考与回答一律使用中文' },
    { id: 'B-0031', tokens: 55, cites: 0, title: '发版前先跑一次 clean 构建' }
  ];

  S.entries = [
    {
      id: 'B-0114', title: '周五前发版，先砍报表',
      scope: 'work/sidecar', origin: 'G2 推断', layer: 'L2 详情',
      tokens: 26, cites: 2, state: 'hypothesis', last: '11-19 盖章',
      stamps: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      why: '跨 2 个会话被引用，尚无反驳；你还没确认过',
      whyNot: '落在 L2 详情层，只有命中「发版」才加载；不占每请求前缀。',
      events: [
        ['2026-11-16 14:20', 'agent', 'G2 写入草稿（2 条 evidence）'],
        ['2026-11-18 09:03', '系统', 'cite ×1 · 会话 s-7'],
        ['2026-11-19 17:31', '系统', 'cite ×2 · 会话 s-9 · 尚无反驳']
      ]
    },
    {
      id: 'B-0109', title: '口径只在 core 实现一次',
      scope: 'work/sidecar', origin: 'G2 推断', layer: 'L1 索引',
      tokens: 52, cites: 9, state: 'reinforced', last: '11-17 盖章',
      stamps: [0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0],
      why: '跨 3 个会话引用、无反驳（R10）；仍缺你一句确认',
      whyNot: '在 L1 索引层，索引被加载时可见；详情要命中才读。',
      events: [
        ['2026-11-10 10:12', '你', 'G1 录入「口径只写一次」'],
        ['2026-11-13 15:40', '系统', 'cite ×3 · 会话 s-2 / s-5'],
        ['2026-11-17 09:20', '系统', 'reinforced · 跨 3 会话（R10）']
      ]
    },
    {
      id: 'B-0103', title: 'INBOX 五列顺序不可改',
      scope: '未归类', origin: 'G1 你说过', layer: 'L2 详情',
      tokens: 22, cites: 3, state: 'hypothesis', last: '11-16 盖章',
      stamps: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0],
      why: '没落分支，agent 看不看得见靠运气（R31）',
      whyNot: '未归类 → 不计入任何索引；只有全文检索偶发命中。',
      events: [
        ['2026-11-14 20:05', '你', 'G1 录入，未指定分支'],
        ['2026-11-15 09:10', '系统', 'cite ×2 · 会话 s-4'],
        ['2026-11-16 10:02', '系统', '未归类 · 计入节律']
      ]
    },
    {
      id: 'B-0021', title: '思考与回答一律使用中文',
      scope: 'personal/principles', origin: 'G1 你说过', layer: 'L0 常驻',
      tokens: 41, cites: 12, state: 'confirmed', last: '11-20 盖章',
      stamps: [0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1],
      why: '你说过，跨 6 个会话引用，无反驳',
      whyNot: '在 L0 常驻：每请求都在，除非预算超了被跳过。',
      events: [
        ['2026-11-02 09:14', '你', 'G1 录入'],
        ['2026-11-09 16:40', '系统', 'observed · 跨 2 会话（R8）'],
        ['2026-11-20 10:05', '你', '确认（R9）']
      ]
    },
    {
      id: 'B-0018', title: 'stale 只降权 0.4，不排除',
      scope: 'personal/principles', origin: 'G1 你说过', layer: 'L1 索引',
      tokens: 38, cites: 5, state: 'confirmed', last: '10-11 盖章',
      stamps: [0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0],
      why: '你确认过：排除会让自己搜不到',
      whyNot: '在 L1 索引层；降权后仍可检索，只是排序靠后。',
      events: [
        ['2026-09-20 08:40', '你', 'G1 录入原则'],
        ['2026-10-11 10:00', '你', '确认（R9）']
      ]
    },
    {
      id: 'B-0007', title: '锚点只回答「文件变过没有」',
      scope: 'work/sidecar', origin: 'G3 agent 总结', layer: 'L2 详情',
      tokens: 44, cites: 1, state: 'stale', last: '08-01 盖章（91 天前）',
      stamps: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      why: '91 天未引用，降权 0.4 仍可检索（R13/R14）',
      whyNot: '降权后排序靠后；不改锚点就一直看着过期文件。',
      events: [
        ['2026-08-01 11:00', 'agent', 'G3 写入（带 anchor）'],
        ['2026-11-01 00:00', '系统', 'stale · 90 天未引用（R13）']
      ]
    },
    {
      id: 'B-0031', title: '发版前先跑一次 clean 构建',
      scope: 'personal/principles', origin: 'G1 你说过', layer: 'L0 常驻',
      tokens: 55, cites: 0, state: 'confirmed', last: '无（30 天 0 次）',
      stamps: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
      why: '30 天 0 引用：可能不该占置顶预算（R29）',
      whyNot: '在 L0 常驻且被置顶：每请求都付 55 tokens，却没人读。',
      events: [
        ['2026-10-30 19:20', '你', 'G1 录入并置顶'],
        ['2026-11-27 00:00', '系统', '30 天 0 引用 · 提议移出置顶']
      ]
    }
  ];

  S.decide = ['B-0114', 'B-0109'];

  S.flow = [
    { id: 'f1', text: '把检索口径写进 index.md', kind: '待办', state: 'open → todo', at: '今天 08:20' }
  ];

  S.misses = [
    { id: 'x1', query: '为什么不能多存一点', count: 4, sessions: 3, days: 9, state: 'should-fill' },
    { id: 'x2', query: '记忆库怎么回滚版本', count: 2, sessions: 2, days: 3, state: 'verifying' }
  ];

  S.recalls = [
    { t: '09:41', query: '中文 回复', hits: 2, injected: 79, cited: 2, unobserved: 0, filtered: 0 },
    { t: '08:57', query: '发版 构建', hits: 1, injected: 55, cited: 0, unobserved: 1, filtered: 0 },
    { t: '昨天 18:20', query: '回滚 版本', hits: 0, injected: 0, cited: 0, unobserved: 0, filtered: 2 }
  ];

  S.rhythm = [
    { id: 'r1', src: '置顶零引用', title: '「发版前先跑一次 clean 构建」',
      impact: '省 55 tokens / 请求 · 每千次约 5.5 万', cost: '不做：每请求继续付 55', act: '移出置顶', done: false },
    { id: 'r2', src: '锚点失效', title: '2 条引用的符号已改名',
      impact: '影响 2 条 · 迁待复核，不省 token', cost: '不做：模型可能照旧符号做事', act: '迁移到待复核', done: false },
    { id: 'r3', src: '未命中超期', title: '1 条未命中超 7 天未达 3 次',
      impact: '保留计数 · 退回待补库', cost: '不做：补库清单一直压着', act: '退回待补库', done: false }
  ];

  /* ---------------- 小工具 ---------------- */

  MO.esc = function (v) {
    return String(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  MO.pad = function (n) { return (n < 10 ? '0' : '') + n; };

  MO.find = function (id) {
    var hit = null;
    S.entries.forEach(function (e) { if (e.id === id) { hit = e; } });
    return hit;
  };

  MO.pinnedTokens = function () {
    var sum = 0;
    S.pins.forEach(function (p) { sum += p.tokens; });
    return sum;
  };

  MO.resident = function () { return MO.COST.frame + MO.COST.skills + MO.pinnedTokens(); };

  var SEAL = {
    hypothesis: ['待拍板', 'warn'],
    observed: ['待拍板', 'warn'],
    reinforced: ['已强化', 'ok'],
    confirmed: ['已确认', 'ok'],
    rejected: ['已驳回', 'danger'],
    stale: ['待复核', 'mute'],
    archived: ['已撤架', 'mute']
  };

  MO.seal = function (st) {
    var m = SEAL[st] || SEAL.hypothesis;
    return '<span class="seal seal--' + m[1] + '">' + m[0] + '</span>';
  };

  /* T0：唯一最大字号，只放件数（lint 对字面量做机检） */
  MO.figure = function (n) {
    var unknown = (n === null || n === undefined);
    return '<span class="t0 num' + (unknown ? ' t0--null' : '') + '">' +
      (unknown ? '—' : n) + '</span>';
  };

  MO.lede = function (t) {
    var state = MO.state;
    var unit = state.phase === 'error' ? '读不到 · ' : '件 · ';
    return '<h1 class="verdict">' + MO.figure(state.pending) +
      '<span class="vnote">' + unit + MO.esc(t) + '</span></h1>';
  };

  MO.facts = function (list) {
    return '<dl class="facts">' + list.map(function (f) {
      return '<div class="fact"><dt class="factk">' + MO.esc(f[0]) + '</dt>' +
        '<dd class="factv">' + MO.esc(f[1]) + '</dd></div>';
    }).join('') + '</dl>';
  };

  MO.stampRow = function (e) {
    var cells = e.stamps.map(function (v) {
      return '<span class="stampcell" data-on="' + (v ? '1' : '0') + '"></span>';
    }).join('');
    return '<span class="stampgrid" aria-hidden="true">' + cells + '</span>' +
      '<span class="stampnote"><span class="num">' + e.cites + '</span> 次 / 30 天</span>';
  };

  MO.actionsFor = function (e) {
    var pinned = false;
    S.pins.forEach(function (p) { if (p.id === e.id) { pinned = true; } });
    var acts = [];
    if (e.state === 'rejected') {
      acts.push('<button class="btn-ink" data-act="restore" data-id="' + e.id + '">撤销驳回</button>');
      return acts.join('');
    }
    if (e.state === 'archived') {
      acts.push('<button class="btn" data-act="restore" data-id="' + e.id + '">重新上架</button>');
      return acts.join('');
    }
    if (e.state === 'stale') {
      acts.push('<button class="btn-ink" data-act="confirm" data-id="' + e.id + '">复核通过</button>');
      acts.push('<button class="btn" data-act="keep" data-id="' + e.id + '">再留 90 天</button>');
      acts.push('<button class="btn-danger" data-act="archive" data-id="' + e.id + '">撤架归档</button>');
    } else if (e.state === 'confirmed') {
      acts.push('<button class="btn" data-act="archive" data-id="' + e.id + '">撤架归档</button>');
      if (pinned) {
        acts.push('<button class="btn-ghost" data-act="pin-off" data-id="' + e.id + '">关闭置顶</button>');
      }
    } else {
      acts.push('<button class="btn-ink" data-act="confirm" data-id="' + e.id + '">确认入库</button>');
      acts.push('<button class="btn" data-act="keep" data-id="' + e.id + '">再观察 90 天</button>');
      acts.push('<button class="btn-danger" data-act="reject" data-id="' + e.id + '">驳回</button>');
    }
    acts.push('<button class="textlink" data-act="flip" data-id="' + e.id + '">翻到背面 · 证据 ' +
      e.events.length + ' 条</button>');
    return acts.join('');
  };

  MO.frontFace = function (e) {
    var list = [
      ['来源', e.origin],
      ['域', e.scope],
      ['层', e.layer],
      ['体积', e.tokens + ' tokens'],
      ['引用', e.cites + ' 次 / 30 天'],
      ['最后盖章', e.last]
    ];
    return '<div class="face">' + MO.facts(list) +
      '<p class="why">凭什么：' + MO.esc(e.why) + '</p>' +
      '<div class="acts">' + MO.actionsFor(e) + '</div></div>';
  };

  MO.backFace = function (e) {
    var events = e.events.map(function (ev) {
      return '<li class="event"><span class="eventat num">' + MO.esc(ev[0]) + '</span>' +
        '<span class="eventwho">' + MO.esc(ev[1]) + '</span>' +
        '<span class="eventwhat">' + MO.esc(ev[2]) + '</span></li>';
    }).join('');
    return '<div class="face face-back" id="back-' + e.id + '" tabindex="-1">' +
      '<p class="facesub">背面 · 证据链（只追加，不可编辑）</p>' +
      '<ol class="timeline">' + events + '</ol>' +
      '<p class="why">为什么 agent 看不到：' + MO.esc(e.whyNot) + '</p>' +
      '<div class="acts"><button class="btn" data-act="flip" data-id="' + e.id + '">翻回正面</button></div>' +
      '</div>';
  };

  MO.slipBody = function (e) {
    var face = S.faceMap[e.id] || 'front';
    var inner = face === 'back' ? MO.backFace(e) : MO.frontFace(e);
    return '<div class="slip-body" id="body-' + e.id + '">' + inner + '</div>';
  };

  MO.metaFor = function (e) {
    if (S.lens === 'memory' && S.memFace === 'cost') {
      return '<span class="num">' + e.tokens + '</span> tok · ' + MO.esc(e.layer);
    }
    if (S.lens === 'memory' && S.memFace === 'recall') {
      return '<span class="num">' + e.cites + '</span> 次 · ' + MO.esc(e.last);
    }
    return MO.esc(e.layer) + ' · <span class="num">' + e.tokens + '</span> tok';
  };

  MO.slip = function (e) {
    var open = S.open === e.id;
    var button = '<button class="row-button" data-act="open" data-id="' + e.id + '" aria-expanded="' +
      (open ? 'true' : 'false') + '" aria-controls="body-' + e.id + '">' +
      '<span class="slipno num">' + MO.esc(e.id) + '</span>' +
      '<span class="sliptitle">' + MO.esc(e.title) + '</span>' +
      '<span class="stamp">' + MO.stampRow(e) + '</span>' +
      '<span class="slipmeta">' + MO.metaFor(e) + '</span>' +
      '<span class="slipstate">' + MO.seal(e.state) + '</span>' +
      '</button>';
    return '<article class="slip" role="listitem" data-state="' + e.state + '">' +
      button + (open ? MO.slipBody(e) : '') + '</article>';
  };

  MO.flowRow = function (f) {
    return '<div class="flatrow" role="listitem"><span class="flatno">' + MO.esc(f.kind) + '</span>' +
      '<span class="flatbody"><span class="flattitle">' + MO.esc(f.text) + '</span>' +
      '<span class="flatnote">' + MO.esc(f.state) + ' · ' + MO.esc(f.at) + '</span></span>' +
      '<span class="flatacts"><button class="btn-ghost" data-act="flow-done" data-id="' + f.id + '">标记完成</button></span>' +
      '</div>';
  };

  MO.missRow = function (m) {
    var label = m.state === 'verifying' ? '核实中' : '该补一条';
    var acts = m.state === 'verifying'
      ? '<button class="btn" data-act="fill" data-id="' + m.id + '">补一条</button>'
      : '<button class="btn-ink" data-act="fill" data-id="' + m.id + '">补一条</button>' +
        '<button class="btn-ghost" data-act="dismiss" data-id="' + m.id + '">不需要</button>';
    return '<div class="flatrow" role="listitem"><span class="flatno">' + MO.esc(label) + '</span>' +
      '<span class="flatbody"><span class="flattitle">' + MO.esc(m.query) + '</span>' +
      '<span class="flatnote"><span class="num">' + m.count + '</span> 次 · ' +
      '<span class="num">' + m.sessions + '</span> 个会话 · ' +
      '<span class="num">' + m.days + '</span> 天前</span></span>' +
      '<span class="flatacts">' + acts + '</span></div>';
  };

  /* 空 / 载 / 错 三块 */
  MO.blockLoad = function (note) {
    return '<div class="loadline"><span class="spin">刷新中</span>' +
      '<p class="loadnote">' + MO.esc(note) + '</p></div>';
  };

  MO.blockEmpty = function (title, note, acts) {
    return '<div class="block"><h2 class="blocktitle">' + MO.esc(title) + '</h2>' +
      '<p class="blocknote">' + MO.esc(note) + '</p>' +
      (acts ? '<div class="blockacts">' + acts + '</div>' : '') + '</div>';
  };

  MO.blockError = function (title, note) {
    return '<div class="block block--error"><h2 class="blocktitle">' + MO.esc(title) + '</h2>' +
      '<p class="blocknote">' + MO.esc(note) + '</p>' +
      '<div class="blockacts"><button class="btn-ink" data-act="retry">重试</button>' +
      '<button class="textlink" data-act="ledger">看账页</button></div></div>';
  };

  MO.RETRY_NOTE = 'skill 服务没起来（io）。读不到 ≠ 没有：清单保留，读数标 —。示例：检查 skill 目录后重试。';

  /* ---------------- 计数与判定句 ---------------- */

  MO.todayList = function () {
    var ids = ['B-0114', 'B-0007'];
    S.pins.forEach(function (p) { if (p.cites === 0) { ids.push(p.id); } });
    return ids.map(MO.find).filter(Boolean);
  };

  MO.pendingFor = function (lens) {
    if (lens === 'capture') { return 0; }
    if (lens === 'todo') {
      return S.decide.length + S.flow.length + S.misses.filter(function (m) {
        return m.state !== 'dismissed';
      }).length;
    }
    if (lens === 'memory') {
      return S.entries.filter(function (e) {
        return e.state === 'hypothesis' || e.state === 'observed' ||
          e.state === 'reinforced' || e.state === 'stale';
      }).length;
    }
    if (lens === 'health') {
      return S.rhythm.filter(function (r) { return !r.done; }).length;
    }
    return MO.todayList().length;
  };

  MO.headFor = function (lens) {
    if (lens === 'capture') { return MO.lede('写一句，投进 INBOX'); }
    if (lens === 'todo') { return MO.lede('三段按到期排，别压着'); }
    if (lens === 'memory') { return MO.lede('找一条，判断值不值'); }
    if (lens === 'health') { return MO.lede('这周只砍一件，不凑数'); }
    return MO.lede('先定这条，再看退役');
  };

  /* ---------------- 渲染 ---------------- */

  MO.render = function () {
    var state = MO.state;
    var lens = state.lens;
    var keys = ['today', 'capture', 'todo', 'memory', 'health'];

    keys.forEach(function (k) {
      var p = document.getElementById('panel-' + k);
      if (p) { p.hidden = k !== lens; }
    });

    state.pending = state.phase === 'error' ? null : (state.phase === 'empty' ? 0 : MO.pendingFor(lens));

    var fn = {
      today: MO.renderToday,
      capture: MO.renderCapture,
      todo: MO.renderTodo,
      memory: MO.renderMemory,
      health: MO.renderHealth
    }[lens];
    var host = document.getElementById('panel-' + lens);
    if (host && fn) { host.innerHTML = fn(state); }

    var head = document.getElementById('bandHead');
    if (head) { head.innerHTML = MO.headFor(lens); }

    var costline = document.getElementById('costline');
    if (costline) {
      var t = '常驻 ' + MO.resident() + ' / 请求';
      if (state.phase === 'error') { t = '常驻 —'; }
      if (state.phase === 'loading') { t += ' · 刷新中'; }
      costline.textContent = t;
    }

    keys.forEach(function (k) {
      var tab = document.getElementById('lens-' + k);
      if (!tab) { return; }
      tab.setAttribute('aria-selected', k === lens ? 'true' : 'false');
      tab.setAttribute('tabindex', k === lens ? '0' : '-1');
      var cnt = state.phase === 'error' ? '—' : (state.phase === 'empty' ? '0' : String(MO.pendingFor(k)));
      var barN = state.phase === 'error' || state.phase === 'empty' ? 0 : MO.pendingFor(k);
      var c = tab.querySelector('.tabcount');
      if (c) { c.textContent = cnt; }
      var bar = tab.querySelector('.tabbar');
      if (bar) { bar.style.setProperty('--tab-n', String(barN)); }
    });

    if (lens === 'capture') {
      var ta = document.getElementById('capText');
      if (ta && ta.value !== state.draft) { ta.value = state.draft; }
    }
    if (lens === 'memory' && state.query) {
      var si = document.getElementById('memSearch');
      if (si && document.activeElement === si) { si.focus({ preventScroll: true }); }
    }

    MO.renderReceipt();
  };

  MO.focusRow = function (id) {
    var btn = document.querySelector('[data-act="open"][data-id="' + id + '"]');
    if (btn) { btn.focus({ preventScroll: true }); }
  };

  /* ---------------- 回执 ---------------- */

  MO.say = function (text, opts) {
    opts = opts || {};
    S.receipt = { text: text, undo: opts.undo || null, retry: !!opts.retry };
    MO.renderReceipt();
    var live = document.getElementById('live');
    if (live) { live.textContent = text; }
    var bar = document.getElementById('receipt');
    if (bar) { bar.hidden = false; bar.focus(); }
    window.clearTimeout(S.timer);
    S.timer = window.setTimeout(function () {
      var u = document.getElementById('receiptUndo');
      if (u && !u.hidden) {
        u.disabled = true;
        u.textContent = '撤销（已过 30s）';
        if (live) { live.textContent = '撤销窗口已过：' + text; }
      }
    }, MO.UNDO_MS);
  };

  /* 非成功态的通知：只播报、不抢焦点（展开卡、翻面、武装都不该把焦点扔进回执条） */
  MO.announce = function (text) {
    var live = document.getElementById('live');
    if (live) { live.textContent = text; }
  };

  MO.focusSel = function (sel) {
    var el = document.querySelector(sel);
    if (el) { el.focus({ preventScroll: true }); }
  };

  MO.renderReceipt = function () {
    var bar = document.getElementById('receipt');
    if (!bar) { return; }
    var r = S.receipt;
    if (!r) { bar.hidden = true; return; }
    bar.hidden = false;
    document.getElementById('receiptText').textContent = r.text;
    var u = document.getElementById('receiptUndo');
    u.hidden = !r.undo;
    u.disabled = false;
    u.textContent = '撤销';
  };

  MO.undo = function () {
    var r = S.receipt;
    if (!r || !r.undo) { return; }
    var u = r.undo;
    if (u.kind === 'state') {
      var e = MO.find(u.id);
      if (e) { e.state = u.prev; }
    }
    if (u.kind === 'pin') { S.pins.push(u.pin); }
    if (u.kind === 'miss') { S.misses[u.id - 1].state = u.prev; }
    if (u.kind === 'rhythm') {
      S.rhythm.forEach(function (x) { if (x.id === u.id) { x.done = false; } });
    }
    if (u.kind === 'flow') { S.flow = S.flow.filter(function (f) { return f.id !== u.id; }); }
    MO.render();
    MO.say('已撤销 · 回到上一步');
  };

  /* ---------------- 账页 ---------------- */

  MO.renderLedger = function () {
    var body = document.getElementById('ledgerBody');
    if (!body) { return; }
    var rows = [
      ['框架（目录骨架）', MO.COST.frame, '不可关', '关掉就没有 skill 目录'],
      ['skill descriptions', MO.COST.skills, '可减', '删 skill 或缩短描述才降'],
      ['置顶注入', MO.pinnedTokens(), '唯一可关', '预算 256 tokens · 按会话冻结']
    ].map(function (r) {
      return '<div class="lrow"><span class="lk">' + MO.esc(r[0]) + '</span>' +
        '<span class="lv num">' + r[1] + '</span>' +
        '<span class="lc">' + MO.esc(r[2]) + '</span>' +
        '<span class="lnote">' + MO.esc(r[3]) + '</span></div>';
    }).join('');

    var pins = S.pins.map(function (p) {
      return '<div class="lpin"><span class="lk">' + MO.esc(p.title) + '</span>' +
        '<span class="lv num">' + p.tokens + '</span>' +
        '<span class="lc"><span class="num">' + p.cites + '</span> 次</span>' +
        '<button class="btn" data-act="pin-off" data-id="' + p.id + '">关闭</button></div>';
    }).join('');
    if (!pins) {
      pins = '<p class="lnote">没有置顶条目：常驻回落到 ' +
        (MO.COST.frame + MO.COST.skills) + '。</p>';
    }

    body.innerHTML = '<p class="lnote">三行之和 = 顶条常驻：' + MO.COST.frame + ' + ' +
      MO.COST.skills + ' + ' + MO.pinnedTokens() + ' = ' + MO.resident() + '</p>' +
      rows + '<h3 class="lhead">置顶注入 · 逐条（行级唯一开关）</h3>' + pins;
    document.getElementById('ledgerTitle').textContent = '账页 · 每请求 ' + MO.resident();
  };

  MO.openLedger = function () {
    window.clearTimeout(S.ledgerTimer);
    MO.renderLedger();
    var l = document.getElementById('ledger');
    var scrim = document.getElementById('scrim');
    var btn = document.getElementById('ledgerBtn');
    if (l) {
      l.hidden = false;
      l.setAttribute('aria-hidden', 'false');
      l.classList.add('is-open');
    }
    if (scrim) { scrim.hidden = false; }
    if (btn) { btn.setAttribute('aria-expanded', 'true'); }
    var c = document.getElementById('ledgerClose');
    if (c) { c.focus(); }
  };

  MO.closeLedger = function (restoreFocus) {
    var l = document.getElementById('ledger');
    var scrim = document.getElementById('scrim');
    var btn = document.getElementById('ledgerBtn');
    if (l) { l.classList.remove('is-open'); }
    if (scrim) { scrim.hidden = true; }
    if (btn) { btn.setAttribute('aria-expanded', 'false'); }
    var delay = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240;
    window.clearTimeout(S.ledgerTimer);
    S.ledgerTimer = window.setTimeout(function () {
      if (l) {
        l.hidden = true;
        l.setAttribute('aria-hidden', 'true');
      }
    }, delay);
    if (restoreFocus && btn) { btn.focus(); }
  };

  /* ---------------- 动作 ---------------- */

  MO.go = function (lens) {
    S.lens = lens;
    S.open = '';
    MO.render();
    var tab = document.getElementById('lens-' + lens);
    if (tab) { tab.focus({ preventScroll: true }); }
    var live = document.getElementById('live');
    if (live) { live.textContent = '已切到抽屉：' + lens; }
  };

  MO.act = function (name, id) {
    var e = MO.find(id);

    if (name === 'goto') { MO.go(id); return; }
    if (name === 'open') {
      if (S.open === id) { S.open = ''; } else { S.open = id; delete S.faceMap[id]; }
      MO.render();
      MO.focusRow(id);
      MO.announce(S.open === id
        ? '已取出 ' + id + ' · 按「翻到背面」看证据'
        : '已收起 ' + id);
      return;
    }
    if (name === 'flip') {
      var next = (S.faceMap[id] || 'front') === 'front' ? 'back' : 'front';
      S.faceMap[id] = next;
      MO.render();
      if (next === 'back') {
        var back = document.getElementById('back-' + id);
        if (back) { back.focus({ preventScroll: true }); }
        MO.announce('已翻到背面 · 证据链只追加，不可编辑');
      } else {
        MO.focusRow(id);
        MO.announce('已翻回正面');
      }
      return;
    }
    if (name === 'confirm' && e) {
      var prev = e.state;
      e.state = 'confirmed';
      MO.render();
      MO.say('已确认「' + e.title + '」· 可撤销', { undo: { kind: 'state', id: e.id, prev: prev } });
      return;
    }
    if (name === 'reject' && e) {
      var prevR = e.state;
      e.state = 'rejected';
      MO.render();
      MO.say('已驳回「' + e.title + '」· 30 天静默（R11）',
        { undo: { kind: 'state', id: e.id, prev: prevR } });
      return;
    }
    if (name === 'keep' && e) {
      var prevK = e.state;
      e.state = e.state === 'stale' ? 'confirmed' : 'observed';
      e.last = '今天复核（再留 90 天）';
      MO.render();
      MO.say('已再留 90 天「' + e.title + '」· 到期前不会再问',
        { undo: { kind: 'state', id: e.id, prev: prevK } });
      return;
    }
    if (name === 'archive' && e) {
      var prevA = e.state;
      e.state = 'archived';
      MO.render();
      MO.say('已撤架「' + e.title + '」· 仍可检索，不再注入',
        { undo: { kind: 'state', id: e.id, prev: prevA } });
      return;
    }
    if (name === 'restore' && e) {
      var prevS = e.state;
      e.state = 'hypothesis';
      MO.render();
      MO.say('已重新上架「' + e.title + '」', { undo: { kind: 'state', id: e.id, prev: prevS } });
      return;
    }
    if (name === 'pin-off') {
      var pin = null;
      S.pins = S.pins.filter(function (p) { if (p.id === id) { pin = p; return false; } return true; });
      MO.render();
      MO.renderLedger();
      MO.say('已关闭置顶「' + (pin ? pin.title : id) + '」· 顶条同步下降',
        { undo: { kind: 'pin', pin: pin } });
      return;
    }
    if (name === 'fill' || name === 'dismiss') {
      var mi = -1;
      S.misses.forEach(function (m, i) { if (m.id === id) { mi = i; } });
      if (mi < 0) { return; }
      var prevM = S.misses[mi].state;
      S.misses[mi].state = name === 'fill' ? 'verifying' : 'dismissed';
      MO.render();
      MO.say(name === 'fill' ? '已退回待补库 · 计数保留（R34）' : '已标记不需要 · 30 天静默，不删计数',
        { undo: { kind: 'miss', id: mi + 1, prev: prevM } });
      return;
    }
    if (name === 'flow-done') {
      var f = null;
      S.flow = S.flow.filter(function (x) { if (x.id === id) { f = x; return false; } return true; });
      MO.render();
      MO.say('已标记完成「' + (f ? f.text : id) + '」', { undo: { kind: 'flow', id: id } });
      return;
    }
    if (name === 'retry') {
      S.phase = 'ok';
      var sel = document.getElementById('phaseSel');
      if (sel) { sel.value = 'ok'; }
      MO.render();
      MO.say('已重试 · 读数恢复');
      return;
    }
    if (name === 'ledger') { MO.openLedger(); return; }
    if (name === 'ledger-close') { MO.closeLedger(true); return; }
    if (name === 'receipt-close') {
      S.receipt = null;
      window.clearTimeout(S.timer);
      MO.renderReceipt();
      return;
    }
    if (name === 'rhythm-cancel') {
      S.armed = '';
      MO.render();
      MO.focusSel('[data-act="rhythm"][data-id="' + id + '"]');
      MO.announce('已取消 · 什么都没写');
      return;
    }
    if (name === 'rhythm') {
      var r = null;
      S.rhythm.forEach(function (x) { if (x.id === id) { r = x; } });
      if (!r) { return; }
      if (S.armed !== id) {
        S.armed = id;
        MO.render();
        MO.focusSel('[data-act="rhythm"][data-id="' + id + '"]');
        MO.announce('已武装「' + r.title + '」· 再按一次才写盘（apply 需二次确认，R26）');
        return;
      }
      if (id === 'r1') { S.pins = S.pins.filter(function (p) { return p.id !== 'B-0031'; }); }
      if (id === 'r3') { S.misses[0].state = 'should-fill'; }
      r.done = true;
      S.armed = '';
      MO.render();
      MO.say('已执行「' + r.title + '」· 写一条事件（apply:true，R26）',
        { undo: { kind: 'rhythm', id: id } });
      return;
    }
  };

  /* ---------------- 事件 ---------------- */

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) { return; }

    var tab = t.closest('[role="tab"]');
    if (tab) {
      MO.go(tab.id.replace('lens-', ''));
      return;
    }

    var kind = t.closest('[data-kind]');
    if (kind) {
      S.kind = kind.getAttribute('data-kind');
      MO.render();
      var k = document.querySelector('[data-kind="' + S.kind + '"]');
      if (k) { k.focus({ preventScroll: true }); }
      return;
    }

    var face = t.closest('[data-face]');
    if (face) {
      S.memFace = face.getAttribute('data-face');
      MO.render();
      var fb = document.querySelector('[data-face="' + S.memFace + '"]');
      if (fb) { fb.focus({ preventScroll: true }); }
      return;
    }

    var act = t.closest('[data-act]');
    if (act) {
      MO.act(act.getAttribute('data-act'), act.getAttribute('data-id') || '');
      return;
    }

    if (t.id === 'ledgerBtn') { MO.openLedger(); return; }
    if (t.id === 'ledgerClose') { MO.closeLedger(true); return; }
    if (t.id === 'scrim') { MO.closeLedger(true); }
  });

  document.addEventListener('keydown', function (ev) {
    var tag = ev.target && ev.target.tagName ? ev.target.tagName : '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    var ledgerOpen = false;
    var ledger = document.getElementById('ledger');
    if (ledger) { ledgerOpen = ledger.classList.contains('is-open'); }

    if (ev.key === 'Escape') {
      if (ledgerOpen) { MO.closeLedger(true); return; }
      if (S.receipt) {
        S.receipt = null;
        window.clearTimeout(S.timer);
        MO.renderReceipt();
        return;
      }
      if (S.open) {
        S.open = '';
        MO.render();
        return;
      }
    }

    if (typing || ledgerOpen) { return; }

    var onTab = ev.target && ev.target.getAttribute && ev.target.getAttribute('role') === 'tab';
    if (!onTab) { return; }
    var keys = ['today', 'capture', 'todo', 'memory', 'health'];
    var i = keys.indexOf(S.lens);
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      MO.go(keys[(i + 1) % keys.length]);
    }
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') {
      ev.preventDefault();
      MO.go(keys[(i + keys.length - 1) % keys.length]);
    }
    if (ev.key === 'Home') { ev.preventDefault(); MO.go(keys[0]); }
    if (ev.key === 'End') { ev.preventDefault(); MO.go(keys[keys.length - 1]); }
  });

  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (!t) { return; }
    if (t.id === 'capText') {
      S.draft = t.value;
      var hint = document.getElementById('capHint');
      if (hint && t.value.trim() !== '') {
        hint.className = 'hint';
        hint.textContent = '一句就够；投递后由 agent 归类。';
        t.setAttribute('aria-invalid', 'false');
      }
      return;
    }
    if (t.id === 'memSearch') {
      if (S.composing) { return; }
      S.query = t.value;
      window.clearTimeout(S.timer2);
      S.timer2 = window.setTimeout(function () {
        var keep = S.query;
        MO.render();
        var si = document.getElementById('memSearch');
        if (si) {
          si.value = keep;
          si.focus({ preventScroll: true });
        }
      }, 180);
    }
  });

  document.addEventListener('compositionstart', function (ev) {
    if (ev.target && ev.target.id === 'memSearch') { S.composing = true; }
  });

  document.addEventListener('compositionend', function (ev) {
    if (ev.target && ev.target.id === 'memSearch') {
      S.composing = false;
      S.query = ev.target.value;
      MO.render();
      var si = document.getElementById('memSearch');
      if (si) { si.value = S.query; si.focus({ preventScroll: true }); }
    }
  });

  document.addEventListener('reset', function (ev) {
    if (ev.target && ev.target.id === 'capForm') {
      S.draft = '';
      var hint = document.getElementById('capHint');
      if (hint) { hint.className = 'hint'; hint.textContent = '一句就够，例如「周五前发版，先砍报表」。'; }
    }
  });

  document.addEventListener('submit', function (ev) {
    if (ev.target && ev.target.id === 'memForm') {
      ev.preventDefault();
      var si = document.getElementById('memSearch');
      S.query = si ? si.value : '';
      MO.render();
      var again = document.getElementById('memSearch');
      if (again) { again.value = S.query; again.focus(); }
      return;
    }
    if (!ev.target || ev.target.id !== 'capForm') { return; }
    ev.preventDefault();
    var btn = document.getElementById('capSubmit');
    if (btn && btn.disabled) { return; }
    var ta = document.getElementById('capText');
    var text = ta ? ta.value : '';
    var hint = document.getElementById('capHint');
    if (text.trim() === '') {
      if (hint) {
        hint.className = 'hint hint--warn';
        hint.textContent = '先写一句再投递，例如「周五前发版，先砍报表」。';
      }
      if (ta) {
        ta.setAttribute('aria-invalid', 'true');
        ta.focus();
      }
      return;
    }
    if (/(sk-[A-Za-z0-9]{6,}|password\s*=|secret\s*=|token\s*=)/.test(text)) {
      MO.say('拒写：疑似密钥（blocked）· 已留审计，脱敏后可重投（R24）');
      return;
    }
    if (btn) {
      btn.disabled = true;
      btn.textContent = '投递中';
    }
    window.setTimeout(function () {
      var again = document.getElementById('capSubmit');
      if (again) {
        again.disabled = false;
        again.textContent = '投递';
      }
      var fresh = {
        id: 'f' + String(Date.now()),
        text: text.slice(0, 34),
        kind: S.kind,
        state: 'open',
        at: '刚刚'
      };
      S.flow.unshift(fresh);
      S.draft = '';
      MO.render();
      MO.say('已投递「' + fresh.text + '」· 可撤销 · 去待办看（R33）',
        { undo: { kind: 'flow', id: fresh.id } });
    }, 420);
  });

  /* ---------------- 启动 ---------------- */

  function boot() {
    var sel = document.getElementById('phaseSel');
    if (S.open && q.get('face') === 'back') { S.faceMap[S.open] = 'back'; }
    var ru = document.getElementById('receiptUndo');
    var rc = document.getElementById('receiptClose');
    if (ru) {
      ru.addEventListener('click', function () { MO.undo(); });
    }
    if (rc) {
      rc.addEventListener('click', function () {
        S.receipt = null;
        window.clearTimeout(S.timer);
        MO.renderReceipt();
      });
    }
    if (sel) {
      sel.value = S.phase;
      sel.addEventListener('change', function () {
        S.phase = sel.value;
        MO.render();
        if (S.phase === 'error') {
          MO.say('读不到：skill 服务没起来（io）· 抽屉保留，读数标 —');
        }
        if (S.phase === 'loading') {
          MO.say('刷新中：保留上一次读数，不把顶条清成 —（R28）');
        }
      });
    }
    MO.render();
    if (S.phase === 'error') {
      MO.say('读不到：skill 服务没起来（io）· 抽屉保留，读数标 —');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();