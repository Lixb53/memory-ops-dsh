/*
 * 工作面「今天」：线索清单（每条都能落到一个真动作）+ 随手记。
 * 四态：载（保留上次读数 + 刷新中）/ 错（保留导航）/ 空（现在没有压着的事）/ 成（回执在 app.js）。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.todayState = function (phase) {
    if (phase === 'loading') {
      return '<div class="phasebar"><span class="spin" aria-hidden="true"></span>' +
        '<span>刷新中 · 保留上一次读数，不把顶条清成 —（R28）</span></div>';
    }
    if (phase === 'error') {
      return '<div class="phasebar phasebar-danger">' +
        '<span>读不到桥：skill 服务没起来（io）· 导航保留，回执条里点重试</span></div>';
    }
    if (phase === 'empty') return '';
    return '';
  };

  MO.clueRow = function (c) {
    var sel = MO.state.sel;
    if (c.miss) {
      var m = c.miss;
      return '<div class="row" role="listitem">' +
        '<button class="row-button" data-select="' + m.id + '" aria-current="' + (sel === m.id) + '">' +
        '<span class="rowtitle">' + MO.esc(m.query) + '</span>' +
        '<span class="rowmeta">未命中 · ' + m.count + ' 次询问 / ' + m.sessions + ' 个会话 · ' +
        m.days + ' 天未达 3 次命中</span>' +
        '<span class="cell num">' + m.count + '</span>' +
        '<span class="cell num">' + m.sessions + '</span>' +
        '<span class="cell"><span class="sig sig-danger">超期</span></span>' +
        '</button>' +
        '<div class="rowacts">' +
        '<button class="btn" data-act="expire" data-id="' + m.id + '">退回</button>' +
        '<button class="btn-ghost" data-act="dismiss" data-id="' + m.id + '">不需要</button>' +
        '</div>' +
        '</div>';
    }
    var e = c.entry;
    var acts = c.cls === '未归类'
      ? '<button class="btn" data-act="classify" data-id="' + e.id + '">归到 work/sidecar</button>'
      : '<button class="btn" data-act="confirm" data-id="' + e.id + '">确认</button>' +
        '<button class="btn-ghost" data-act="reject" data-id="' + e.id + '">驳回</button>';
    return '<div class="row" role="listitem">' +
      '<button class="row-button" data-select="' + e.id + '" aria-current="' + (sel === e.id) + '">' +
      '<span class="rowtitle">' + MO.esc(e.title) + '</span>' +
      '<span class="rowmeta">' + c.cls + ' · ' + MO.esc(e.scope) + ' · ' + MO.esc(e.origin) +
      ' · 证据 ' + e.events.length + ' 条</span>' +
      '<span class="cell num">' + e.tokens + '</span>' +
      '<span class="cell num">' + e.cites + '</span>' +
      '<span class="cell">' + MO.sig(e.state) + '</span>' +
      '</button>' +
      '<div class="rowacts">' + acts + '</div>' +
      '</div>';
  };

  MO.todayMain = function (state) {
    var clues = MO.todayClues();
    if (state.phase === 'empty' || clues.length === 0) {
      return '<div class="panehead"><span class="readlabel">今天 · 线索清单</span></div>' +
        '<div class="empty">' +
        '<p class="emptytitle">现在没有压着的事</p>' +
        '<p class="note">不是隐藏：待拍板 0 条、未归类 0 条、超期未验证 0 条。' +
        '下一步可以做的是「记一条」或去「库」里抽检一条。</p>' +
        '<div class="btnrow">' +
        '<button class="btn" data-go="memory">去库抽检</button>' +
        '<button class="btn-ghost" data-go="health">看本周节律</button>' +
        '</div></div>' +
        MO.renderCapture(state).main;
    }
    var rows = clues.map(MO.clueRow).join('');
    return MO.todayState(state.phase) +
      '<div class="panehead">' +
      '<span class="readlabel">今天 · 线索清单</span>' +
      '<span class="ledgerhint">没有动作的线索不进清单（v9 规矩保留）</span>' +
      '</div>' +
      '<div class="rows" role="list">' + rows + '</div>' +
      '<div class="secgap"></div>' +
      MO.renderCapture(state).main;
  };

  MO.todayAside = function (state) {
    var id = state.sel;
    var e = MO.find(id);
    var m = MO.state.misses[id];
    if (!e && m) {
      return '<div class="inspecthead">' +
        '<span class="readlabel">检视 · 未命中</span>' +
        '<h2 class="inspecttitle">' + MO.esc(m.query) + '</h2>' +
        '<span class="sig sig-danger">超期</span></div>' +
        '<p class="note">五态：observing → should-fill → drafting → verifying → verified。' +
        '当前停在 ' + MO.esc(m.state) + '，已 ' + m.days + ' 天未达 3 次命中（R21）。</p>' +
        '<div class="facts">' +
        '<span class="fact"><span class="factk">询问</span><span class="factv num">' + m.count + ' 次</span></span>' +
        '<span class="fact"><span class="factk">会话</span><span class="factv num">' + m.sessions + ' 个</span></span>' +
        '<span class="fact"><span class="factk">出口</span><span class="factv">退回 / 不需要（R34）</span></span>' +
        '</div>' +
        '<div class="btnrow">' +
        '<button class="btn-ink" data-act="expire" data-id="' + m.id + '">退回待补库</button>' +
        '<button class="btn-ghost" data-act="dismiss" data-id="' + m.id + '">不需要（30 天静默）</button>' +
        '</div>' +
        '<p class="note">退回保留 count / sessions，不删验证记录；「不需要」不删计数（R34）。</p>';
    }
    if (!e) return '<div class="inspecthead"><span class="readlabel">检视</span><p class="note">在左边选一条线索。</p></div>';
    var events = e.events.map(function (ev) {
      return '<li class="event"><span class="eventat num">' + MO.esc(ev[0]) + '</span>' +
        '<span class="eventwho">' + MO.esc(ev[1]) + '</span>' +
        '<span class="eventwhat">' + MO.esc(ev[2]) + '</span></li>';
    }).join('');
    var acts = e.state === 'hypothesis' || e.state === 'observed'
      ? '<button class="btn-ink" data-act="confirm" data-id="' + e.id + '">确认这条</button>' +
        '<button class="btn-ghost" data-act="reject" data-id="' + e.id + '">驳回（30 天静默）</button>'
      : '<button class="btn" data-act="confirm" data-id="' + e.id + '">再确认一次</button>';
    return '<div class="inspecthead">' +
      '<span class="readlabel">检视 · 条目</span>' +
      '<h2 class="inspecttitle">' + MO.esc(e.title) + '</h2>' +
      MO.sig(e.state) + '</div>' +
      '<p class="note">凭什么：' + MO.esc(e.why) + '</p>' +
      '<div class="facts">' +
      '<span class="fact"><span class="factk">来源</span><span class="factv">' + MO.esc(e.origin) + '</span></span>' +
      '<span class="fact"><span class="factk">证据</span><span class="factv num">' + e.events.length + ' 条</span></span>' +
      '<span class="fact"><span class="factk">引用</span><span class="factv num">' + e.cites + ' 次</span></span>' +
      '<span class="fact"><span class="factk">复核</span><span class="factv num">' + MO.esc(e.observed) + '</span></span>' +
      '</div>' +
      '<ol class="timeline">' + events + '</ol>' +
      '<div class="btnrow">' + acts + '</div>';
  };

  MO.renderToday = function (state) {
    return { main: MO.todayMain(state), aside: MO.todayAside(state) };
  };
})();