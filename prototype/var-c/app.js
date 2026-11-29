/*
 * 记忆库 v10 工作台 · 原型引擎（三个方向共用同一套 DOM 管线与状态机）
 *
 * 为什么三款共用引擎：方向卡比的是视觉系统与信息密度，不是功能多寡。
 * 同一份数据、同一条动作路径，才看得出「哪一款更好判断」。
 *
 * 数据口径来自 docs/product.md §12 的示例库：457 = 框架 171 + skill 190 + 置顶 96；
 * 索引层 286；条目语义来自 docs/data-contract.md（不是随机占位数据）。
 *
 * 四态开关与 tools/v9-harness 同语义：?phase=ok|loading|error|empty。
 * 空 / 载 / 错 / 成 四态在每页都可到达（见各 pane 的 State 函数）。
 */
(function () {
  var MO = (window.MO = window.MO || {});
  var q = new URLSearchParams(location.search);

  var S = (MO.state = {
    screen: q.get('screen') || 'today',
    phase: q.get('phase') || 'ok',
    face: 'content',
    frame: 171,
    skills: 190,
    index: 286,
    total: 4812,
    pins: [
      { id: 'm1', tokens: 41, cites: 12, title: '思考与回答一律使用中文' },
      { id: 'm7', tokens: 55, cites: 0, title: '发版前先跑一次 clean 构建' }
    ],
    kind: '想法',
    sel: 'm4',
    receipt: null,
    counts: { today: 0, todo: 0, mem: 0, health: 0 }
  });

  S.entries = [
    { id: 'm1', title: '思考与回答一律使用中文', scope: '个人域', branch: 'personal/principles',
      layer: 'L0 常驻', origin: 'G1 你说过', tokens: 41, cites: 12, state: 'confirmed',
      asOf: '2026-11-02', observed: '2026-11-02', why: '你说过，跨 6 个会话引用，无反驳',
      events: [
        ['2026-11-02 09:14', '你', 'G1 录入「思考一律用中文」'],
        ['2026-11-05 11:02', '系统', 'cite ×1 · 会话 s-3 引用'],
        ['2026-11-09 16:40', '系统', 'observed · 跨 2 个会话（R8）'],
        ['2026-11-20 10:05', '你', '确认 · 对，以后都这样（R9）']
      ] },
    { id: 'm4', title: '周五前发版，先砍报表', scope: '工作域', branch: 'work/sidecar',
      layer: 'L2 详情', origin: 'G2 推断', tokens: 26, cites: 2, state: 'hypothesis',
      asOf: '2026-11-28', observed: '2026-11-16', why: '跨 2 个会话被引用，尚无反驳',
      events: [
        ['2026-11-16 14:20', 'agent', 'G2 写入草稿（带 2 条 evidence）'],
        ['2026-11-18 09:03', '系统', 'cite ×1 · 会话 s-7'],
        ['2026-11-19 17:31', '系统', 'cite ×2 · 会话 s-9 · 尚无反驳']
      ] },
    { id: 'm3', title: '口径只在 core 实现一次', scope: '工作域', branch: 'work/sidecar',
      layer: 'L1 索引', origin: 'G2 推断', tokens: 52, cites: 9, state: 'reinforced',
      asOf: '2026-11-10', observed: '2026-11-10', why: '跨 3 个会话引用，无反驳（R10）',
      events: [
        ['2026-11-10 10:12', '你', 'G1 录入「口径只写一次」'],
        ['2026-11-13 15:40', '系统', 'cite ×3 · 会话 s-2 / s-5'],
        ['2026-11-17 09:20', '系统', 'reinforced · 跨 3 会话无反驳（R10）']
      ] },
    { id: 'm5', title: 'INBOX 五列顺序不可改', scope: '未归类', branch: '—',
      layer: 'L2 详情', origin: 'G1 你说过', tokens: 22, cites: 3, state: 'hypothesis',
      asOf: '2026-11-14', observed: '2026-11-14', why: '还没落分支，agent 看不看得见靠运气（R31）',
      events: [
        ['2026-11-14 20:05', '你', 'G1 录入，未指定分支'],
        ['2026-11-15 09:10', '系统', 'cite ×2 · 会话 s-4'],
        ['2026-11-16 10:02', '系统', '未归类 · 计入节律（R31）']
      ] },
    { id: 'm6', title: '锚点只回答「文件变过没有」', scope: '工作域', branch: 'work/sidecar',
      layer: 'L2 详情', origin: 'G3 agent 总结', tokens: 44, cites: 1, state: 'stale',
      asOf: '2026-08-01', observed: '2026-08-01', why: '91 天未引用，降权 0.4 仍可检索（R13/R14）',
      events: [
        ['2026-08-01 11:00', 'agent', 'G3 写入（带 anchor）'],
        ['2026-08-12 09:30', '系统', 'cite ×1 · 会话 s-1'],
        ['2026-11-01 00:00', '系统', 'stale · 90 天未引用（R13）']
      ] },
    { id: 'm2', title: 'stale 只降权 0.4，不排除', scope: '个人域', branch: 'personal/principles',
      layer: 'L1 索引', origin: 'G1 你说过', tokens: 38, cites: 5, state: 'confirmed',
      asOf: '2026-09-20', observed: '2026-09-20', why: '你确认过：排除会让搜不到自己的东西',
      events: [
        ['2026-09-20 08:40', '你', 'G1 录入原则'],
        ['2026-10-02 14:00', '系统', 'cite ×2 · 会话 s-6'],
        ['2026-10-11 10:00', '你', '确认（R9）']
      ] },
    { id: 'm7', title: '发版前先跑一次 clean 构建', scope: '个人域', branch: 'personal/principles',
      layer: 'L0 常驻', origin: 'G1 你说过', tokens: 55, cites: 0, state: 'confirmed',
      asOf: '2026-10-30', observed: '2026-10-30', why: '30 天 0 引用：可能不该占置顶预算（R29）',
      events: [
        ['2026-10-30 19:20', '你', 'G1 录入并置顶'],
        ['2026-11-27 00:00', '系统', '30 天 0 引用 · 提议移出置顶（R29）']
      ] }
  ];

  S.misses = {
    x1: { id: 'x1', query: '为什么不能多存一点', count: 4, sessions: 3, days: 9,
      state: 'should-fill', expired: true },
    x2: { id: 'x2', query: '记忆库怎么回滚版本', count: 2, sessions: 2, days: 3,
      state: 'verifying', expired: false }
  };

  S.todo = {
    decide: ['m4', 'm3'],
    flow: [{ id: 'f1', text: '把检索口径写进 index.md', kind: '待办', state: 'open → todo', at: '今天 08:20' }],
    fill: ['x1', 'x2']
  };

  S.recalls = [
    { t: '09:41', query: '中文 回复', hits: 2, injected: 79, cited: 2, human: 0, unobserved: 0, filtered: 0 },
    { t: '08:57', query: '发版 构建', hits: 1, injected: 55, cited: 0, human: 0, unobserved: 1, filtered: 0 },
    { t: '昨天 18:20', query: '回滚 版本', hits: 0, injected: 0, cited: 0, human: 0, unobserved: 0, filtered: 2 }
  ];

  S.rhythm = [
    { id: 'r1', src: '置顶零引用', title: '「发版前先跑一次 clean 构建」30 天 0 引用', save: 55,
      impact: '省 55 tokens/请求 · 每千次 ≈ 5.5 万', cost: '不做：每请求继续付 55',
      act: 'pin', actTxt: '移出置顶' },
    { id: 'r2', src: '锚点失效', title: '2 条引用的符号已改名', save: 0,
      impact: '影响 2 条 · 迁到待复核，不省 token', cost: '不做：模型可能照旧符号做事',
      act: 'anchor', actTxt: '迁移到待复核' },
    { id: 'r3', src: '未命中超期', title: '1 条未命中超 7 天未达 3 次', save: 0,
      impact: '保留计数 · 退回待补库', cost: '不做：补库清单一直压着',
      act: 'expire', actTxt: '退回待补库' }
  ];

  /* ---------- 小工具 ---------- */
  MO.esc = function (v) {
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  MO.num = function (v) { return '<span class="num">' + MO.esc(v) + '</span>'; };
  MO.figure = function (v) { return '<span class="t0 num">' + MO.esc(v) + '</span>'; };
  MO.lede = function (t) { return '<p class="lede">' + MO.esc(t) + '</p>'; };
  MO.find = function (id) {
    var hit = null;
    S.entries.forEach(function (e) { if (e.id === id) hit = e; });
    return hit;
  };
  MO.pinnedTokens = function () {
    var sum = 0;
    S.pins.forEach(function (p) { sum += p.tokens; });
    return sum;
  };
  MO.resident = function () { return S.frame + S.skills + MO.pinnedTokens(); };

  var STATE_CN = {
    hypothesis: ['待确认', 'warn'],
    observed: ['待确认', 'warn'],
    reinforced: ['已强化', 'ok'],
    confirmed: ['已确认', 'ok'],
    rejected: ['已驳回', 'danger'],
    stale: ['待复核', 'stale'],
    archived: ['已归档', 'flat']
  };
  MO.sig = function (st) {
    var m = STATE_CN[st] || STATE_CN.hypothesis;
    return '<span class="sig sig-' + m[1] + '">' + m[0] + '</span>';
  };
  MO.stateCn = function (st) { return (STATE_CN[st] || STATE_CN.hypothesis)[0]; };

  MO.unscoped = function () {
    return S.entries.filter(function (e) { return e.scope === '未归类'; });
  };
  MO.todayClues = function () {
    var out = [];
    S.todo.decide.forEach(function (id) {
      var e = MO.find(id);
      if (e) out.push({ cls: '待拍板', id: id, entry: e });
    });
    MO.unscoped().forEach(function (e) {
      out.push({ cls: '未归类', id: e.id, entry: e });
    });
    S.todo.fill.forEach(function (id) {
      var m = S.misses[id];
      if (m && m.expired) out.push({ cls: '超期未验证', id: id, miss: m });
    });
    return out;
  };

  MO.recount = function () {
    var openFill = S.todo.fill.filter(function (id) {
      var m = S.misses[id];
      return m && !m.dismissed;
    });
    S.counts = {
      today: MO.todayClues().length,
      todo: S.todo.decide.length + S.todo.flow.length + openFill.length,
      mem: MO.unscoped().length,
      health: S.rhythm.filter(function (r) { return !r.done; }).length
    };
  };

  /* ---------- 顶条：常驻读数第一格 + 每页唯一 T0 ---------- */
  MO.head = function () {
    var state = MO.state;
    if (state.screen === 'today') {
      return MO.figure(state.counts.today) + MO.lede(`${state.counts.today} 件压着，先拍板这条`);
    }
    if (state.screen === 'todo') {
      return MO.figure(state.counts.todo) + MO.lede(`${state.counts.todo} 件待处理，先清超期`);
    }
    if (state.screen === 'memory') {
      return MO.figure(state.counts.mem) + MO.lede(`${state.counts.mem} 条未归类，先归位`);
    }
    var top = S.rhythm.filter(function (r) { return !r.done; })[0] || S.rhythm[0];
    return MO.figure(state.counts.health) + MO.lede(`${state.counts.health} 件该做，最贵省 ${top.save}`);
  };

  /* ---------- 回执（成态）：hidden 开关 + 焦点移入 + 常驻 aria-live ---------- */
  MO.clock = function () {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  };

  MO.say = function (text, opts) {
    opts = opts || {};
    S.receipt = { text: text, undo: opts.undo || null, go: !!opts.go, retry: !!opts.retry, stamp: MO.clock() };
    MO.renderReceipt();
    var live = document.getElementById('live');
    if (live) live.textContent = text;
    var bar = document.getElementById('receipt');
    if (bar) {
      bar.tabIndex = -1;
      bar.focus();
    }
  };

  MO.renderReceipt = function () {
    var bar = document.getElementById('receipt');
    var r = S.receipt;
    if (!bar) return;
    if (!r) { bar.hidden = true; return; }
    bar.hidden = false;
    document.getElementById('receiptStamp').textContent = r.stamp;
    document.getElementById('receiptText').textContent = r.text;
    document.getElementById('receiptUndo').hidden = !r.undo;
    document.getElementById('receiptGo').hidden = !r.go;
    document.getElementById('receiptRetry').hidden = !r.retry;
  };

  MO.undo = function () {
    var u = S.receipt && S.receipt.undo;
    if (!u) return;
    if (u.name === 'unconfirm') {
      var e = MO.find(u.id);
      if (e) e.state = u.prev;
    }
    if (u.name === 'pin-on' && u.pin) {
      S.pins.push(u.pin);
      S.rhythm.forEach(function (r) { if (r.act === 'pin') r.done = false; });
    }
    if (u.name === 'capture-back') {
      S.todo.flow = S.todo.flow.filter(function (f) { return f.id !== u.id; });
    }
    if (u.name === 'miss-back' && S.misses[u.id]) S.misses[u.id].expired = true;
    if (u.name === 'miss-dismiss' && S.misses[u.id]) S.misses[u.id].dismissed = false;
    if (u.name === 'rhythm-back') {
      S.rhythm.forEach(function (r) { if (r.id === u.id) r.done = false; });
    }
    if (u.name === 'classify-back') {
      var x = MO.find(u.id);
      if (x) x.scope = '未归类';
    }
    MO.render();
    MO.say('已撤销 · 回到上一步');
  };

  /* ---------- 动作：每个动作都写一条回执（成态），破坏性动作给 danger 语义 ---------- */
  MO.act = function (name, id) {
    var e = MO.find(id);
    if (name === 'confirm' && e) {
      var prev = e.state;
      e.state = 'confirmed';
      MO.render();
      MO.say('已确认「' + e.title + '」· 30s 内可撤销', { undo: { name: 'unconfirm', id: e.id, prev: prev } });
      return;
    }
    if (name === 'reject' && e) {
      var prev2 = e.state;
      e.state = 'rejected';
      MO.render();
      MO.say('已驳回「' + e.title + '」· 30 天静默（R11）', { undo: { name: 'unconfirm', id: e.id, prev: prev2 } });
      return;
    }
    if (name === 'classify' && e) {
      e.scope = '工作域';
      e.branch = 'work/sidecar';
      MO.render();
      MO.say('已归到 work/sidecar · 同时进节律（R32）', { undo: { name: 'classify-back', id: e.id } });
      return;
    }
    if (name === 'expire' && S.misses[id]) {
      S.misses[id].expired = false;
      S.misses[id].state = 'should-fill';
      MO.render();
      MO.say('已退回待补库 · 计数保留（R34）', { undo: { name: 'miss-back', id: id } });
      return;
    }
    if (name === 'dismiss' && S.misses[id]) {
      S.misses[id].dismissed = true;
      S.misses[id].expired = false;
      MO.render();
      MO.say('已标记「不需要」· 30 天静默，不删计数（R34）', { undo: { name: 'miss-dismiss', id: id } });
      return;
    }
    if (name === 'pin-off') {
      var pin = null;
      S.pins = S.pins.filter(function (p) { if (p.id === id) { pin = p; return false; } return true; });
      MO.render();
      MO.renderDrawer();
      MO.say('已关闭置顶「' + (pin ? pin.title : id) + '」· 顶条同步下降', { undo: { name: 'pin-on', pin: pin } });
      return;
    }
    if (name === 'rhythm' && id === 'r1') { S.rhythm[0].done = true; MO.act('pin-off', 'm7'); return; }
    if (name === 'rhythm' && id === 'r2') {
      MO.find('m6').state = 'stale';
      S.rhythm[1].done = true;
      MO.render();
      MO.say('已迁移 2 条到待复核（apply:true，R26）', { undo: { name: 'rhythm-back', id: 'r2' } });
      return;
    }
    if (name === 'rhythm' && id === 'r3') { S.rhythm[2].done = true; MO.act('expire', 'x1'); return; }
    if (name === 'arm') {
      S.rhythm.forEach(function (r) { if (r.id === id) r.armed = true; });
      MO.render();
      MO.say('已武装 · 再点「确认执行」才写盘（apply 需二次确认，R26）');
      return;
    }
    if (name === 'disarm') {
      S.rhythm.forEach(function (r) { if (r.id === id) r.armed = false; });
      MO.render();
      MO.say('已取消 · 什么都没写（R26）');
      return;
    }
    if (name === 'advise') {
      var advice = {
        branch: '改正：在 work/ledger 下新建，作用域按分支前缀继承（R17）',
        shared: '改正：移到 _shared，只收 mechanism / convention，受准入校验（R18）',
        parent: '改正：在 work/sidecar/index.md 声明 parent，结构变更需你确认（R26）',
        adopt: '标采纳走 recallAdopt(used) · cited / human / unobserved 三态不设布尔（R37）',
        flow: 'INBOX 五列只能在 core 里改，界面不提供第二处可编辑列表（R20 / R33）'
      };
      MO.say(advice[id] || '这条动作在原型里只演示口径，未接写盘');
      return;
    }
    if (name === 'retry') {
      S.phase = 'ok';
      document.getElementById('phaseSel').value = 'ok';
      MO.render();
      MO.say('已重试 · 读数恢复');
      return;
    }
  };

  /* ---------- 账本抽屉（R29）---------- */
  MO.renderDrawer = function () {
    var body = document.getElementById('drawerBody');
    if (!body) return;
    var pins = S.pins.map(function (p) {
      return '<div class="lrow">' +
        '<span class="lname">' + MO.esc(p.title) + '</span>' +
        '<span class="ltok num">' + p.tokens + '</span>' +
        '<span class="lcite num">' + p.cites + ' 次 / 30 天</span>' +
        '<button class="btn-ghost" data-act="pin-off" data-id="' + p.id + '">关闭</button>' +
        '</div>';
    }).join('');
    var rows = [
      { name: '框架 &lt;available_skills&gt;', tok: S.frame, cite: '—', can: '不可关', note: '关掉就没有目录' },
      { name: 'skill descriptions', tok: S.skills, cite: '—', can: '可减', note: '删 skill / 缩短描述才降' },
      { name: '置顶注入', tok: MO.pinnedTokens(), cite: pins ? '逐条见下' : '—', can: '唯一可关', note: '预算 256，当前 ' + MO.pinnedTokens() }
    ];
    var html = '<p class="note">三行之和 = 顶条常驻（A26）：' +
      S.frame + ' + ' + S.skills + ' + ' + MO.pinnedTokens() + ' = ' + MO.resident() + '</p>' +
      '<div class="ltable" role="list">' +
      rows.map(function (r) {
        return '<div class="lrow" role="listitem">' +
          '<span class="lname">' + r.name + '</span>' +
          '<span class="ltok num">' + r.tok + '</span>' +
          '<span class="lcite">' + r.cite + '</span>' +
          '<span class="lcan">' + r.can + '</span>' +
          '<span class="lnote">' + r.note + '</span>' +
          '</div>';
      }).join('') +
      '</div>' +
      '<h3 class="subhead">置顶注入 · 逐条（行级唯一开关）</h3>' +
      (pins || '<p class="note">没有置顶条目：常驻回落到底价 ' + (S.frame + S.skills) + '</p>') +
      '<p class="note">置顶 30 天 0 引用 → 建议移出（R29）。1 条置顶 = 每请求都付它。</p>';
    body.innerHTML = html;
  };

  MO.openDrawer = function () {
    MO.renderDrawer();
    document.getElementById('drawer').hidden = false;
    document.getElementById('scrim').hidden = false;
    document.getElementById('ledgerBtn').setAttribute('aria-expanded', 'true');
    var btn = document.getElementById('drawerClose');
    if (btn) btn.focus();
  };

  MO.closeDrawer = function () {
    document.getElementById('drawer').hidden = true;
    document.getElementById('scrim').hidden = true;
    document.getElementById('ledgerBtn').setAttribute('aria-expanded', 'false');
    var b = document.getElementById('ledgerBtn');
    if (b) b.focus();
  };

  /* ---------- 渲染 ---------- */
  MO.focusFirst = function (sel) {
    var el = document.querySelector(sel);
    if (el && el.focus) el.focus({ preventScroll: true });
  };

  MO.renderPane = function () {
    if (S.screen === 'todo') return MO.renderTodo(S);
    if (S.screen === 'memory') return MO.renderMemory(S);
    if (S.screen === 'health') return MO.renderHealth(S);
    return MO.renderToday(S);
  };

  MO.render = function () {
    MO.recount();
    var state = MO.state;
    var costNum = document.getElementById('costNum');
    if (state.phase === 'error') costNum.textContent = '—';
    else if (state.phase === 'empty') costNum.textContent = String(S.frame);
    else costNum.textContent = String(MO.resident());

    var head = MO.head();
    if (state.phase === 'loading') head += '<span class="refresh">刷新中</span>';
    document.getElementById('t0block').innerHTML = head;

    document.getElementById('ledgerLine').textContent =
      '常驻 ' + MO.resident() + ' · 其中 ' + MO.pinnedTokens() + ' 当前可关';

    var main = document.getElementById('main');
    var insp = document.getElementById('inspect');
    var out = MO.renderPane();
    main.innerHTML = out.main;
    insp.innerHTML = out.aside;

    ['today', 'todo', 'memory', 'health'].forEach(function (k) {
      var t = document.getElementById('tab-' + k);
      if (!t) return;
      t.setAttribute('aria-selected', String(k === state.screen));
    });
    main.setAttribute('aria-labelledby', 'tab-' + state.screen);
    MO.renderReceipt();
  };

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var go = t.closest('[data-go]');
    if (go) {
      S.screen = go.getAttribute('data-go');
      MO.render();
      return;
    }
    var sel = t.closest('[data-select]');
    if (sel) {
      var sid = sel.getAttribute('data-select');
      S.sel = sid;
      MO.render();
      MO.focusFirst('[data-select="' + sid + '"]');
      return;
    }
    var face = t.closest('[data-face]');
    if (face) {
      var fid = face.getAttribute('data-face');
      S.face = fid;
      MO.render();
      MO.focusFirst('[data-face="' + fid + '"]');
      return;
    }
    var kind = t.closest('[data-kind]');
    if (kind) {
      var kid = kind.getAttribute('data-kind');
      S.kind = kid;
      MO.render();
      MO.focusFirst('[data-kind="' + kid + '"]');
      return;
    }
    var act = t.closest('[data-act]');
    if (act) {
      MO.act(act.getAttribute('data-act'), act.getAttribute('data-id'));
      return;
    }
    var tab = t.closest('[role="tab"]');
    if (tab) {
      S.screen = tab.id.replace('tab-', '');
      MO.render();
      MO.focusFirst('#tab-' + S.screen);
      return;
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      var d = document.getElementById('drawer');
      if (d && !d.hidden) MO.closeDrawer();
    }
  });

  document.addEventListener('submit', function (ev) {
    if (!ev.target || ev.target.id !== 'capForm') return;
    ev.preventDefault();
    var btn = document.getElementById('capSubmit');
    if (btn.disabled) return;
    var ta = document.getElementById('capText');
    var text = ta.value;
    if (text.trim() === '') {
      var hint = document.getElementById('capHint');
      hint.textContent = '先写一句再投递，例如「周五前发版，先砍报表」';
      hint.className = 'hint hint-warn';
      ta.focus();
      return;
    }
    if (/(sk-[A-Za-z0-9]{6,}|password\s*=|secret\s*=|token\s*=)/.test(text)) {
      MO.say('拒写：疑似密钥（blocked）· 已留审计，脱敏后可重投（R24）');
      return;
    }
    btn.disabled = true;
    btn.textContent = '投递中';
    window.setTimeout(function () {
      var again = document.getElementById('capSubmit');
      if (again) { again.disabled = false; again.textContent = '投递'; }
      var fresh = { id: 'f' + String(Date.now()), text: text.slice(0, 24), kind: S.kind, state: 'open', at: '刚刚' };
      S.todo.flow.unshift(fresh);
      MO.render();
      MO.say('已投递 · 撤销 30s · 去工作台（R33）', { undo: { name: 'capture-back', id: fresh.id }, go: true });
    }, 420);
  });

  document.addEventListener('DOMContentLoaded', function () {});

  function boot() {
    var sel = document.getElementById('phaseSel');
    if (sel) {
      sel.value = S.phase;
      sel.addEventListener('change', function () {
        S.phase = sel.value;
        if (S.phase === 'error') {
          MO.render();
          MO.say('读不到：skill 服务没起来（io）· 4 个工作面保留，点重试', { retry: true });
        } else {
          MO.render();
          if (S.phase === 'loading') MO.say('刷新中：保留上一次读数，不把顶条清成 —（R28）');
        }
      });
    }
    var lb = document.getElementById('ledgerBtn');
    if (lb) lb.addEventListener('click', MO.openDrawer);
    var ll = document.getElementById('ledgerLine');
    if (ll) ll.addEventListener('click', MO.openDrawer);
    var dc = document.getElementById('drawerClose');
    if (dc) dc.addEventListener('click', MO.closeDrawer);
    var sc = document.getElementById('scrim');
    if (sc) sc.addEventListener('click', MO.closeDrawer);
    var rc = document.getElementById('receiptClose');
    if (rc) rc.addEventListener('click', function () { S.receipt = null; MO.renderReceipt(); });
    var ru = document.getElementById('receiptUndo');
    if (ru) ru.addEventListener('click', MO.undo);
    var rr = document.getElementById('receiptRetry');
    if (rr) rr.addEventListener('click', function () { MO.act('retry', ''); });
    var rg = document.getElementById('receiptGo');
    if (rg) rg.addEventListener('click', function () { S.screen = 'today'; MO.render(); });
    MO.render();
    if (S.phase === 'error') MO.say('读不到：skill 服务没起来（io）· 4 个工作面保留，点重试');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();