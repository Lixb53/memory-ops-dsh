/*
 * 透镜 4「节律」：本周至多 3 件，一屏一件。
 * 每件必须同时给影响预估与「不做」的代价；先出计划，再按一次才 apply（R26）。
 */
(function () {
  var MO = (window.MO = window.MO || {});

  MO.healthState = function (phase) {
    if (phase === 'loading') return '刷新中 · 三件沿用上次结果';
    if (phase === 'error') return '读不到 rhythm（io）';
    if (phase === 'empty') return '这周不用管';
    return '';
  };

  MO.rhythmCase = function (r) {
    var acts;
    if (r.done) {
      acts = [{ label: '已执行', act: 'goto', id: 'today' }];
    } else if (r.armed) {
      acts = [
        { label: '确认执行 · apply', act: 'rhythm', id: r.id, ink: true },
        { label: '算了，不写', act: 'disarm', id: r.id }
      ];
    } else {
      acts = [{ label: r.actTxt, act: 'arm', id: r.id, ink: true }];
    }
    return {
      id: r.id,
      tone: r.done ? '' : 'warn',
      tag: '节律 · ' + r.src + (r.done ? ' · 已执行' : ''),
      verdict: r.id === 'r1' ? '这条置顶 30 天没人用' : (r.id === 'r2' ? '两条引用的符号改名了' : '一条未命中压了 9 天'),
      sub: r.title,
      why: '三源固定（到期 / 锚点 / 未命中），不凑数；缺影响或代价就不许上（R32）。',
      facts: [
        ['能省', r.save + ' tokens/请求'],
        ['影响', r.impact],
        ['不做', r.cost],
        ['依据', r.src]
      ],
      acts: acts
    };
  };

  MO.healthCases = function (state) {
    var open = MO.state.rhythm.filter(function (r) { return !r.done; });
    if (state.phase === 'empty' || open.length === 0) {
      return [{
        id: 'empty', tag: '节律 · 本周', verdict: '这周不用管',
        sub: '没有到期退役、没有锚点失效、没有积压超期。不凑数——有空就是空。',
        acts: [{ label: '回到今天', act: 'goto', id: 'today', ink: true }]
      }];
    }
    var cases = MO.state.rhythm.map(MO.rhythmCase);
    if (state.phase === 'loading') {
      cases[0].sub = cases[0].sub + ' · ' + MO.healthState('loading');
    }
    return cases;
  };

  MO.renderHealth = function (state) { return { main: '', aside: '', cases: MO.healthCases(state) }; };
})();