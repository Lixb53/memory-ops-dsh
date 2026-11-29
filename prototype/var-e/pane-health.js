/* pane-health.js — 抽屉 05 · 库健康
 * 核心任务：决定这周砍哪一件（≤3 件，不凑数）。
 */
MO.renderHealth = function (state) {
  var head = '<h2 class="panehead">库健康</h2>' +
    '<p class="panenote">三率 + 节律候选 + 未命中。目标不是「都变绿」，是过期率逐月下降。</p>';

  if (state.phase === 'loading') {
    return head + MO.blockLoad('三率保留上次读数 · 不拿假数据凑数');
  }

  if (state.phase === 'error') {
    return head + MO.blockError(
      '三率算不出来，但不等于 0',
      '分母为 0 或桥不通时一律显示 —。示例：检查 skill 服务后重试；0 和「算不出来」是两件事。'
    );
  }

  if (state.phase === 'empty') {
    return head + MO.blockEmpty(
      '本周不用砍',
      '没有置顶零引用、没有锚点失效、没有超期未命中。空着就是好消息，不凑数。',
      '<button class="btn" data-act="goto" data-id="today">回今天</button>'
    );
  }

  var rates = [
    ['命中率', '62', '%', '8 条召回里 5 条被引用 · 30 天', '目标 > 60%'],
    ['确认率', '78', '%', '9 条判定里 7 条确认 · 30 天', '目标 > 70%'],
    ['过期率', '14', '%', '本月 1 条过期 ÷ 7 条在库', '目标：逐月下降']
  ].map(function (r) {
    return '<div class="rate"><span class="ratek">' + r[0] + '</span>' +
      '<span class="ratev num">' + r[1] + '<span class="rateden">' + r[2] + '</span></span>' +
      '<span class="rateden">' + r[3] + '</span>' +
      '<span class="rateden">' + r[4] + '</span></div>';
  }).join('');

  var rhythmRows = MO.state.rhythm.map(function (r) {
    var armed = MO.state.armed === r.id;
    var act;
    if (r.done) {
      act = '<span class="seal seal--ok">已执行</span>';
    } else if (armed) {
      act = '<button class="btn-ink" data-act="rhythm" data-id="' + r.id + '">再按一次确认</button>' +
        '<button class="btn-ghost" data-act="rhythm-cancel" data-id="' + r.id + '">取消</button>';
    } else {
      act = '<button class="btn" data-act="rhythm" data-id="' + r.id + '">' + MO.esc(r.act) + '</button>';
    }
    return '<div class="rhythmrow"><div>' +
      '<p class="rhythmk">' + MO.esc(r.src) + '</p>' +
      '<p class="rhythmtitle">' + MO.esc(r.title) + '</p>' +
      '<p class="rhythmnote">' + MO.esc(r.impact) + ' · ' + MO.esc(r.cost) + '</p>' +
      '</div><div class="rhythmacts">' + act + '</div></div>';
  }).join('');

  var cells = '';
  for (var i = 0; i < 12; i = i + 1) {
    cells = cells + '<span class="stampcell" data-on="' + (i % 3 === 1 ? '1' : '0') + '"></span>';
  }
  var legend = '<div class="legend">' +
    '<span class="stampgrid" aria-hidden="true">' + cells + '</span>' +
    '<p class="legendnote">戳格 = 近 12 个月，一格一月，有引用填墨；' +
    '旁边的数字始终是近 30 天次数——图形不替代数字。' +
    '90 天没人盖章 → 待复核（降权 0.4，仍可检索）；134 天 → 进待你处理：撤架，或再留 90 天。</p></div>';

  var openMisses = MO.state.misses.filter(function (m) { return m.state !== 'dismissed'; });
  var missRows = openMisses.map(MO.missRow).join('');
  var missSection = '<div class="sectionhead"><h3 class="sectiontitle">未命中 · 待补库</h3>' +
    '<span class="sectioncount"><span class="num">' + openMisses.length + '</span> 条</span></div>' +
    (missRows
      ? '<div class="sheet" role="list">' + missRows + '</div>'
      : '<p class="flatnote">没有积压的未命中。</p>');

  var ratesSection = '<div class="sectionhead"><h3 class="sectiontitle">三率</h3>' +
    '<span class="sectioncount">口径写死在 core，两端共用</span></div>' +
    '<div class="rates">' + rates + '</div>';

  var rhythmSection = '<div class="sectionhead"><h3 class="sectiontitle">节律候选</h3>' +
    '<span class="sectioncount"><span class="num">' + MO.state.rhythm.filter(function (r) { return !r.done; }).length +
    '</span> 件待做</span></div>' + rhythmRows + legend;

  return head + ratesSection + rhythmSection + missSection;
};