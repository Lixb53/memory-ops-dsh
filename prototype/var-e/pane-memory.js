/* pane-memory.js — 抽屉 04 · 记忆
 * 核心任务：找到一条并判断值不值。三面只换列集与排序，密度不变。
 * 搜不到时给「三条可见性原因 + 改正动作」，不是一句「暂无数据」。
 */
MO.renderMemory = function (state) {
  var head = '<h2 class="panehead">记忆</h2>' +
    '<p class="panenote">检索是子串 + 词边界，无向量库。三面只换列集与排序，密度不变。</p>';

  var form = '<form class="searchform" id="memForm" role="search">' +
    '<input class="searchinput" id="memSearch" type="search" aria-label="按关键词检索记忆" ' +
    'value="' + MO.esc(state.query) + '" placeholder="子串匹配，例如「发版 回滚」">' +
    '<button class="btn" type="submit">检索</button></form>';

  if (state.phase === 'loading') {
    return head + form + MO.blockLoad('列表不清空 · 检索框可用');
  }

  if (state.phase === 'error') {
    return head + form + MO.blockError('检索读不到，别当没有', MO.RETRY_NOTE);
  }

  var faces = [['content', '内容面'], ['cost', '成本面'], ['recall', '召回面']].map(function (f) {
    return '<button type="button" class="faceswitch-btn" data-face="' + f[0] + '" aria-pressed="' +
      (state.memFace === f[0] ? 'true' : 'false') + '">' + f[1] + '</button>';
  }).join('');
  var facesHTML = '<div class="faceswitch" role="group" aria-label="列集">' + faces + '</div>';

  var q = state.query.trim().toLowerCase();
  var list = MO.state.entries.filter(function (e) {
    if (!q) { return true; }
    return (e.title + ' ' + e.scope + ' ' + e.origin + ' ' + e.layer).toLowerCase().indexOf(q) >= 0;
  });

  if (state.memFace === 'cost') {
    list.sort(function (a, b) { return b.tokens - a.tokens; });
  } else if (state.memFace === 'recall') {
    list.sort(function (a, b) { return b.cites - a.cites; });
  }

  if (state.phase === 'empty' || list.length === 0) {
    return head + form + facesHTML + MO.blockEmpty(
      '这一条搜不到，但不是没有',
      '三种原因：① 没落分支（未归类 → 不进索引）② 只在 L2 详情层（命中才读）③ stale 降权 0.4，排序靠后。' +
        '改法：把它归到某一域，或加进置顶。',
      '<button class="btn" data-act="goto" data-id="todo">去看补库清单</button>' +
        '<button class="btn-ghost" data-act="goto" data-id="health">看召回记录</button>'
    );
  }

  var rows = list.map(MO.slip).join('');
  var section = '<div class="sectionhead"><h3 class="sectiontitle">' +
    (q ? '检索「' + MO.esc(state.query) + '」' : '全部条目') + '</h3>' +
    '<span class="sectioncount"><span class="num">' + list.length + '</span> 条</span></div>';

  return head + form + facesHTML + section + '<div class="sheet" role="list">' + rows + '</div>';
};