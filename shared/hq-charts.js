/* AI GB-Team 总部 PWA · 数据分析图表
 * 纯 SVG 渲染，无外部 CDN，离线可用；全部读 window.GB_* 真实数据。
 * 铁律：数据缺失显示「无数据」，不编造、不用占位数字冒充真实值。
 */
(function () {
  'use strict';

  var C = {
    navy: '#123a5e', blue: '#2f7cb8', teal: '#126b6b', amber: '#c08a2e',
    red: '#b8461f', purple: '#6b4a9c', green: '#1f7a4d', ink: '#16212e',
    sub: '#5b6b7c', line: '#dde5ee', grid: '#e8eef5'
  };
  var PALETTE = [C.blue, C.teal, C.purple, C.amber, C.red, C.green, '#7a8b9c'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function svgOpen(w, h, label) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="auto" ' +
      'role="img" aria-label="' + esc(label) + '" style="display:block;overflow:visible">';
  }
  function card(title, sub, body) {
    return '<div class="hqc-card"><div class="hqc-hd"><b>' + esc(title) + '</b>' +
      (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' + body + '</div>';
  }
  function empty(msg) {
    return '<div class="hqc-empty">' + esc(msg || '无数据（不编造）') + '</div>';
  }

  /* ---------- 直线图：每日实发 ---------- */
  function lineChart(points, target, label) {
    // points: [{label, value}]
    if (!points.length) return empty('暂无发信台账数据');
    var W = 620, H = 210, L = 42, R = 12, T = 18, B = 34;
    var iw = W - L - R, ih = H - T - B;
    var vals = points.map(function (p) { return p.value; });
    var max = Math.max.apply(null, vals.concat([target || 0, 1]));
    max = Math.ceil(max / 2) * 2 + 2;
    var stepX = points.length > 1 ? iw / (points.length - 1) : 0;
    var x = function (i) { return L + i * stepX; };
    var y = function (v) { return T + ih - (v / max) * ih; };
    var s = svgOpen(W, H, label);
    // 网格 + y 轴刻度
    for (var g = 0; g <= 4; g++) {
      var gv = (max / 4) * g, gy = y(gv);
      s += '<line x1="' + L + '" y1="' + gy + '" x2="' + (W - R) + '" y2="' + gy +
        '" stroke="' + C.grid + '" stroke-width="1"/>';
      s += '<text x="' + (L - 8) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="10" fill="' + C.sub + '">' + Math.round(gv) + '</text>';
    }
    // 目标线
    if (target) {
      s += '<line x1="' + L + '" y1="' + y(target) + '" x2="' + (W - R) + '" y2="' + y(target) +
        '" stroke="' + C.amber + '" stroke-width="1.5" stroke-dasharray="5 4"/>';
      s += '<text x="' + (W - R) + '" y="' + (y(target) - 5) + '" text-anchor="end" font-size="10" font-weight="700" fill="' + C.amber + '">目标 ' + target + '</text>';
    }
    // 折线与点
    var d = points.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(p.value).toFixed(1); }).join(' ');
    s += '<path d="' + d + '" fill="none" stroke="' + C.blue + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
    points.forEach(function (p, i) {
      s += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.value).toFixed(1) + '" r="3.2" fill="#fff" stroke="' + C.blue + '" stroke-width="2"><title>' + esc(p.label + '：' + p.value + ' 封') + '</title></circle>';
      var every = points.length > 9 ? Math.ceil(points.length / 7) : 1;
      if (i % every === 0 || i === points.length - 1) {
        s += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="9.5" fill="' + C.sub + '">' + esc(p.label) + '</text>';
      }
    });
    return s + '</svg>';
  }

  /* ---------- 饼图 ---------- */
  function pieChart(items, label) {
    var data = items.filter(function (x) { return x.value > 0; });
    if (!data.length) return empty('暂无可统计数据');
    var total = data.reduce(function (a, b) { return a + b.value; }, 0);
    var W = 350, H = 210, cx = 84, cy = 105, r = 68;
    var s = svgOpen(W, H, label), ang = -Math.PI / 2;
    data.forEach(function (it, i) {
      var frac = it.value / total, a2 = ang + frac * Math.PI * 2;
      var large = frac > 0.5 ? 1 : 0;
      var x1 = cx + r * Math.cos(ang), y1 = cy + r * Math.sin(ang);
      var x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
      var d = 'M' + cx + ',' + cy + ' L' + x1.toFixed(2) + ',' + y1.toFixed(2) +
        ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ',' + y2.toFixed(2) + ' Z';
      s += '<path d="' + d + '" fill="' + PALETTE[i % PALETTE.length] + '" stroke="#fff" stroke-width="2"><title>' +
        esc(it.name + '：' + it.value + '（' + Math.round(frac * 100) + '%）') + '</title></path>';
      ang = a2;
    });
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="34" fill="#fff"/>';
    s += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="20" font-weight="800" fill="' + C.navy + '">' + total + '</text>';
    s += '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" font-size="10" fill="' + C.sub + '">合计</text>';
    data.forEach(function (it, i) {
      var ly = 36 + i * 20;
      s += '<rect x="170" y="' + (ly - 9) + '" width="10" height="10" rx="2" fill="' + PALETTE[i % PALETTE.length] + '"/>';
      s += '<text x="186" y="' + ly + '" font-size="10" fill="' + C.ink + '">' + esc(it.name.length > 15 ? it.name.slice(0, 14) + '…' : it.name) + '</text>';
      s += '<text x="344" y="' + ly + '" text-anchor="end" font-size="10" font-weight="700" fill="' + C.sub + '">' + it.value + '</text>';
    });
    return s + '</svg>';
  }

  /* ---------- 分组柱状图：三线日报评分 ---------- */
  function groupedBars(rows, series, label) {
    if (!rows.length) return empty('暂无日报评分数据');
    var W = 620, H = 210, L = 36, R = 12, T = 16, B = 36;
    var iw = W - L - R, ih = H - T - B, max = 100;
    var gw = iw / rows.length, bw = Math.min(13, (gw - 6) / series.length);
    var s = svgOpen(W, H, label);
    for (var g = 0; g <= 4; g++) {
      var gy = T + ih - (g / 4) * ih;
      s += '<line x1="' + L + '" y1="' + gy + '" x2="' + (W - R) + '" y2="' + gy + '" stroke="' + C.grid + '"/>';
      s += '<text x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="10" fill="' + C.sub + '">' + (g * 25) + '</text>';
    }
    rows.forEach(function (row, ri) {
      var gx = L + ri * gw;
      series.forEach(function (se, si) {
        var v = row[se.key] || 0;
        var bh = (v / max) * ih, bx = gx + 3 + si * (bw + 2), by = T + ih - bh;
        s += '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) +
          '" height="' + Math.max(1, bh).toFixed(1) + '" rx="2" fill="' + se.color + '"><title>' +
          esc(row.label + ' ' + se.name + '：' + v + ' 分') + '</title></rect>';
      });
      var every = rows.length > 9 ? Math.ceil(rows.length / 7) : 1;
      if (ri % every === 0 || ri === rows.length - 1) {
        s += '<text x="' + (gx + gw / 2).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="9.5" fill="' + C.sub + '">' + esc(row.label) + '</text>';
      }
    });
    series.forEach(function (se, i) {
      var lx = L + i * 84;
      s += '<rect x="' + lx + '" y="4" width="10" height="10" rx="2" fill="' + se.color + '"/>';
      s += '<text x="' + (lx + 14) + '" y="13" font-size="10.5" fill="' + C.ink + '">' + esc(se.name) + '</text>';
    });
    return s + '</svg>';
  }

  /* ---------- 横向条形图 ---------- */
  function hBars(items, label) {
    var data = items.filter(function (x) { return x.value > 0; }).slice(0, 8);
    if (!data.length) return empty('无数据');
    var max = Math.max.apply(null, data.map(function (x) { return x.value; }));
    var W = 620, rowH = 28, H = data.length * rowH + 12, nameW = 150;
    var s = svgOpen(W, H, label), barW = W - nameW - 46;
    data.forEach(function (it, i) {
      var y = 8 + i * rowH, w = (it.value / max) * barW;
      s += '<text x="' + (nameW - 8) + '" y="' + (y + 14) + '" text-anchor="end" font-size="11.5" fill="' + C.ink + '">' + esc(it.name.length > 13 ? it.name.slice(0, 12) + '…' : it.name) + '</text>';
      s += '<rect x="' + nameW + '" y="' + (y + 3) + '" width="' + barW + '" height="16" rx="4" fill="' + C.grid + '"/>';
      s += '<rect x="' + nameW + '" y="' + (y + 3) + '" width="' + Math.max(2, w).toFixed(1) + '" height="16" rx="4" fill="' + (it.color || C.blue) + '"><title>' + esc(it.name + '：' + it.value) + '</title></rect>';
      s += '<text x="' + (nameW + barW + 6) + '" y="' + (y + 15) + '" font-size="11" font-weight="700" fill="' + C.sub + '">' + it.value + '</text>';
    });
    return s + '</svg>';
  }

  /* ---------- KPI 条 ---------- */
  function kpiStrip(items) {
    return '<div class="hqc-kpis">' + items.map(function (k) {
      return '<div class="hqc-kpi"><b style="color:' + (k.color || C.navy) + '">' + esc(k.v) + '</b>' +
        '<span>' + esc(k.k) + '</span><small>' + esc(k.d || '') + '</small></div>';
    }).join('') + '</div>';
  }

  function dateShort(iso) {
    var m = /(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? m[2] + '/' + m[3] : String(iso || '').slice(0, 5);
  }

  function render() {
    var host = document.getElementById('hqAnalyticsBody');
    if (!host) return;
    var html = '';
    var email = window.GB_EMAIL_LOG || { days: [] };
    var reports = window.GB_REPORTS || { days: [] };
    var fails = window.GB_DELIVERY_FAILURES || {};
    var pm = window.GB_PM || {};
    var rd = (pm.hqReport && pm.hqReport.rdSourcing) || {};

    // ---- KPI ----
    var days = (email.days || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var recent = days.slice(-14);
    var sent14 = recent.reduce(function (a, d) { return a + (d.quotaUsed || 0); }, 0);
    var todaySent = days.length ? days[days.length - 1].quotaUsed : 0;
    var rdKpi = rd.kpi || {};
    var failTotal = (fails.summary && fails.summary.total) || 0;
    var scored = (reports.days || []).filter(function (d) {
      return (d.sales && d.sales.score > 0) || (d.marketing && d.marketing.score > 0);
    }).length;
    html += kpiStrip([
      { k: '最新实发', v: todaySent, d: days.length ? days[days.length - 1].date : '无数据', color: C.blue },
      { k: '近14日实发', v: sent14, d: 'IMAP Sent 实读', color: C.navy },
      { k: 'RD 今日实发', v: rdKpi['今日实发'] == null ? '—' : rdKpi['今日实发'], d: rdKpi['审批'] || '未收到日报', color: C.green },
      { k: '累计硬退信', v: failTotal, d: '七类定性·只读收件箱', color: C.red },
      { k: '有分日报天数', v: scored, d: '共 ' + (reports.days || []).length + ' 天留档', color: C.purple }
    ]);

    // ---- 图 1：每日实发直线图 ----
    html += '<div class="hqc-grid">' + card('每日实发趋势', '近 14 日 · IMAP Sent 实读',
      lineChart(recent.map(function (d) { return { label: dateShort(d.date), value: d.quotaUsed || 0 }; }), 8, '每日实发封数趋势'));

    // ---- 图 2：退信原因饼图 ----
    var kinds = (fails.byKind || []).map(function (k) { return { name: k.name, value: k.count || 0 }; });
    html += card('硬退信原因分布', '累计 · 按七类定性', pieChart(kinds, '硬退信原因分布'));

    // ---- 图 3：三线日报评分分组柱状图 ----
    var rrows = (reports.days || []).slice(0, 12).reverse().map(function (d) {
      return {
        label: dateShort(d.date),
        sales: (d.sales && d.sales.score) || 0,
        mkt: (d.marketing && d.marketing.score) || 0,
        team: (d.team && d.team.score) || 0
      };
    });
    html += card('三线日报评分', '近 12 天 · 0 分=缺交/代补', groupedBars(rrows, [
      { key: 'sales', name: 'Sales', color: C.blue },
      { key: 'mkt', name: 'Marketing', color: C.teal },
      { key: 'team', name: 'Team', color: C.purple }
    ], '三线日报评分趋势'));

    // ---- 图 4：邮件触达角色横向条形图 ----
    var byAgent = {};
    days.forEach(function (d) {
      (d.entries || []).forEach(function (e) {
        var a = e.agent || '未标注';
        if (/Sales/i.test(a)) a = 'Sales';
        else if (/Marketing/i.test(a)) a = 'Marketing';
        else if (/RD/i.test(a)) a = 'RD';
        else if (/Team/i.test(a)) a = 'Team';
        if (/预览|验证/.test(e.type || '')) return;
        byAgent[a] = (byAgent[a] || 0) + 1;
      });
    });
    var agentItems = Object.keys(byAgent).map(function (k) {
      return { name: k, value: byAgent[k], color: k === 'Sales' ? C.blue : k === 'Marketing' ? C.teal : k === 'RD' ? C.purple : C.amber };
    }).sort(function (a, b) { return b.value - a.value; });
    html += card('对外触达角色分布', '按台账 agent 归类', hBars(agentItems, '对外触达角色分布'));

    // ---- 图 5：RD 生产合作 KPI 条形图 ----
    var rdItems = [
      { name: '候选工厂', value: rdKpi['候选工厂'] || 0, color: C.purple },
      { name: '合规通过', value: rdKpi['合规通过'] || 0, color: C.green },
      { name: '已发', value: rdKpi['已发'] || 0, color: C.blue },
      { name: '待发', value: rdKpi['待发'] || 0, color: C.amber },
      { name: '失败', value: rdKpi['失败'] || 0, color: C.red }
    ];
    html += card('RD 生产合作漏斗', rd.date ? '日报 ' + rd.date : '日报未落库', hBars(rdItems, 'RD 生产合作状态'));

    // ---- 图 6：发信配额达成率饼图 ----
    var over = recent.filter(function (d) { return (d.quotaUsed || 0) >= 8; }).length;
    var under = recent.length - over;
    html += card('近 14 日配额达标', '目标 8 封/日（Sales 6 + MKT 2）',
      pieChart([{ name: '达标日', value: over }, { name: '未达标日', value: under }], '配额达标分布'));

    html += '</div>';
    html += '<div class="hqc-foot">数据来源：IMAP Sent 实读台账（gb-email-log）· 每日战报（gb-reports）· 投递失败清单（gb-delivery-failures）· AI GB-RD 每晚报 PM 日报（Supabase ai_rd_daily_report）。缺失数据一律显示「无数据」，不以占位数字冒充真实值。</div>';

    host.innerHTML = html;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
  window.GB_HQ_CHARTS = { render: render };
})();
