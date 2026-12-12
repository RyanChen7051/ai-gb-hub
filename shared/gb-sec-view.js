/* AI GB-Secretariat（秘书处）· 渲染器
 * 只读 window.GB_SEC，不回写任何数据；页面骨架在 index.html，本文件只负责填充。
 * 口径：状态不美化——受阻就写受阻，逾期就标红，没有"推进中"这种模糊词。
 */
(function () {
  var S = window.GB_SEC;
  var host = document.getElementById('secBody');
  if (!host) return;
  if (!S) { host.innerHTML = '<div class="sec-empty">秘书处数据 gb-sec.js 未加载</div>'; return; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var NOW = new Date(2026, 11, 13, 0, 40);           // 兜底：页面构建时点
  var live = new Date();
  if (live.getFullYear() >= 2026) NOW = live;

  /* ---------- 顶部 KPI ---------- */
  var board = S.board || [];
  var done = board.filter(function (x) { return x.st === 'done'; }).length;
  var wait = board.filter(function (x) { return x.st === 'waiting'; }).length;
  var blk = board.filter(function (x) { return x.st === 'blocked'; }).length;
  var over = board.filter(function (x) {
    if (x.st === 'done') return false;
    var p = String(x.due || '').split('/');
    if (p.length !== 2) return false;
    return new Date(NOW.getFullYear(), parseInt(p[0], 10) - 1, parseInt(p[1], 10)) < NOW;
  }).length;
  var fire = new Date(2027, 0, 7);
  var days = Math.max(0, Math.ceil((fire - NOW) / 86400000));

  function kpi(n, label, sub, cls) {
    return '<div class="sec-kpi ' + (cls || '') + '"><b>' + esc(n) + '</b><span>' + esc(label) + '</span><small>' + esc(sub) + '</small></div>';
  }

  var html = '';
  html += '<div class="sec-kpis">' +
    kpi(days, '距开火日', '2027-01-07（周四）', 'fire') +
    kpi(board.length, '备料期任务', '5 条线 · 18 项', '') +
    kpi(done, '已交', '验收口径见行动方案 §3', done ? 'ok' : '') +
    kpi(over, '逾期', '截止已过仍未交', over ? 'bad' : '') +
    kpi(wait + blk, '受阻', '等上游 / 等所有者：' + (wait + blk) + ' 项', (wait + blk) ? 'warn' : '') +
    '</div>';

  /* ---------- 章程 ---------- */
  html += '<div class="sec-blk"><div class="sec-h">秘书处章程 · 定位与自我约束</div>' +
    '<div class="sec-note">' + esc(S.meta.rank) + '<br><b>' + esc(S.meta.oneLine) + '</b></div>' +
    (S.meta.charter || []).map(function (c) { return '<p class="sec-p">' + esc(c) + '</p>'; }).join('') +
    '</div>';

  /* ---------- 五项职能：做什么 / 不做什么 ---------- */
  html += '<div class="sec-blk"><div class="sec-h">五项职能 · 做什么，以及不做什么</div>' +
    '<div class="sec-grid2">' + (S.mandate || []).map(function (m) {
      return '<div class="sec-mcell"><div class="sec-mt"><i>' + esc(m.no) + '</i>' + esc(m.t) + '</div>' +
        '<div class="sec-do"><b>做</b>' + esc(m.do) + '</div>' +
        '<div class="sec-dont"><b>不做</b>' + esc(m.dont) + '</div></div>';
    }).join('') + '</div></div>';

  /* ---------- 决策台账 ---------- */
  html += '<div class="sec-blk"><div class="sec-h">决策台账 · 谁在什么时候定了什么<span class="sec-hint">只三种状态：已定 / 待所有者 / 已否决</span></div>';
  html += (S.decisions || []).map(function (d) {
    var cls = d.verdict === '已定' ? 'ok' : (d.verdict === '已否决' ? 'no' : 'wait');
    return '<div class="sec-dec ' + cls + '">' +
      '<div class="sec-dec-h"><span class="sec-id">' + esc(d.id) + '</span>' +
      '<span class="sec-vd ' + cls + '">' + esc(d.verdict) + '</span>' +
      '<span class="sec-at">' + esc(d.at) + '</span></div>' +
      '<div class="sec-dec-s">' + esc(d.subject) + '</div>' +
      '<div class="sec-dec-l">' + esc(d.line) + '</div>' +
      '<div class="sec-dec-b"><b>依据</b>' + esc(d.basis) + '</div>' +
      '<div class="sec-dec-r">出处：' + esc(d.ref) + '</div></div>';
  }).join('');
  html += '</div>';

  /* ---------- 督办看板 ---------- */
  var UNAME = { Sales: 'AI GB-Sales', MKT: 'AI GB-Marketing', RD: 'AI GB-RD', Fin: 'AI GB-Fin', AS: 'AI GB-AS' };
  var ST = {
    todo: ['待交', 'todo'], done: ['已交', 'done'],
    waiting: ['受阻 · 等上游', 'wait'], blocked: ['阻塞 · 等所有者', 'blk']
  };
  function rowClass(x) {
    if (x.st === 'done') return 'done';
    var p = String(x.due || '').split('/');
    if (p.length === 2 && new Date(NOW.getFullYear(), parseInt(p[0], 10) - 1, parseInt(p[1], 10)) < NOW) return 'over';
    return ST[x.st] ? ST[x.st][1] : 'todo';
  }
  html += '<div class="sec-blk"><div class="sec-h">督办看板 · 按截止日排<span class="sec-hint">逾期自动标红 · 受阻写清卡在谁</span></div>';
  html += '<div class="sec-board">' + board.slice().sort(function (a, b) {
    return String(a.due).localeCompare(String(b.due));
  }).map(function (x) {
    var st = ST[x.st] || ['待交', 'todo'];
    var rc = rowClass(x);
    var label = rc === 'over' ? '逾期' : st[0];
    return '<div class="sec-row ' + rc + '">' +
      '<span class="sec-unit u-' + esc(x.u) + '">' + esc(x.u) + '</span>' +
      '<span class="sec-tid">' + esc(x.id) + (x.gate ? '<i title="前置卡点">闸</i>' : '') + '</span>' +
      '<span class="sec-task"><b>' + esc(x.t) + '</b><small>' + esc(x.note) + '</small></span>' +
      '<span class="sec-due">' + esc(x.due) + '</span>' +
      '<span class="sec-st ' + rc + '">' + esc(label) + '</span></div>';
  }).join('') + '</div>' +
    '<div class="sec-legend">单位：' + Object.keys(UNAME).map(function (k, i) { return (i ? ' · ' : '') + k; }).join('') +
    '　状态：待交 / 已交 / 受阻·等上游 / 阻塞·等所有者 / 逾期　<i>闸</i> = 前置卡点，未交则下游判「受阻·上游未供」</div></div>';

  /* ---------- 指令台账 ---------- */
  html += '<div class="sec-blk"><div class="sec-h">指令台账 · 仍在生效的指令<span class="sec-hint">失效不删，改状态留证</span></div>';
  html += (S.directives || []).map(function (d) {
    return '<div class="sec-dir">' +
      '<div class="sec-dir-h"><span class="sec-id">' + esc(d.id) + '</span>' +
      '<b>' + esc(d.title) + '</b></div>' +
      '<div class="sec-dir-m">对象 ' + esc(d.scope) + '　·　签发 ' + esc(d.at) + '　·　截止 ' + esc(d.due) + '　·　' + esc(d.status) + '</div>' +
      '<ul class="sec-ul">' + (d.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
      '<div class="sec-seal">延续条款：' + esc(d.seal) + '</div></div>';
  }).join('');
  html += '</div>';

  /* ---------- 文件索引 + 值守节奏 ---------- */
  html += '<div class="sec-blk"><div class="sec-h">下发文件索引<span class="sec-hint">半年后靠这个找回原话</span></div>' +
    '<div class="sec-docs">' + (S.docs || []).map(function (d) {
      return '<div class="sec-doc"><b>' + esc(d.n) + '</b><span>' + esc(d.for) + '</span>' +
        '<code>' + esc(d.p) + '</code><small>' + esc(d.at) + '</small></div>';
    }).join('') + '</div></div>';

  html += '<div class="sec-blk"><div class="sec-h">值守节奏</div><div class="sec-cad">' +
    (S.cadence || []).map(function (c) {
      return '<div class="sec-crow"><span class="sec-ct">' + esc(c.time) + '</span>' +
        '<span class="sec-ca">' + esc(c.a) + '</span>' +
        '<span class="sec-cw">' + esc(c.who) + '</span></div>';
    }).join('') + '</div></div>';

  /* ---------- 红线 ---------- */
  html += '<div class="sec-blk"><div class="sec-h">本期红线 · 违反即停线，不是扣分</div>' +
    '<ol class="sec-ol">' + (S.redlines || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ol></div>';

  host.innerHTML = html;
})();
