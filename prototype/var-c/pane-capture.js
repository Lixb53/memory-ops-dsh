/*
 * 投递口「随手记」：只调同一个 capture 动作，不提供就地管理（R33）。
 * 空输入拦截 / 防重复提交（disabled 不拦 Enter，处理函数开头再判一次）/ 隐私闸门。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.captureState = function (phase) {
    if (phase === 'loading') return '<p class="note">刷新中：上一次的草稿还在，别重复投递。</p>';
    if (phase === 'error') return '<p class="note">桥不通：投递会写不进去，先点回执条的重试。</p>';
    if (phase === 'empty') return '<p class="note">空库也一样投递：这一条会成为第一条。</p>';
    return '';
  };

  MO.renderCapture = function (state) {
    var kinds = ['想法', '计划', '问题', '待办', '决策'];
    var btns = kinds.map(function (k) {
      return '<button type="button" class="kindbtn" data-kind="' + k + '" aria-pressed="' +
        (state.kind === k) + '">' + k + '</button>';
    }).join('');
    var main = MO.captureState(state.phase) +
      '<form class="capture" id="capForm" novalidate>' +
      '<div class="capturehead">' +
      '<span class="readlabel">随手记 · 只投递</span>' +
      '<span class="ledgerhint">回车投递 · Shift+回车换行</span>' +
      '</div>' +
      '<div class="kindrow" role="group" aria-label="记录类型（INBOX 五类型）">' + btns + '</div>' +
      '<label class="fieldlabel" for="capText">写一句（你写的记 origin=G1，agent 只能写 G2–G4 且必须带 evidence）</label>' +
      '<textarea class="field" id="capText" rows="2" aria-label="随手记正文"></textarea>' +
      '<div class="btnrow">' +
      '<button type="submit" class="btn-ink" id="capSubmit">投递</button>' +
      '<span class="hint" id="capHint">投递后只在工作台管理（R33）</span>' +
      '</div>' +
      '</form>';
    var aside = '<div class="note">投递口只有一条写路径：capture。撤销 30 秒是最后一道纠错，' +
      '回执里的「去工作台」回到今天页。</div>';
    return { main: main, aside: aside };
  };

  MO.renderCapturePane = function (state) { return MO.renderCapture(state); };
})();