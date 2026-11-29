/*
 * 工作面「节律」：本周至多 3 件，每件带影响预估 + 一键动作 + 「不做」的代价。
 * 没有就写「这周不用管」，不凑数（R32）。动作走二次确认 → apply:true 落盘（R26）。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.healthState = function (phase) {
    if (phase === 'loading') {
      return '<div class="phasebar"><span class="spin" aria-hidden="true"></span>' +
        '<span>刷新中 · 三张候选用上次结果（R28）</span></div>';
    }
    if (phase === 'error') {
      return '<div class="phasebar phasebar-danger">' +
        '<span>读不到 rhythm（io）· 不拿假数据凑数，回执条可重试</span></div>';
    }
    if (phase === 'empty') return '';
    return '';
  };

  MO.rhythmRow = function (r) {
    var armed = r.armed;
    var acts = r.done
      ? '<span class="sig sig-ok">已执行</span>'
      : '<button class="btn" data-act="arm" data-id="' + r.id + '">' + MO.esc(r.actTxt) + '</button>' +
        (armed ? '<button class="btn-ink" data-act="rhythm" data-id="' + r.id + '">确认执行（apply）</button>' +
          '<button class="btn-ghost" data-act="disarm" data-id="' + r.id + '">算了</button>' : '');
    return '<div class="row" role="listitem">' +
      '<button class="row-button" data-select="' + r.id + '" aria-current="' + (MO.state.sel === r.id) + '">' +
      '<span class="rowtitle">' + MO.esc(r.title) + '</span>' +
      '<span class="rowmeta">' + MO.esc(r.src) + ' · 影响：' + MO.esc(r.impact) + ' · 不做：' + MO.esc(r.cost) + '</span>' +
      '<span class="cell num">' + r.save + '</span>' +
      '<span class="cell num">' + (r.done ? '已做' : '待做') + '</span>' +
      '<span class="cell">' + (r.done ? '<span class="sig sig-ok">已执行</span>' : '<span class="sig sig-warn">待确认</span>') + '</span>' +
      '</button>' +
      '<div class="rowacts">' + acts + '</div>' +
      '</div>';
  };

  MO.healthMain = function (state) {
    var open = MO.state.rhythm.filter(function (r) { return !r.done; });
    if (state.phase === 'empty' || open.length === 0) {
      return '<div class="panehead"><span class="readlabel">节律 · 本周</span></div>' +
        '<div class="empty"><p class="emptytitle">这周不用管</p>' +
        '<p class="note">没有到期退役、没有锚点失效、没有积压超期。这里不凑数——' +
        '三源为空就是空，等下周再看。</p></div>';
    }
    return MO.healthState(state.phase) +
      '<div class="panehead"><span class="readlabel">节律 · 本周 ' + open.length + ' 件</span>' +
      '<span class="ledgerhint">每件都要有影响预估与「不做」的代价，否则不许上</span></div>' +
      '<div class="rows" role="list">' + MO.state.rhythm.map(MO.rhythmRow).join('') + '</div>' +
      '<p class="note">执行写一条事件（谁在何时做了哪一件），在证据链里可见（R30）；' +
      '默认 apply:false 只出计划，这里二次确认才落盘。</p>';
  };

  MO.healthAside = function (state) {
    var id = state.sel;
    var hit = null;
    MO.state.rhythm.forEach(function (r) { if (r.id === id) hit = r; });
    if (!hit) {
      return '<div class="inspecthead"><span class="readlabel">检视 · 影响</span>' +
        '<h2 class="inspecttitle">选一件看影响预估</h2></div>' +
        '<p class="note">影响预估与「不做」的代价必须同时给，否则那张卡会变成没人看的周报。</p>';
    }
    return '<div class="inspecthead"><span class="readlabel">检视 · 影响预估</span>' +
      '<h2 class="inspecttitle">' + MO.esc(hit.title) + '</h2>' +
      '<span class="sig sig-warn">' + MO.esc(hit.src) + '</span></div>' +
      '<div class="facts">' +
      '<span class="fact"><span class="factk">能省</span><span class="factv num">' + hit.save + ' tokens/请求</span></span>' +
      '<span class="fact"><span class="factk">影响</span><span class="factv">' + MO.esc(hit.impact) + '</span></span>' +
      '<span class="fact"><span class="factk">不做</span><span class="factv">' + MO.esc(hit.cost) + '</span></span>' +
      '</div>' +
      '<p class="note">一键动作不直接落盘：先出计划，二次确认后 apply:true；' +
      '拆节永远只建议（R26）。</p>' +
      '<div class="btnrow">' +
      (hit.done ? '<span class="sig sig-ok">已执行</span>' :
        '<button class="btn-ink" data-act="arm" data-id="' + hit.id + '">' + MO.esc(hit.actTxt) + '</button>') +
      '</div>' +
      (hit.armed ? '<p class="note">已武装：再点中栏的「确认执行」才写盘。</p>' : '');
  };

  MO.renderHealth = function (state) {
    return { main: MO.healthMain(state), aside: MO.healthAside(state) };
  };
})();