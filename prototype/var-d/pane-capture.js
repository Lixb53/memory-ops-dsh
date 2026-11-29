/*
 * 投递口模块：一屏内的「记一条」案卷。
 * 只调同一个 capture 动作；空输入拦截、防重复提交、隐私闸门都在 app.js 的提交处理里。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.captureState = function (phase) {
    if (phase === 'loading') return '刷新中：上一次的草稿还在，别重复投递';
    if (phase === 'error') return '桥不通：投递会写不进去，先重试';
    if (phase === 'empty') return '空库也一样投递：这一条会是第一条';
    return '';
  };

  MO.renderCapture = function (state) {
    return { main: MO.captureCase(state).extra, aside: MO.captureState(state.phase), cases: [] };
  };
})();