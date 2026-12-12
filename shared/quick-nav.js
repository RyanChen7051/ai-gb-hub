/* AI GB · 返回键 + Home（更新）键 (shared/quick-nav.js)
 * ------------------------------------------------------------
 * 自包含：注入样式与按钮，不依赖任何页面 CSS。
 * 返回：优先 history.back()（同站来源），否则回秘书处。
 * Home：回秘书处并强制刷新（唯一查询参数，绕开 HTTP/SW 旧缓存）。
 * 定位在右上角，避开底部同事切换栏与右下角对话球。
 */
(function () {
  'use strict';
  if (document.getElementById('gbQuickNav')) return;

  var ROOT = './';
  try {
    var self = document.currentScript;
    if (!self || !self.src) {
      var all = document.querySelectorAll('script[src*="quick-nav.js"]');
      self = all[all.length - 1];
    }
    if (self && self.src) {
      ROOT = new URL(self.src, location.href).pathname.replace(/shared\/[^\/]*$/, '');
    }
  } catch (e) { ROOT = './'; }
  if (ROOT.charAt(ROOT.length - 1) !== '/') ROOT += '/';

  var CSS = ''
    + '#gbQuickNav{position:fixed;top:calc(64px + env(safe-area-inset-top,0px));right:14px;'
    + 'z-index:904;display:flex;gap:8px;-webkit-tap-highlight-color:transparent}'
    + '#gbQuickNav button{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;'
    + 'background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.34);color:#fff;cursor:pointer;'
    + 'box-shadow:0 3px 12px rgba(8,30,50,.22);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);padding:0;'
    + 'font-family:inherit;transition:transform .18s,background .18s}'
    + '#gbQuickNav button:hover{background:rgba(255,255,255,.28)}'
    + '#gbQuickNav button:active{transform:scale(.92)}'
    + '#gbQuickNav svg{width:19px;height:19px;display:block}'
    + '@media(max-width:720px){#gbQuickNav{right:10px;top:calc(62px + env(safe-area-inset-top,0px))}'
    + '#gbQuickNav button{width:36px;height:36px}}';

  var st = document.createElement('style');
  st.setAttribute('data-gb-quicknav', '1');
  st.textContent = CSS;
  document.head.appendChild(st);

  var BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" '
    + 'stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  var HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" '
    + 'stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/>'
    + '<path d="M5.5 9.5V21h13V9.5"/><path d="M10 21v-6h4v6"/></svg>';

  var nav = document.createElement('div');
  nav.id = 'gbQuickNav';
  nav.innerHTML = '<button id="gbNavBack" type="button" title="返回上一页" aria-label="返回上一页">' + BACK + '</button>'
    + '<button id="gbNavHome" type="button" title="回到秘书处并刷新" aria-label="回到秘书处并刷新">' + HOME + '</button>';
  document.body.appendChild(nav);

  function goHome() {
    location.replace(ROOT + '?gbrefresh=' + Date.now());
  }

  document.getElementById('gbNavBack').onclick = function () {
    var ok = false;
    try {
      ok = history.length > 1 && document.referrer
        && new URL(document.referrer).origin === location.origin;
    } catch (e) { ok = false; }
    if (ok) history.back();
    else goHome();
  };
  document.getElementById('gbNavHome').onclick = goHome;
})();
