/*
 * 方向 D · 裁决台（Deck）· 引擎
 *
 * 与 A/B/C 的结构性区别：没有三栏、没有左轨、没有并列检视栏。
 * 一屏只有一件「案卷」：判定句（T0）→ 凭什么 → 四要素 → 唯一主操作 → 证据链折叠。
 * 导航是底部四个透镜 + 上一件/下一件；账本是整屏账单，不是抽屉。
 *
 * 数据口径同 docs/product.md §12 示例库：457 = 171 + 190 + 96，索引 286，全库 4812。
 * 四态：?phase=ok|loading|error|empty（与 tools/v9-harness 同语义）。
 */
(function () {
  var MO = (window.MO = window.MO || {});
  var q = new URLSearchParams(location.search);

  var S = (MO.state = {
    lens: q.get('lens') || 'today',
    i: 0,
    phase: q.get('phase') || 'ok',
    face: 'content',
    memSel: '',
    kind: '想法',
    frame: 171,
    skills: 190,
    index: 286,
    total: 4812,
    pins: [
      { id: 'm1', tokens: 41, cites: 12, title: '思考与回答一律使用中文' },
      { id: 'm7', tokens: 55, cites: 0, title: '发版前先跑一次 clean 构建' }
    ],
    receipt: null
  });

  S.entries = [
    { id: 'm4', title: '周五前发版，先砍报表', scope: '工作域 · work/sidecar', origin: 'G2 推断',
      layer: 'L2 详情', tokens: 26, cites: 2, state: 'hypothesis', asOf: '2026-11-28', observed: '2026-11-16',
      why: '跨 2 个会话被引用，尚无反驳',
      events: [['2026-11-16 14:20', 'agent', 'G2 写入草稿（2 条 evidence）'],
        ['2026-11-18 09:03', '系统', 'cite ×1 · 会话 s-7'],
        ['2026-11-19 17:31', '系统', 'cite ×2 · 会话 s-9 · 尚无反驳']] },
    { id: 'm3', title: '口径只在 core 实现一次', scope: '工作域 · work/sidecar', origin: 'G2 推断',
      layer: 'L1 索引', tokens: 52, cites: 9, state: 'reinforced', asOf: '2026-11-10', observed: '2026-11-10',
      why: '跨 3 个会话引用，无反驳（R10）',
      events: [['2026-11-10 10:12', '你', 'G1 录入「口径只写一次」'],
        ['2026-11-13 15:40', '系统', 'cite ×3 · 会话 s-2 / s-5'],
        ['2026-11-17 09:20', '系统', 'reinforced · 跨 3 会话（R10）']] },
    { id: 'm5', title: 'INBOX 五列顺序不可改', scope: '未归类', origin: 'G1 你说过',
      layer: 'L2 详情', tokens: 22, cites: 3, state: 'hypothesis', asOf: '2026-11-14', observed: '2026-11-14',
      why: '没落分支，agent 看不看得见靠运气（R31）',
      events: [['2026-11-14 20:05', '你', 'G1 录入，未指定分支'],
        ['2026-11-15 09:10', '系统', 'cite ×2 · 会话 s-4'],
        ['2026-11-16 10:02', '系统', '未归类 · 计入节律']] },
    { id: 'm1', title: '思考与回答一律使用中文', scope: '个人域 · personal/principles', origin: 'G1 你说过',
      layer: 'L0 常驻', tokens: 41, cites: 12, state: 'confirmed', asOf: '2026-11-02', observed: '2026-11-02',
      why: '你说过，跨 6 个会话引用，无反驳',
      events: [['2026-11-02 09:14', '你', 'G1 录入'],
        ['2026-11-09 16:40', '系统', 'observed · 跨 2 会话（R8）'],
        ['2026-11-20 10:05', '你', '确认（R9）']] },
    { id: 'm2', title: 'stale 只降权 0.4，不排除', scope: '个人域 · personal/principles', origin: 'G1 你说过',
      layer: 'L1 索引', tokens: 38, cites: 5, state: 'confirmed', asOf: '2026-09-20', observed: '2026-09-20',
      why: '你确认过：排除会让自己搜不到',
      events: [['2026-09-20 08:40', '你', 'G1 录入原则'],
        ['2026-10-11 10:00', '你', '确认（R9）']] },
    { id: 'm6', title: '锚点只回答「文件变过没有」', scope: '工作域 · work/sidecar', origin: 'G3 agent 总结',
      layer: 'L2 详情', tokens: 44, cites: 1, state: 'stale', asOf: '2026-08-01', observed: '2026-08-01',
      why: '91 天未引用，降权 0.4 仍可检索（R13/R14）',
      events: [['2026-08-01 11:00', 'agent', 'G3 写入（带 anchor）'],
        ['2026-11-01 00:00', '系统', 'stale · 90 天未引用（R13）']] },
    { id: 'm7', title: '发版前先跑一次 clean 构建', scope: '个人域 · personal/principles', origin: 'G1 你说过',
      layer: 'L0 常驻', tokens: 55, cites: 0, state: 'confirmed', asOf: '2026-10-30', observed: '2026-10-30',
      why: '30 天 0 引用：可能不该占置顶预算（R29）',
      events: [['2026-10-30 19:20', '你', 'G1 录入并置顶'],
        ['2026-11-27 00:00', '系统', '30 天 0 引用 · 提议移出置顶']] }
  ];

  S.misses = {
    x1: { id: 'x1', query: '为什么不能多存一点', count: 4, sessions: 3, days: 9, state: 'should-fill', expired: true },
    x2: { id: 'x2', query: '记忆库怎么回滚版本', count: 2, sessions: 2, days: 3, state: 'verifying', expired: false }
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
    { id: 'r1', src: '置顶零引用', title: '「发版前先跑一次 clean 构建」', save: 55,
      impact: '省 55 tokens/请求 · 每千次 ≈ 5.5 万', cost: '不做：每请求继续付 55', actTxt: '移出置顶', done: false },
    { id: 'r2', src: '锚点失效', title: '2 条引用的符号已改名', save: 0,
      impact: '影响 2 条 · 迁待复核，不省 token', cost: '不做：模型可能照旧符号做事', actTxt: '迁移到待复核', done: false },
    { id: 'r3', src: '未命中超期', title: '1 条未命中超 7 天未达 3 次', save: 0,
      impact: '保留计数 · 退回待补库', cost: '不做：补库清单一直压着', actTxt: '退回待补库', done: false }
  ];

  /* ---------- 小工具 ---------- */
  MO.esc = function (v) {
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  MO.pad = function (n) { return (n < 10 ? '0' : '') + n; };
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
    hypothesis: ['待拍板', 'warn'], observed: ['待拍板', 'warn'], reinforced: ['已强化', 'ok'],
    confirmed: ['已确认', 'ok'], rejected: ['已驳回', 'danger'], stale: ['待复核', 'mute'],
    archived: ['已归档', 'mute']
  };
  MO.flag = function (st) {
    var m = STATE_CN[st] || STATE_CN.hypothesis;
    return '<span class="flag flag-' + m[1] + '">' + m[0] + '</span>';
  };

  /* 判定句是 T0：唯一最大字号，且必须 ≤20 字（lint 对字面量做机检，sim 对渲染结果再做一次） */
  MO.lede = function (t) { return '<h1 class="t0">' + MO.esc(t) + '</h1>'; };

  MO.facts = function (list) {
    return '<div class="facts">' + list.map(function (f) {
      return '<span class="fact"><span class="factk">' + MO.esc(f[0]) + '</span><span class="factv">' + MO.esc(f[1]) + '</span></span>';
    }).join('') + '</div>';
  };

  MO.acts = function (list) {
    return '<div class="acts">' + list.map(function (a) {
      var cls = a.ink ? 'btn-ink' : (a.ghost ? 'btn-ghost' : 'btn');
      return '<button class="' + cls + '" data-act="' + a.act + '" data-id="' + (a.id || '') + '">' +
        MO.esc(a.label) + '</button>';
    }).join('') + '</div>';
  };

  MO.caseHtml = function (c, i, n) {
    var head = '<div class="casehead">' +
      '<span class="caseidx num">' + MO.pad(i + 1) + ' / ' + MO.pad(n) + '</span>' +
      '<span class="casetag">' + MO.esc(c.tag) + '</span></div>';
    var sub = c.sub ? '<p class="sub">' + MO.esc(c.sub) + '</p>' : '';
    var why = c.why ? '<p class="why">凭什么：' + MO.esc(c.why) + '</p>' : '';
    var body = MO.lede(c.verdict) + sub + why + (c.facts ? MO.facts(c.facts) : '') +
      (c.extra || '') + (c.acts ? MO.acts(c.acts) : '');
    var ev = '';
    if (c.events && c.events.length) {
      ev = '<details class="caseev"><summary>证据链 · ' + c.events.length +
        ' 条（只追加，不可编辑）</summary><ol class="timeline">' +
        c.events.map(function (e) {
          return '<li class="event"><span class="eventat num">' + MO.esc(e[0]) + '</span>' +
            '<span class="eventwho">' + MO.esc(e[1]) + '</span>' +
            '<span class="eventwhat">' + MO.esc(e[2]) + '</span></li>';
        }).join('') + '</ol></details>';
    }
    return '<article class="case" data-tone="' + (c.tone || '') + '">' + head + body + ev + '</article>';
  };

  MO.errorCase = function () {
    return [{
      id: 'err', tone: 'danger', tag: 'io · 桥不通',
      verdict: '读不到，先别下判断',
      sub: 'skill 服务没起来，顶条读数是 —。四个透镜保留。',
      why: '读不到 ≠ 没有（R28）：不拿 171 冒充全部，也不把清单清空。',
      acts: [{ label: '重试', act: 'retry', ink: true }]
    }];
  };

  MO.casesFor = function (lens) {
    if (S.phase === 'error') return MO.errorCase();
    if (lens === 'todo') return MO.todoCases(S);
    if (lens === 'memory') return MO.memoryCases(S);
    if (lens === 'health') return MO.healthCases(S);
    return MO.todayCases(S);
  };

  /* ---------- 渲染 ---------- */
  MO.render = function () {
    var state = MO.state;
    var cases = MO.casesFor(state.lens);
    if (state.i > cases.length - 1) state.i = 0;
    var total = cases.length;
    var cur = cases[state.i];

    document.getElementById('deck').innerHTML = MO.caseHtml(cur, state.i, total);
    document.getElementById('pos').textContent = MO.pad(state.i + 1) + ' / ' + MO.pad(total);

    var cost = MO.resident();
    if (state.phase === 'error') cost = '—';
    if (state.phase === 'empty') cost = S.frame;
    document.getElementById('costNum').textContent = String(cost);

    var band = MO.pinnedTokens();
    document.getElementById('bandState').textContent = state.phase === 'loading'
      ? '刷新中 · 保留上次读数'
      : (state.phase === 'error'
        ? '— 读不到'
        : (state.phase === 'empty' ? '空库 · 只剩框架 ' + S.frame : '其中 ' + MO.pinnedTokens() + ' 当前可关'));

    ['today', 'todo', 'memory', 'health'].forEach(function (k) {
      var t = document.getElementById('lens-' + k);
      if (t) t.setAttribute('aria-selected', String(k === state.lens));
    });
    document.getElementById('deck').setAttribute('aria-labelledby', 'lens-' + state.lens);

    var prev = document.getElementById('prevBtn');
    var next = document.getElementById('nextBtn');
    prev.disabled = state.i === 0;
    next.disabled = state.i === total - 1;
    prev.setAttribute('aria-disabled', String(state.i === 0));
    next.setAttribute('aria-disabled', String(state.i === total - 1));

    MO.renderReceipt();
  };

  /* ---------- 回执 ---------- */
  MO.say = function (text, opts) {
    opts = opts || {};
    S.receipt = { text: text, undo: opts.undo || null, retry: !!opts.retry };
    MO.renderReceipt();
    var live = document.getElementById('live');
    if (live) live.textContent = text;
    var bar = document.getElementById('receipt');
    if (bar) { bar.tabIndex = -1; bar.focus(); }
  };

  MO.renderReceipt = function () {
    var bar = document.getElementById('receipt');
    var r = S.receipt;
    if (!bar) return;
    if (!r) { bar.hidden = true; return; }
    bar.hidden = false;
    document.getElementById('receiptText').textContent = r.text;
    document.getElementById('receiptUndo').hidden = !r.undo;
    document.getElementById('receiptClose').hidden = false;
    document.getElementById('receiptClose').textContent = r.retry ? '关闭' : '关闭';
  };

  MO.undo = function () {
    var u = S.receipt && S.receipt.undo;
    if (!u) return;
    if (u.name === 'state') {
      var e = MO.find(u.id);
      if (e) e.state = u.prev;
    }
    if (u.name === 'pin') S.pins.push(u.pin);
    if (u.name === 'miss') S.misses[u.id].expired = true;
    if (u.name === 'rhythm') {
      S.rhythm.forEach(function (r) { if (r.id === u.id) r.done = false; });
    }
    MO.render();
    MO.say('已撤销 · 回到上一步');
  };

  /* ---------- 动作 ---------- */
  MO.act = function (name, id) {
    var e = MO.find(id);
    if (name === 'prev') { S.i = Math.max(0, S.i - 1); MO.render(); MO.focusDeck(); return; }
    if (name === 'next') {
      var total = MO.casesFor(S.lens).length;
      S.i = Math.min(total - 1, S.i + 1);
      MO.render();
      MO.focusDeck();
      return;
    }
    if (name === 'advise') {
      MO.say('INBOX 五列只在 core 改，界面不提供第二处可编辑列表（R20 / R33）');
      return;
    }
    if (name === 'goto') { S.lens = id; S.i = 0; MO.render(); return; }
    if (name === 'retry') {
      S.phase = 'ok';
      document.getElementById('phaseSel').value = 'ok';
      MO.render();
      MO.say('已重试 · 读数恢复');
      return;
    }
    if (name === 'back-grid') { S.i = 0; MO.render(); return; }
    if (name === 'confirm' && e) {
      var prev = e.state;
      e.state = 'confirmed';
      MO.render();
      MO.say('已确认「' + e.title + '」· 可撤销', { undo: { name: 'state', id: e.id, prev: prev } });
      return;
    }
    if (name === 'reject' && e) {
      var prev2 = e.state;
      e.state = 'rejected';
      MO.render();
      MO.say('已驳回「' + e.title + '」· 30 天静默（R11）', { undo: { name: 'state', id: e.id, prev: prev2 } });
      return;
    }
    if (name === 'classify' && e) {
      e.scope = '工作域 · work/sidecar';
      MO.render();
      MO.say('已归到 work/sidecar · 同时进节律（R32）');
      return;
    }
    if (name === 'expire' && S.misses[id]) {
      S.misses[id].expired = false;
      MO.render();
      MO.say('已退回待补库 · 计数保留（R34）', { undo: { name: 'miss', id: id } });
      return;
    }
    if (name === 'dismiss' && S.misses[id]) {
      S.misses[id].dismissed = true;
      S.misses[id].expired = false;
      MO.render();
      MO.say('已标记「不需要」· 30 天静默，不删计数（R34）');
      return;
    }
    if (name === 'pin-off') {
      var pin = null;
      S.pins = S.pins.filter(function (p) { if (p.id === id) { pin = p; return false; } return true; });
      MO.render();
      MO.renderLedger();
      MO.say('已关闭置顶「' + (pin ? pin.title : id) + '」· 顶条同步下降', { undo: { name: 'pin', pin: pin } });
      return;
    }
    if (name === 'arm') {
      S.rhythm.forEach(function (r) { if (r.id === id) r.armed = true; });
      MO.render();
      MO.say('已武装 · 再按一次才写盘（apply 需二次确认，R26）');
      return;
    }
    if (name === 'disarm') {
      S.rhythm.forEach(function (r) { if (r.id === id) r.armed = false; });
      MO.render();
      MO.say('已取消 · 什么都没写');
      return;
    }
    if (name === 'rhythm') {
      if (id === 'r1') { S.pins = S.pins.filter(function (p) { return p.id !== 'm7'; }); }
      if (id === 'r3') { S.misses.x1.expired = false; }
      S.rhythm.forEach(function (r) { if (r.id === id) { r.done = true; r.armed = false; } });
      MO.render();
      MO.say('已执行 · 写一条事件（apply:true，R26）', { undo: { name: 'rhythm', id: id } });
      return;
    }
  };

  MO.focusDeck = function () {
    var d = document.getElementById('deck');
    if (d) d.focus({ preventScroll: true });
  };

  /* ---------- 账单（整屏，不是抽屉） ---------- */
  MO.renderLedger = function () {
    var body = document.getElementById('ledgerBody');
    if (!body) return;
    var rows = [
      { k: '框架', v: S.frame, can: '不可关', note: '关掉就没有 skill 目录' },
      { k: 'skill descriptions', v: S.skills, can: '可减', note: '删 skill / 缩短描述才降' },
      { k: '置顶注入', v: MO.pinnedTokens(), can: '唯一可关', note: '预算 256，当前 ' + MO.pinnedTokens() }
    ].map(function (r) {
      return '<div class="lrow"><span class="lk">' + MO.esc(r.k) + '</span>' +
        '<span class="lv num">' + r.v + '</span>' +
        '<span class="lc">' + MO.esc(r.can) + '</span>' +
        '<span class="ln">' + MO.esc(r.note) + '</span></div>';
    }).join('');
    var pins = S.pins.map(function (p) {
      return '<div class="lrow lrow-pin"><span class="lk">' + MO.esc(p.title) + '</span>' +
        '<span class="lv num">' + p.tokens + '</span>' +
        '<span class="lc num">' + p.cites + ' 次 / 30 天</span>' +
        '<button class="btn" data-act="pin-off" data-id="' + p.id + '">关闭</button></div>';
    }).join('') || '<p class="why">没有置顶条目：常驻回落到底价 ' + (S.frame + S.skills) + '</p>';
    body.innerHTML = '<p class="why">三行之和 = 顶条常驻（A26）：' + S.frame + ' + ' + S.skills +
      ' + ' + MO.pinnedTokens() + ' = ' + MO.resident() + '</p>' +
      '<div class="ltable">' + rows + '</div>' +
      '<h3 class="lhead">置顶注入 · 逐条（行级唯一开关）</h3>' + pins;
    document.getElementById('ledgerTitle').textContent = '账本 · 每请求 ' + MO.resident();
  };

  MO.openLedger = function () {
    MO.renderLedger();
    document.getElementById('ledger').hidden = false;
    document.getElementById('scrim').hidden = false;
    document.getElementById('ledgerBtn').setAttribute('aria-expanded', 'true');
    document.getElementById('ledgerClose').focus();
  };
  MO.closeLedger = function () {
    document.getElementById('ledger').hidden = true;
    document.getElementById('scrim').hidden = true;
    document.getElementById('ledgerBtn').setAttribute('aria-expanded', 'false');
    document.getElementById('ledgerBtn').focus();
  };

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var sq = t.closest('[data-sq]');
    if (sq) {
      S.memSel = sq.getAttribute('data-sq');
      S.i = 1;
      MO.render();
      MO.focusDeck();
      return;
    }
    var face = t.closest('[data-face]');
    if (face) { S.face = face.getAttribute('data-face'); MO.render(); return; }
    var kind = t.closest('[data-kind]');
    if (kind) { S.kind = kind.getAttribute('data-kind'); MO.render(); return; }
    var act = t.closest('[data-act]');
    if (act) { MO.act(act.getAttribute('data-act'), act.getAttribute('data-id')); return; }
    var tab = t.closest('[role="tab"]');
    if (tab) {
      S.lens = tab.id.replace('lens-', '');
      S.i = 0;
      MO.render();
      MO.focusDeck();
    }
  });

  document.addEventListener('keydown', function (ev) {
    var tag = (ev.target && ev.target.tagName) ? ev.target.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var ledgerOpen = document.getElementById('ledger') && !document.getElementById('ledger').hidden;
    if (ev.key === 'Escape') {
      if (ledgerOpen) MO.closeLedger();
      return;
    }
    if (ledgerOpen) return;
    if (ev.key === 'ArrowRight') { MO.act('next', ''); }
    if (ev.key === 'ArrowLeft') { MO.act('prev', ''); }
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
      MO.say('已投递「' + fresh.text + '」· 可撤销 · 去待办看（R33）', { undo: null });
    }, 420);
  });

  function boot() {
    var sel = document.getElementById('phaseSel');
    if (sel) {
      sel.value = S.phase;
      sel.addEventListener('change', function () {
        S.phase = sel.value;
        S.i = 0;
        MO.render();
        if (S.phase === 'error') MO.say('读不到：skill 服务没起来（io）· 四个透镜保留，点重试');
        if (S.phase === 'loading') MO.say('刷新中：保留上一次读数，不把顶条清成 —（R28）');
      });
    }
    var lb = document.getElementById('ledgerBtn');
    if (lb) lb.addEventListener('click', MO.openLedger);
    var lc = document.getElementById('ledgerClose');
    if (lc) lc.addEventListener('click', MO.closeLedger);
    var sc = document.getElementById('scrim');
    if (sc) sc.addEventListener('click', MO.closeLedger);
    var rc = document.getElementById('receiptClose');
    if (rc) rc.addEventListener('click', function () { S.receipt = null; MO.renderReceipt(); });
    var ru = document.getElementById('receiptUndo');
    if (ru) ru.addEventListener('click', MO.undo);
    MO.render();
    if (S.phase === 'error') MO.say('读不到：skill 服务没起来（io）· 四个透镜保留，点重试');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();