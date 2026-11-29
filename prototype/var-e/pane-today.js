/* pane-today.js — 抽屉 01 · 今天
 * 核心任务：决定先处理哪一条。四态入口见 state.phase。
 */
MO.renderToday = function (state) {
  var head = '<h2 class="panehead">今天</h2>' +
    '<p class="panenote">抽屉里 7 张卡，3 张要你动手。点一张取出，翻到背面看凭什么。</p>';

  if (state.phase === 'loading') {
    return head + MO.blockLoad('保留上次读数 457 · 卡片不清空');
  }

  if (state.phase === 'error') {
    return head + MO.blockError('读不到，先别下判断', MO.RETRY_NOTE);
  }

  if (state.phase === 'empty') {
    return head + MO.blockEmpty(
      '抽屉空着',
      '没有压着的事：常驻读数只剩框架 171。去记一条，或等下一次召回。',
      '<button class="btn-ink" data-act="goto" data-id="capture">去记一条</button>' +
        '<button class="btn" data-act="goto" data-id="health">看库健康</button>'
    );
  }

  var list = MO.todayList();
  var rows = list.map(MO.slip).join('');
  var section = '<div class="sectionhead"><h3 class="sectiontitle">要你动手的卡</h3>' +
    '<span class="sectioncount"><span class="num">' + list.length + '</span> 张</span></div>';

  return head + section + '<div class="sheet" role="list">' + rows + '</div>';
};