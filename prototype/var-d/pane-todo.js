/*
 * 透镜 2「待办」：待拍板 → 流转中 → 待补库，仍是一屏一件。
 * 超期未验证给两个出口：退回 / 不需要（R34）。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.todoState = function (phase) {
    if (phase === 'loading') return '刷新中 · 三段沿用上次读数';
    if (phase === 'error') return '读不到 inbox / misses（io）';
    if (phase === 'empty') return '三段都是空的';
    return '';
  };

  MO.missCase = function (m) {
    var verdict = m.expired ? '问了 3 个会话，没人补' : '回滚版本，还没人补库';
    return {
      id: m.id,
      tone: m.expired ? 'warn' : '',
      tag: '未命中 · ' + m.state + (m.expired ? ' · 超期' : ''),
      verdict: verdict,
      sub: m.query,
      why: '验证期 7 天未达 3 次命中（R21），必须有出口（R34）。',
      facts: [
        ['询问', m.count + ' 次'],
        ['会话', m.sessions + ' 个'],
        ['已过', m.days + ' 天'],
        ['出口', '退回 / 不需要']
      ],
      acts: [
        { label: '退回待补库', act: 'expire', id: m.id, ink: true },
        { label: '不需要 · 30 天静默', act: 'dismiss', id: m.id }
      ]
    };
  };

  MO.flowCase = function (f) {
    return {
      id: f.id,
      tag: '流转中 · INBOX',
      verdict: f.text,
      sub: f.kind + ' · ' + f.state + ' · ' + f.at,
      why: '投递口只写 open，状态流转回工作台（R20 / R33）。',
      facts: [
        ['五列', '日期·类型·内容·状态·去向'],
        ['类型', f.kind],
        ['状态', f.state],
        ['去向', 'index.md']
      ],
      acts: [{ label: '看 INBOX 行', act: 'advise', id: 'flow' }]
    };
  };

  MO.todoCases = function (state) {
    if (state.phase === 'empty') {
      return [{
        id: 'empty', tag: '待办 · 空', verdict: '三段都空，是真的空',
        sub: '待拍板 0 · 流转中 0 · 待补库 0。空段不隐藏，给的是这句话。',
        acts: [{ label: '去库抽检', act: 'goto', id: 'memory', ink: true }]
      }];
    }
    var list = [];
    MO.state.todo.decide.forEach(function (id) {
      var e = MO.find(id);
      if (e) list.push(MO.entryCase(e, '待拍板'));
    });
    MO.state.todo.flow.forEach(function (f) { list.push(MO.flowCase(f)); });
    MO.state.todo.fill.forEach(function (id) {
      var m = MO.state.misses[id];
      if (m && !m.dismissed) list.push(MO.missCase(m));
    });
    if (state.phase === 'loading') {
      list[0] = Object.assign({}, list[0], { sub: (list[0].sub || '') + ' · ' + MO.todoState('loading') });
    }
    return list;
  };

  MO.renderTodo = function (state) { return { main: '', aside: '', cases: MO.todoCases(state) }; };
})();