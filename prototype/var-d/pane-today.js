/*
 * 透镜 1「今天」：一屏一件。线索按「先动手」排序，主操作在卡上。
 * 最后一屏是投递口（记一条），只投递不管理（R33）。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.todayState = function (phase) {
    if (phase === 'loading') return '刷新中 · 保留上次读数';
    if (phase === 'error') return '读不到（io）';
    if (phase === 'empty') return '空';
    return '';
  };

  MO.entryCase = function (e, tagPrefix) {
    var acts;
    if (e.state === 'hypothesis' || e.state === 'observed') {
      acts = [
        { label: '确认这条', act: 'confirm', id: e.id, ink: true },
        { label: '驳回 · 30 天静默', act: 'reject', id: e.id }
      ];
    } else {
      acts = [{ label: '再确认一次', act: 'confirm', id: e.id }];
    }
    return {
      id: e.id,
      tag: tagPrefix + ' · ' + e.scope,
      verdict: e.title,
      sub: e.origin + ' · ' + e.layer + ' · ' + e.tokens + ' tokens',
      why: e.why,
      facts: [
        ['来源', e.origin],
        ['证据', e.events.length + ' 条'],
        ['引用 30 天', e.cites === 0 ? '未取证' : e.cites + ' 次'],
        ['复核', e.state === 'stale' ? '未取证 · 91 天' : e.observed]
      ],
      acts: acts,
      events: e.events
    };
  };

  MO.todayCases = function (state) {
    if (state.phase === 'empty') {
      return [{
        id: 'empty', tag: '今天 · 空', verdict: '现在没有压着的事',
        sub: '待拍板 0 · 未归类 0 · 超期 0。不是隐藏，是真的没有。',
        acts: [
          { label: '去库抽检一条', act: 'goto', id: 'memory', ink: true },
          { label: '看本周节律', act: 'goto', id: 'health' }
        ]
      }];
    }
    var list = [];
    MO.state.todo.decide.forEach(function (id) {
      var e = MO.find(id);
      if (e) list.push(MO.entryCase(e, '待拍板'));
    });
    MO.state.entries.forEach(function (e) {
      if (e.scope === '未归类') list.push(MO.entryCase(e, '未归类'));
    });
    MO.state.todo.fill.forEach(function (id) {
      var m = MO.state.misses[id];
      if (m && m.expired && !m.dismissed) list.push(MO.missCase(m));
    });
    if (state.phase === 'loading' && list.length) {
      list[0].sub = (list[0].sub || '') + ' · ' + MO.todayState('loading');
    }
    list.push(MO.captureCase(state));
    return list;
  };

  MO.captureCase = function (state) {
    var kinds = ['想法', '计划', '问题', '待办', '决策'];
    var chips = kinds.map(function (k) {
      return '<button type="button" class="kindbtn" data-kind="' + k + '" aria-pressed="' +
        (state.kind === k) + '">' + k + '</button>';
    }).join('');
    return {
      id: 'cap',
      tag: '投递口 · 只投递不管理（R33）',
      verdict: '记一条，只投递',
      sub: '回车投递 · Shift+回车换行 · 你写的记 origin=G1',
      extra: '<form class="capture" id="capForm" novalidate>' +
        '<div class="kindrow" role="group" aria-label="记录类型（INBOX 五类型）">' + chips + '</div>' +
        '<label class="fieldlabel" for="capText">写一句（人写的记 G1，agent 只能写 G2–G4 且必须带 evidence）</label>' +
        '<textarea class="field" id="capText" rows="2" aria-label="随手记正文"></textarea>' +
        '<div class="acts">' +
        '<button type="submit" class="btn-ink" id="capSubmit">投递</button>' +
        '<span class="hint" id="capHint">投递后回执可撤销</span>' +
        '</div></form>'
    };
  };

  MO.renderToday = function (state) { return { main: '', aside: '', cases: MO.todayCases(state) }; };
})();