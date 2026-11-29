/*
 * 透镜 3「库」：7 格阵（内容 / 成本 / 召回三面只换格内读数），选中一格进入证据案卷。
 * 空态给可见性三条原因 + 改正动作（R31）。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.memoryState = function (phase) {
    if (phase === 'loading') return '刷新中 · 格阵沿用上次读数，不闪空';
    if (phase === 'error') return '读不到 snapshot（io）';
    if (phase === 'empty') return '空';
    return '';
  };

  MO.faceChips = function (state) {
    var faces = [['content', '内容'], ['cost', '成本'], ['recall', '召回']];
    return '<div class="kindrow" role="group" aria-label="库的三面">' +
      faces.map(function (f) {
        return '<button type="button" class="kindbtn" data-face="' + f[0] + '" aria-pressed="' +
          (state.face === f[0]) + '">' + f[1] + '</button>';
      }).join('') + '</div>';
  };

  MO.gridSquare = function (e, face) {
    var mid;
    if (face === 'cost') {
      mid = '<span class="sqn num">' + e.tokens + '</span><span class="sqk">' + MO.esc(e.layer) + '</span>';
    } else {
      mid = '<span class="sqn num">' + e.tokens + '</span><span class="sqc num">' + e.cites + ' 次</span>';
    }
    return '<div class="sqwrap" role="listitem">' +
      '<button class="row-button sq" data-sq="' + e.id + '" aria-label="' + MO.esc(e.title) + '，' + e.tokens + ' tokens">' +
      '<span class="sqtitle">' + MO.esc(e.title) + '</span>' + mid + MO.flag(e.state) +
      '</button></div>';
  };

  MO.recallRow = function (r) {
    return '<div class="rrow">' +
      '<span class="rq">' + MO.esc(r.query) + '</span>' +
      '<span class="rn num">命中 ' + r.hits + '</span>' +
      '<span class="rn num">注入 ' + r.injected + '</span>' +
      '<span class="rn num">cited ' + r.cited + ' / human ' + r.human + ' / unobs ' + r.unobserved + '</span>' +
      '<span class="rt num">' + MO.esc(r.t) + '</span></div>';
  };

  MO.whyCase = function () {
    return {
      id: 'why', tone: 'warn', tag: '库 · 空 · R31',
      verdict: '看不到，先查三种原因',
      sub: '判据顺序：分支 > 父子 > 未归类。禁止只显示「没有记忆」。',
      extra: '<div class="whyrows">' +
        '<div class="whyrow"><span class="whykk num">1</span><span class="whyv">分支不匹配：条目在 work/sidecar，会话在 work/ledger（R17）</span>' +
        '<span class="whyacts"><button class="btn" data-act="advise" data-id="branch">在 work/ledger 下新建</button></span></div>' +
        '<div class="whyrow"><span class="whykk num">2</span><span class="whyv">父子未声明：work/ledger 没声明父项目（R19）</span>' +
        '<span class="whyacts"><button class="btn" data-act="advise" data-id="parent">声明 parent</button></span></div>' +
        '<div class="whyrow"><span class="whykk num">3</span><span class="whyv num">1 条没落分支目录，agent 看不看得见靠运气</span>' +
        '<span class="whyacts"><button class="btn" data-act="classify" data-id="m5">归到某分支</button></span></div>' +
        '</div>'
    };
  };

  MO.memoryCases = function (state) {
    if (state.phase === 'empty') return [MO.whyCase()];
    var list = [];
    if (state.face === 'recall') {
      list.push({
        id: 'recall', tag: '库 · 召回面（只读）', verdict: '召回台账：最近 3 次',
        sub: '注入量 ≠ 条目体积：按被截取的片段计 tokens（R28 同源）。',
        extra: '<div class="rrows">' + MO.state.recalls.map(MO.recallRow).join('') + '</div>' +
          MO.faceChips(state)
      });
    } else {
      list.push({
        id: 'grid', tag: '库 · ' + (state.face === 'cost' ? '成本面' : '内容面') + ' · 7 条',
        verdict: state.face === 'cost' ? '成本面：先看每请求' : '7 条，先选一条',
        sub: state.face === 'cost'
          ? '只有 L0 每请求付费；L1 / L2 标按需，不冒充主要成本数字（R29）。'
          : '格内：tokens / 30 天引用 / 状态。选中一格看证据链（R30）。',
        extra: MO.faceChips(state) + '<div class="grid" role="list" aria-label="七条记忆">' +
          MO.state.entries.map(function (e) { return MO.gridSquare(e, state.face); }).join('') + '</div>'
      });
    }
    var sel = MO.find(state.memSel);
    if (sel) {
      var c = MO.entryCase(sel, '证据链');
      c.tone = '';
      c.acts = [{ label: '返回格阵', act: 'back-grid' }].concat(c.acts || []);
      list.push(c);
    }
    return list;
  };

  MO.renderMemory = function (state) { return { main: '', aside: '', cases: MO.memoryCases(state) }; };
})();