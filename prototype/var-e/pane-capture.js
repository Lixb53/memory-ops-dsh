/* pane-capture.js — 抽屉 02 · 记一条
 * 核心任务：写一张卡投进 INBOX。空提交有下一步与示例值；提交中禁用 + 防重复。
 */
MO.renderCapture = function (state) {
  var head = '<h2 class="panehead">记一条</h2>' +
    '<p class="panenote">写一张卡，先落 INBOX。类型固定五个，状态由 agent 流转，这里不改。</p>';

  if (state.phase === 'loading') {
    return head + MO.blockLoad('表单可用 · 顶条读数保留');
  }

  if (state.phase === 'error') {
    return head + MO.blockError('桥不通，先别投递', MO.RETRY_NOTE);
  }

  var kinds = ['想法', '计划', '问题', '待办', '决策'].map(function (k) {
    return '<button type="button" class="kindbtn" data-kind="' + k + '" aria-pressed="' +
      (state.kind === k ? 'true' : 'false') + '">' + k + '</button>';
  }).join('');

  var form = '<form class="capform" id="capForm" novalidate>' +
    '<p class="fieldlabel" id="kindLabel">类型</p>' +
    '<div class="headtabs" role="group" aria-labelledby="kindLabel">' + kinds + '</div>' +
    '<label class="fieldlabel" for="capText">卡面</label>' +
    '<textarea class="capinput" id="capText" name="capText" aria-label="卡面内容" ' +
    'placeholder="一句就够，例如：周五前发版，先砍报表"></textarea>' +
    '<p class="hint" id="capHint">一句就够，例如「周五前发版，先砍报表」。</p>' +
    '<div class="acts"><button class="btn-ink" type="submit" id="capSubmit">投递</button>' +
    '<button class="btn-ghost" type="reset">清空</button></div>' +
    '</form>';

  var rows = MO.state.flow.map(MO.flowRow).join('');
  var flow = rows
    ? '<div class="sectionhead"><h3 class="sectiontitle">最近投递</h3>' +
      '<span class="sectioncount"><span class="num">' + MO.state.flow.length + '</span> 条</span></div>' +
      '<div class="sheet" role="list">' + rows + '</div>'
    : '<div class="sectionhead"><h3 class="sectiontitle">最近投递</h3>' +
      '<span class="sectioncount"><span class="num">0</span> 条</span></div>' +
      '<p class="flatnote">还没有投递。投出去的第一条会出现在这里，可撤销。</p>';

  var empty = state.phase === 'empty'
    ? MO.blockEmpty(
      '今天还没投递',
      '卡面会进 Markdown 真相源的一行。一句就够，超过 24 字就不好扫读。',
      '<span class="hint">写好就在上面投递；投出去有回执和撤销。</span>'
    )
    : '';

  return head + empty + form + flow;
};