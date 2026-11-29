/*
 * 工作面「待办」：待拍板 → 流转中 → 待补库（人的动作在前）。
 * 空段不隐藏，给一句诚实解释；超期未验证给「退回 / 不需要」两个出口（R34）。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.todoState = function (phase) {
    if (phase === 'loading') {
      return '<div class="phasebar"><span class="spin" aria-hidden="true"></span>' +
        '<span>刷新中 · 三段沿用上次读数（R28）</span></div>';
    }
    if (phase === 'error') {
      return '<div class="phasebar phasebar-danger">' +
        '<span>读不到 inbox / misses（io）· 段结构保留，回执条可重试</span></div>';
    }
    if (phase === 'empty') return '<div class="phasebar"><span>三段都是空的，这是真的没有，不是隐藏。</span></div>';
    return '';
  };

  MO.entryRow = function (id, label) {
    var e = MO.find(id);
    if (!e) return '';
    return '<div class="row" role="listitem">' +
      '<button class="row-button" data-select="' + e.id + '" aria-current="' + (MO.state.sel === e.id) + '">' +
      '<span class="rowtitle">' + MO.esc(e.title) + '</span>' +
      '<span class="rowmeta">' + MO.esc(label) + ' · ' + MO.esc(e.scope) + ' · ' + MO.esc(e.origin) +
      ' · 复核 ' + MO.esc(e.observed) + '</span>' +
      '<span class="cell num">' + e.tokens + '</span>' +
      '<span class="cell num">' + e.cites + '</span>' +
      '<span class="cell">' + MO.sig(e.state) + '</span>' +
      '</button>' +
      '<div class="rowacts">' +
      '<button class="btn" data-act="confirm" data-id="' + e.id + '">确认</button>' +
      '<button class="btn-ghost" data-act="reject" data-id="' + e.id + '">驳回</button>' +
      '</div></div>';
  };

  MO.fillRow = function (id) {
    var m = MO.state.misses[id];
    if (!m || m.dismissed) return '';
    var badge = m.expired
      ? '<span class="sig sig-danger">超期未验证</span>'
      : '<span class="sig sig-warn">验证期 ' + (7 - m.days) + ' 天</span>';
    return '<div class="row" role="listitem">' +
      '<button class="row-button" data-select="' + m.id + '" aria-current="' + (MO.state.sel === m.id) + '">' +
      '<span class="rowtitle">' + MO.esc(m.query) + '</span>' +
      '<span class="rowmeta">未命中 · ' + MO.esc(m.state) + ' · ' + m.count + ' 次询问 / ' +
      m.sessions + ' 个会话 · ' + m.days + ' 天</span>' +
      '<span class="cell num">' + m.count + '</span>' +
      '<span class="cell num">' + m.sessions + '</span>' +
      '<span class="cell">' + badge + '</span>' +
      '</button>' +
      '<div class="rowacts">' +
      '<button class="btn" data-act="expire" data-id="' + m.id + '">退回</button>' +
      '<button class="btn-ghost" data-act="dismiss" data-id="' + m.id + '">不需要</button>' +
      '</div></div>';
  };

  MO.segEmpty = function (text) {
    return '<p class="note segnote">' + MO.esc(text) + '</p>';
  };

  MO.todoMain = function (state) {
    var s = MO.state;
    if (state.phase === 'empty') {
      return MO.todoState(state.phase) +
        '<div class="panehead"><span class="readlabel">待办 · 人的动作在前</span></div>' +
        MO.segEmpty('待拍板：这一段是空的。') +
        MO.segEmpty('流转中：这一段是空的。') +
        MO.segEmpty('待补库：这一段是空的——不是隐藏，是真的没有攒下来的未命中。');
    }
    var decide = s.todo.decide.map(function (id) { return MO.entryRow(id, '待拍板'); }).join('');
    var flow = s.todo.flow.map(function (f) {
      return '<div class="row" role="listitem">' +
        '<button class="row-button" data-select="' + f.id + '" aria-current="' + (MO.state.sel === f.id) + '">' +
        '<span class="rowtitle">' + MO.esc(f.text) + '</span>' +
        '<span class="rowmeta">INBOX · ' + MO.esc(f.kind) + ' · ' + MO.esc(f.state) + ' · ' + MO.esc(f.at) + '</span>' +
        '<span class="cell num">1</span>' +
        '<span class="cell num">1</span>' +
        '<span class="cell"><span class="sig sig-flat">流转中</span></span>' +
        '</button>' +
        '<div class="rowacts"><button class="btn-ghost" data-act="advise" data-id="flow">看 INBOX 行</button></div>' +
        '</div>';
    }).join('');
    var fillOpen = s.todo.fill.filter(function (id) {
      return s.misses[id] && !s.misses[id].dismissed;
    }).length;
    var fill = s.todo.fill.map(function (id) { return MO.fillRow(id); }).join('');
    return MO.todoState(state.phase) +
      '<div class="panehead"><span class="readlabel">待办 · 人的动作在前</span>' +
      '<span class="ledgerhint">待拍板 → 流转中 → 待补库</span></div>' +
      '<h3 class="subhead">待拍板 <span class="subnum num">' + s.todo.decide.length + '</span></h3>' +
      '<div class="rows" role="list">' + (decide || MO.segEmpty('这一段是空的：没有等你拍板的条目。')) + '</div>' +
      '<h3 class="subhead">流转中 <span class="subnum num">' + s.todo.flow.length + '</span></h3>' +
      '<div class="rows" role="list">' + (flow || MO.segEmpty('这一段是空的：没有正在流转的记录。')) + '</div>' +
      '<h3 class="subhead">待补库 <span class="subnum num">' + fillOpen + '</span></h3>' +
      '<div class="rows" role="list">' + (fill || MO.segEmpty('这一段是空的：没有积压的未命中。')) + '</div>' +
      '<p class="note">超期不等于错：退回保留 count / sessions；「不需要」30 天静默、不删计数（R34）。</p>';
  };

  MO.todoAside = function (state) {
    var id = state.sel;
    var flowItem = null;
    MO.state.todo.flow.forEach(function (f) { if (f.id === id) flowItem = f; });
    if (flowItem) {
      return '<div class="inspecthead"><span class="readlabel">检视 · INBOX 行</span>' +
        '<h2 class="inspecttitle">' + MO.esc(flowItem.text) + '</h2>' +
        '<span class="sig sig-flat">流转中</span></div>' +
        '<div class="facts">' +
        '<span class="fact"><span class="factk">五列</span><span class="factv">日期 · 类型 · 内容 · 状态 · 去向</span></span>' +
        '<span class="fact"><span class="factk">类型</span><span class="factv">' + MO.esc(flowItem.kind) + '</span></span>' +
        '<span class="fact"><span class="factk">状态</span><span class="factv">' + MO.esc(flowItem.state) + '</span></span>' +
        '<span class="fact"><span class="factk">录入</span><span class="factv">' + MO.esc(flowItem.at) + '</span></span>' +
        '</div>' +
        '<p class="note">五列顺序即契约（R20），界面不改列表结构；状态流转只走 core。' +
        '投递口只写 open，管理回工作台（R33）。</p>';
    }
    return MO.todayAside(state);
  };

  MO.renderTodo = function (state) {
    return { main: MO.todoMain(state), aside: MO.todoAside(state) };
  };
})();