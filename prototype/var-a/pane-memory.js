/*
 * 工作面「库」：三面（内容 / 成本 / 召回）只换列集与排序，列表密度不变。
 * 空态必须给可见性解释（R31 三条原因 + 改正动作），不许只显示「没有记忆」。
 * 检视栏 = 证据链（R30）：来源 / 证据 / 引用计数 / 复核时间，缺一显示「未取证」。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.memoryState = function (phase) {
    if (phase === 'loading') {
      return '<div class="phasebar"><span class="spin" aria-hidden="true"></span>' +
        '<span>刷新中 · 列表沿用上次读数，不闪空（R28）</span></div>';
    }
    if (phase === 'error') {
      return '<div class="phasebar phasebar-danger">' +
        '<span>读不到 snapshot（io）· 检索框保留，回执条可重试</span></div>';
    }
    if (phase === 'empty') return '';
    return '';
  };

  MO.faceNav = function (state) {
    var faces = [['content', '内容面'], ['cost', '成本面'], ['recall', '召回面']];
    return '<div class="facenav" role="group" aria-label="库的三面">' +
      faces.map(function (f) {
        return '<button class="btn' + (state.face === f[0] ? ' btn-ink' : '') +
          '" data-face="' + f[0] + '" aria-pressed="' + (state.face === f[0]) + '">' + f[1] + '</button>';
      }).join('') +
      '</div><span class="ledgerhint">只换列集与排序 · 行高与密度不变</span>';
  };

  MO.colhead = function (face) {
    var rest = face === 'recall'
      ? ['命中', '注入', 't']
      : (face === 'cost' ? ['tokens', '层', '可关'] : ['tokens', '引用', '状态']);
    return '<div class="colhead" aria-hidden="true">' +
      '<span class="ch chmain">' + (face === 'recall' ? 'query' : '条目') + '</span>' +
      '<span class="ch">' + rest[0] + '</span>' +
      '<span class="ch">' + rest[1] + '</span>' +
      '<span class="ch">' + rest[2] + '</span>' +
      '<span class="ch chempty"></span>' +
      '</div>';
  };

  MO.memRow = function (e, face) {
    var cells;
    if (face === 'cost') {
      cells = '<span class="cell num">' + e.tokens + '</span>' +
        '<span class="cell">' + MO.esc(e.layer) + '</span>' +
        '<span class="cell">' + (e.layer === 'L0 常驻' ? '<span class="sig sig-warn">可关</span>' : '<span class="sig sig-flat">按需</span>') + '</span>';
    } else {
      cells = '<span class="cell num">' + e.tokens + '</span>' +
        '<span class="cell num">' + e.cites + '</span>' +
        '<span class="cell">' + MO.sig(e.state) + '</span>';
    }
    return '<div class="row" role="listitem">' +
      '<button class="row-button" data-select="' + e.id + '" aria-current="' + (MO.state.sel === e.id) + '">' +
      '<span class="rowtitle">' + MO.esc(e.title) + '</span>' +
      '<span class="rowmeta">' + MO.esc(e.branch) + ' · ' + MO.esc(e.origin) +
      ' · asOf ' + MO.esc(e.asOf) + ' · 得知 ' + MO.esc(e.observed) + '</span>' +
      cells +
      '</button>' +
      '<div class="rowacts"><button class="btn-ghost" data-select="' + e.id + '">看证据链</button></div>' +
      '</div>';
  };

  MO.recallRow = function (r, i) {
    var adopt = 'cited ' + r.cited + ' / human ' + r.human + ' / unobserved ' + r.unobserved;
    return '<div class="row" role="listitem">' +
      '<button class="row-button" data-select="rc' + i + '" aria-current="' + (MO.state.sel === 'rc' + i) + '">' +
      '<span class="rowtitle">' + MO.esc(r.query) + '</span>' +
      '<span class="rowmeta">命中 ' + r.hits + ' 条 · 注入 ' + r.injected + ' tokens · ' + adopt +
      (r.filtered ? ' · 时间轴排除 ' + r.filtered + ' 条' : '') + '</span>' +
      '<span class="cell num">' + r.hits + '</span>' +
      '<span class="cell num">' + r.injected + '</span>' +
      '<span class="cell num">' + MO.esc(r.t) + '</span>' +
      '</button>' +
      '<div class="rowacts"><button class="btn-ghost" data-select="rc' + i + '">看明细</button></div>' +
      '</div>';
  };

  MO.whyPanel = function () {
    return '<div class="empty">' +
      '<p class="emptytitle">看不到不是「没有」——先判这条属于哪种原因（R31）</p>' +
      '<div class="whyrow"><span class="whyk">1 · 分支不匹配</span>' +
      '<span class="whyv">条目在 work/sidecar，会话在 work/ledger，互不为前缀（R17）</span>' +
      '<span class="whyacts"><button class="btn" data-act="advise" data-id="branch">在 work/ledger 下新建</button>' +
      '<button class="btn-ghost" data-act="advise" data-id="shared">移到 _shared</button></span></div>' +
      '<div class="whyrow"><span class="whyk">2 · 父子未声明</span>' +
      '<span class="whyv">条目属于 work/sidecar，work/ledger 没声明父项目（R19）</span>' +
      '<span class="whyacts"><button class="btn" data-act="advise" data-id="parent">声明 parent</button></span></div>' +
      '<div class="whyrow"><span class="whyk">3 · 未归类</span>' +
      '<span class="whyv num">1 条没有落分支目录，agent 看不看得见靠运气</span>' +
      '<span class="whyacts"><button class="btn" data-act="classify" data-id="m5">归到某分支</button></span></div>' +
      '<p class="note">判据按顺序：分支 > 父子 > 未归类。结构变更（_shared / parent）必须人确认后写。</p>' +
      '</div>';
  };

  MO.memoryMain = function (state) {
    if (state.phase === 'empty') {
      return '<div class="panehead"><span class="readlabel">库 · 空</span></div>' + MO.whyPanel();
    }
    var head = MO.memoryState(state.phase) +
      '<div class="panehead"><span class="readlabel">库 · 7 条 · 索引层 286 tokens</span>' +
      MO.faceNav(state) + '</div>';
    if (state.face === 'recall') {
      var recalls = MO.state.recalls.map(MO.recallRow).join('');
      return head + MO.colhead('recall') + '<div class="rows" role="list">' + recalls + '</div>' +
        '<p class="note">召回视图只读（除标采纳）。注入量 ≠ 条目体积：按被截取的片段计 tokens。</p>';
    }
    var rows = MO.state.entries.map(function (e) { return MO.memRow(e, state.face); }).join('');
    return head + MO.colhead(state.face) + '<div class="rows" role="list">' + rows + '</div>' +
      '<p class="note">' + (state.face === 'cost'
        ? '成本面只拆常驻前缀（R29）：L0 才每请求付费，L1/L2 标「按需」，不冒充主要成本数字。'
        : '内容面按人的阅读顺序：标题 → 作用域 → 状态。搜到 ≠ 用到，命中率只看 cite（R16）。') + '</p>';
  };

  MO.memoryAside = function (state) {
    if (state.phase === 'empty') {
      return '<div class="inspecthead"><span class="readlabel">检视 · 可见性</span>' +
        '<h2 class="inspecttitle">为什么这条看不到</h2></div>' +
        '<p class="note">三条原因已在中栏列出。改正动作里只有 _shared 与 parent 是结构变更，' +
        '前者受 R18 准入校验，后者必须人确认后写 index。</p>' +
        '<div class="facts"><span class="fact"><span class="factk">判据顺序</span><span class="factv">分支 > 父子 > 未归类</span></span></div>';
    }
    var e = MO.find(state.sel);
    if (!e) {
      if (String(state.sel).indexOf('rc') === 0) {
        var r = MO.state.recalls[Number(String(state.sel).slice(2))];
        if (r) {
          return '<div class="inspecthead"><span class="readlabel">检视 · 召回明细</span>' +
            '<h2 class="inspecttitle">' + MO.esc(r.query) + '</h2>' +
            '<span class="sig sig-flat">t ' + MO.esc(r.t) + '</span></div>' +
            '<div class="facts">' +
            '<span class="fact"><span class="factk">命中</span><span class="factv num">' + r.hits + ' 条</span></span>' +
            '<span class="fact"><span class="factk">注入</span><span class="factv num">' + r.injected + ' tokens</span></span>' +
            '<span class="fact"><span class="factk">采纳</span><span class="factv">cited / human / unobserved</span></span>' +
            (r.filtered ? '<span class="fact"><span class="factk">排除</span><span class="factv num">' + r.filtered + ' 条（asOf 未生效）</span></span>' : '') +
            '</div>' +
            '<p class="note">每条命中都带 reason（index / body / pinned / explicit）与 score；' +
            '未观测到采纳 ≠ 没用到（R37）。</p>' +
            '<div class="btnrow"><button class="btn" data-act="advise" data-id="adopt">标「用了它」</button>' +
            '<button class="btn-ghost" data-act="advise" data-id="adopt">标「没用」</button></div>';
        }
      }
      return '<div class="inspecthead"><span class="readlabel">检视</span><p class="note">在左边选一条看证据链。</p></div>';
    }
    var events = e.events.map(function (ev) {
      return '<li class="event"><span class="eventat num">' + MO.esc(ev[0]) + '</span>' +
        '<span class="eventwho">' + MO.esc(ev[1]) + '</span>' +
        '<span class="eventwhat">' + MO.esc(ev[2]) + '</span></li>';
    }).join('');
    return '<div class="inspecthead">' +
      '<span class="readlabel">检视 · 证据链（R30）</span>' +
      '<h2 class="inspecttitle">' + MO.esc(e.title) + '</h2>' +
      MO.sig(e.state) + '</div>' +
      '<p class="note">凭什么：' + MO.esc(e.why) + '</p>' +
      '<div class="facts">' +
      '<span class="fact"><span class="factk">来源</span><span class="factv">' + MO.esc(e.origin) + '</span></span>' +
      '<span class="fact"><span class="factk">证据</span><span class="factv num">' + e.events.length + ' 条</span></span>' +
      '<span class="fact"><span class="factk">引用 30 天</span><span class="factv num">' +
      (e.cites === 0 ? '未取证' : e.cites + ' 次') + '</span></span>' +
      '<span class="fact"><span class="factk">复核</span><span class="factv num">' +
      (e.state === 'stale' ? '未取证 · 91 天' : MO.esc(e.observed)) + '</span></span>' +
      '</div>' +
      '<ol class="timeline">' + events + '</ol>' +
      '<p class="note">时间线只追加、不可编辑；每条标「谁做的」（你 / agent / 系统）。</p>';
  };

  MO.renderMemory = function (state) {
    return { main: MO.memoryMain(state), aside: MO.memoryAside(state) };
  };
})();