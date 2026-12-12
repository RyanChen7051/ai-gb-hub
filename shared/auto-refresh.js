/* AI GB-TEAM PWA · 每 5 分钟自动更新 (shared/auto-refresh.js)
 * ------------------------------------------------------------
 * 把页面上的「更新」按钮自动化：每 5 分钟重新校验新版本、强制走网络
 * 刷新 HTTP 缓存、再带查询串重载页面（绕开 HTTP 缓存与 SW 缓存）。
 *
 * 与既有机制的边界：
 *   - gb-bfcache-heal.js 负责「版本变了立刻换页」；本脚本负责「定时拉取 +
 *     定时重载」，两者都靠 sessionStorage 去重，不会互相触发循环。
 *   - 不重复造轮子：清缓存/强刷方式与各页「更新」按钮一致（cache:'reload'）。
 *
 * 不打断用户的四条护栏：
 *   1. 标签页不可见（后台/锁屏）不刷，回到前台才补一次；
 *   2. 正在输入框/文本域里打字不刷，下一次检查再试；
 *   3. 右下角对话面板打开时不刷；
 *   4. 离线或全部依赖拉取失败时不刷，避免把页面刷进半残状态。
 * 重载前保存滚动位置与对话草稿，重载后恢复；用 location.replace 不留历史堆积。
 *
 * 调试钩子：在引入本脚本前设 window.GB_AUTO_MIN = 0.02 可把周期压到 1.2 秒。
 * 用法：<script src="../shared/auto-refresh.js?v=<build>"></script>
 */
(function () {
  'use strict';

  var MIN = Number(window.GB_AUTO_MIN) || 5;
  var TICK = MIN * 60 * 1000;
  var CHECK = Math.min(30000, Math.max(1000, TICK / 5));
  var K_LAST = 'gbAutoRefreshAt';
  var K_SCROLL = 'gbAutoRefreshScroll';
  var K_DRAFT = 'gbAutoRefreshDraft';
  var DRAFT_IDS = ['gbacText', 'chatText'];
  var busy = false;

  // RD 的 e-<build>.html 是不可变快照；reset/ 是一次性修复页，都不该被定时刷走。
  if (/\/e-\d{8}[a-z]?\.html$/.test(location.pathname) || /\/reset\//.test(location.pathname)) return;

  function ss() { try { return window.sessionStorage; } catch (e) { return null; } }
  function stamp(ts) {
    var d = new Date(ts);
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  /* 重载后弹一次「已自动更新 HH:MM」，2.6 秒淡出。 */
  function toast(ts) {
    var el = document.createElement('div');
    el.id = 'gbAutoToast';
    el.textContent = '已自动更新 ' + stamp(ts);
    el.setAttribute('style', 'position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));'
      + 'transform:translateX(-50%);z-index:9999;padding:9px 16px;border-radius:999px;'
      + 'background:rgba(18,58,94,.93);color:#fff;font:600 12.5px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;'
      + 'box-shadow:0 6px 20px rgba(8,30,50,.3);pointer-events:none;opacity:0;transition:opacity .25s');
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.style.opacity = '1'; });
    setTimeout(function () { el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 300); }, 2600);
  }

  /* 恢复滚动位置与对话草稿（只在刚被自动刷新过之后生效）。 */
  function restore() {
    var s = ss();
    if (!s) return;
    var last = Number(s.getItem(K_LAST) || 0);
    var fresh = last && Date.now() - last < 90000;
    var y = Number(s.getItem(K_SCROLL) || 0);
    s.removeItem(K_SCROLL);
    if (fresh && y > 0) setTimeout(function () { try { window.scrollTo(0, y); } catch (e) {} }, 140);

    var raw = s.getItem(K_DRAFT);
    s.removeItem(K_DRAFT);
    if (fresh && raw) {
      try {
        var d = JSON.parse(raw);
        for (var i = 0; i < DRAFT_IDS.length; i++) {
          var e = document.getElementById(DRAFT_IDS[i]);
          if (e && d[DRAFT_IDS[i]]) e.value = d[DRAFT_IDS[i]];
        }
      } catch (e) {}
    }
    if (fresh) toast(last);
  }

  function blocked() {
    if (document.visibilityState !== 'visible') return true;
    if (navigator.onLine === false) return true;
    var a = document.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return true;
    if (document.querySelector('.gbac-panel.show, .chat-panel.show')) return true;
    return false;
  }

  /* 收集本站依赖：脚本 / 样式 / version.json。强刷这些才能拿到新数据。 */
  function deps() {
    var out = { 'version.json': 1 };
    var nodes = document.querySelectorAll('script[src],link[rel="stylesheet"][href]');
    for (var i = 0; i < nodes.length; i++) {
      var u = nodes[i].getAttribute('src') || nodes[i].getAttribute('href') || '';
      if (!u || /^(data:|mailto:|#)/i.test(u)) continue;
      // 统一解析成「同源路径+查询串」：页面里既有 ./shared/x.js?v=… 也有 /shared/x.js
      try {
        var full = new URL(u, location.href);
        if (full.origin !== location.origin) continue;       // 外域资源不动
        out[full.pathname + full.search] = 1;
      } catch (e) {}
    }
    return Object.keys(out).slice(0, 25);
  }

  function tick() {
    if (busy || blocked()) return;
    busy = true;

    // 1) 让 SW 检查新版本（有 waiting 时由 SW 自己的 SKIP_WAITING 处理）
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistration().then(function (r) {
          if (r) r.update().catch(function () {});
        }).catch(function () {});
      }
    } catch (e) {}

    // 2) 强制走网络刷新 HTTP 缓存（Pages 对静态资源发 max-age=600）
    var jobs = deps().map(function (u) {
      return fetch(u, { cache: 'reload', credentials: 'same-origin' })
        .then(function (r) { return r.ok; })
        .catch(function () { return false; });
    });

    Promise.all(jobs).then(function (res) {
      var ok = 0, i;
      for (i = 0; i < res.length; i++) if (res[i]) ok++;
      busy = false;
      if (res.length && ok === 0) return;   // 全失败 = 网络不可用，本轮不动

      var s = ss();
      if (s) {
        try { s.setItem(K_SCROLL, String(window.scrollY || 0)); } catch (e) {}
        var d = {};
        for (i = 0; i < DRAFT_IDS.length; i++) {
          var e = document.getElementById(DRAFT_IDS[i]);
          if (e && e.value) d[DRAFT_IDS[i]] = e.value;
        }
        try { s.setItem(K_DRAFT, JSON.stringify(d)); } catch (e) {}
        try { s.setItem(K_LAST, String(Date.now())); } catch (e) {}
      }

      // 3) 带唯一查询串重载：HTTP 缓存与 SW 缓存的键都变了，不可能再命中旧副本
      var u = new URL(location.href);
      u.searchParams.set('_gbauto', String(Date.now()));
      location.replace(u.href);
    }).catch(function () { busy = false; });
  }

  function due() {
    var s = ss();
    if (!s) return;
    var last = Number(s.getItem(K_LAST) || 0);
    if (!last) { try { s.setItem(K_LAST, String(Date.now())); } catch (e) {} return; }
    if (Date.now() - last >= TICK) tick();
  }

  window.addEventListener('load', function () {
    restore();
    setTimeout(due, 1500);
  });
  setInterval(due, CHECK);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') setTimeout(due, 800);
  });
  window.addEventListener('online', function () { setTimeout(due, 800); });
})();
