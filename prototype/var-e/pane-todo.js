/* pane-todo.js — 抽屉 03 · 待办
 * 核心任务：清掉压着的。三段：待拍板 → 流转中 → 待补库。
 */
MO.renderTodo = function (state) {
  var head = '<h2 class="panehead">待办</h2>' +
    '<p class="panenote">三段：待拍板 / 流转中 / 待补库。一段一段清；不清，就一直是三段。</p>';

  if (state.phase === 'loading') {
    return head + MO.blockLoad('三段沿用上次读数 · 不闪空');
  }

  if (state.phase === 'error') {
    return head + MO.blockError('读不到，三段保留', MO.RETRY_NOTE);
  }

  if (state.phase === 'empty') {
    return head + MO.blockEmpty(
      '三段都空着',
      '没有待拍板、没有流转中、没有待补库。这就是「清完了」的样子。',
      '<button class="btn-ink" data-act="goto" data-id="today">回今天</button>'
    );
  }

  var decide = MO.state.decide.map(MO.find).filter(Boolean);
  var decideRows = decide.map(MO.slip).join('');
  var flowRows = MO.state.flow.map(MO.flowRow).join('');
  var openMisses = MO.state.misses.filter(function (m) { return m.state !== 'dismissed'; });
  var missRows = openMisses.map(MO.missRow).join('');

  var s1 = '<div class="sectionhead"><h3 class="sectiontitle">待拍板</h3>' +
    '<span class="sectioncount"><span class="num">' + decide.length + '</span> 条</span></div>' +
    (decideRows
      ? '<div class="sheet" role="list">' + decideRows + '</div>'
      : '<p class="flatnote">这一段空了：推断条目都已确认或驳回。</p>');

  var s2 = '<div class="sectionhead"><h3 class="sectiontitle">流转中</h3>' +
    '<span class="sectioncount"><span class="num">' + MO.state.flow.length + '</span> 条</span></div>' +
    (flowRows
      ? '<div class="sheet" role="list">' + flowRows + '</div>'
      : '<p class="flatnote">没有 open → todo 的行。投一条新的就会出现在这里。</p>');

  var s3 = '<div class="sectionhead"><h3 class="sectiontitle">待补库</h3>' +
    '<span class="sectioncount"><span class="num">' + openMisses.length + '</span> 条</span></div>' +
    (missRows
      ? '<div class="sheet" role="list">' + missRows + '</div>'
      : '<p class="flatnote">没有未命中的检索。命中率 62%，未命中都还不到 3 次。</p>');

  return head + s1 + s2 + s3;
};