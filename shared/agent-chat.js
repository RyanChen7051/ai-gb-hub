/* AI GB · 各 AI 员工页右下角对话组件 (shared/agent-chat.js)
 * ------------------------------------------------------------
 * 自包含：注入样式、悬浮球与对话面板，不依赖页面 CSS。
 * 复用 Sales 已验证的交互：异步提问 -> 组装 mailto -> WorkBuddy 智能体邮箱。
 * Sales 页已有原生对话面板（#chatFab），本脚本自动跳过，避免重影。
 */
(function () {
  'use strict';
  if (document.getElementById('chatFab') || document.getElementById('gbacFab')) return;

  var ROOT = './';
  try {
    var self = document.currentScript;
    if (!self || !self.src) {
      var all = document.querySelectorAll('script[src*="agent-chat.js"]');
      self = all[all.length - 1];
    }
    if (self && self.src) {
      ROOT = new URL(self.src, location.href).pathname.replace(/shared\/[^\/]*$/, '');
    }
  } catch (e) { ROOT = './'; }
  if (ROOT.charAt(ROOT.length - 1) !== '/') ROOT += '/';

  var path = location.pathname;
  var agent = /\/sales\//.test(path) ? 'AI GB-Sales'
    : /\/marketing\//.test(path) ? 'AI GB-Marketing'
    : /\/rd\//.test(path) ? 'AI GB-RD'
    : /\/pm\//.test(path) ? 'AI GB-PM'
    : /\/as\//.test(path) ? 'AI GB-AS'
    : /\/fin\//.test(path) ? 'AI GB-Fin'
    : 'AI GB-Team';

  var QUICK = {
    'AI GB-Team': ['今天各线有什么卡点？', '把昨日战报补给我', '有哪些事需要我拍板？'],
    'AI GB-Marketing': ['今天有哪些新的合作对象？', '下一批合作信拟好了吗？', '把德国俱乐部名单整理成表'],
    'AI GB-RD': ['本周图纸台账更新了吗？', '有哪些新的专利信号？', '需要我拍板的技术风险有哪些？'],
    'AI GB-PM': ['项目排期有延误吗？', '把燃尽图更新一版', '本周里程碑清单发我'],
    'AI GB-AS': ['今天有客诉吗？', '把未回复客户列出来', '退信清单更新了吗？'],
    'AI GB-Fin': ['今日汇率与关税要点', '有哪些政策今天生效？', '把成本测算口径给我'],
    'AI GB-Sales': ['今天有哪些新线索？', '把待发邮件列出来', '现在有哪些事需要我拍板？']
  };
  var ADDRESS = 'eyku5737@agent.qq.com';

  var CSS = ''
    + '#gbacFab{position:fixed;right:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:58px;height:58px;'
    + 'border-radius:50%;background:linear-gradient(135deg,#123a5e,#23669c);color:#fff;border:none;'
    + 'box-shadow:0 6px 22px rgba(18,58,94,.42);display:flex;align-items:center;justify-content:center;'
    + 'cursor:pointer;z-index:900;transition:transform .2s;padding:0;-webkit-tap-highlight-color:transparent}'
    + '#gbacFab:active{transform:scale(.92)}'
    + '#gbacFab svg{width:26px;height:26px;display:block}'
    + '#gbacFab .dotc{position:absolute;top:3px;right:3px;width:11px;height:11px;background:#5ad89a;'
    + 'border:2px solid #fff;border-radius:50%}'
    + '.gbac-panel{position:fixed;right:18px;bottom:calc(88px + env(safe-area-inset-bottom,0px));'
    + 'width:min(380px,calc(100vw - 36px));height:min(560px,calc(100vh - 150px));background:#fff;'
    + 'border:1px solid #dde5ee;border-radius:16px;box-shadow:0 14px 44px rgba(12,34,56,.28);'
    + 'z-index:901;display:none;flex-direction:column;overflow:hidden;color:#16212e}'
    + '.gbac-panel.show{display:flex;animation:gbacPop .18s ease-out}'
    + '@keyframes gbacPop{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}'
    + '.gbac-hd{background:linear-gradient(135deg,#0f3252,#1d5486);color:#fff;padding:13px 15px;'
    + 'display:flex;align-items:center;gap:10px;flex:0 0 auto}'
    + '.gbac-hd .av{width:36px;height:36px;border-radius:50%;background:#fff;display:flex;'
    + 'align-items:center;justify-content:center;flex:0 0 auto}'
    + '.gbac-hd .av img{width:30px;height:30px;border-radius:50%}'
    + '.gbac-hd .ti b{font-size:14px;display:block}'
    + '.gbac-hd .ti span{font-size:10.5px;color:#bcd3e6;display:flex;align-items:center;gap:5px}'
    + '.gbac-hd .x{margin-left:auto;background:rgba(255,255,255,.15);border:none;color:#fff;'
    + 'width:28px;height:28px;border-radius:50%;font-size:17px;cursor:pointer;line-height:1}'
    + '.gbac-intro{margin:10px 12px 4px;background:#eef5fb;border:1px solid #d3e4f2;border-radius:9px;'
    + 'padding:9px 11px;font-size:11.3px;color:#33526f;line-height:1.55;flex:0 0 auto}'
    + '.gbac-msgs{flex:1 1 auto;overflow-y:auto;padding:8px 12px;background:#f7f9fc}'
    + '.gbac-msg{max-width:88%;padding:8px 11px;border-radius:12px;font-size:12.5px;line-height:1.55;'
    + 'margin:7px 0;word-break:break-word}'
    + '.gbac-msg.bot{background:#fff;border:1px solid #dde5ee;border-bottom-left-radius:3px;color:#2c3e50}'
    + '.gbac-msg.me{background:#1d5486;color:#fff;border-bottom-right-radius:3px;margin-left:auto}'
    + '.gbac-msg .mt{font-size:9.5px;opacity:.65;display:block;margin-top:3px}'
    + '.gbac-quick{padding:6px 12px 2px;display:flex;gap:6px;flex-wrap:wrap;flex:0 0 auto}'
    + '.gbac-quick button{background:#eef2f7;border:1px solid #dde5ee;color:#1d5486;font-size:10.8px;'
    + 'padding:5px 9px;border-radius:14px;cursor:pointer;font-family:inherit}'
    + '.gbac-input{padding:9px 12px 12px;border-top:1px solid #dde5ee;display:flex;gap:7px;flex:0 0 auto}'
    + '.gbac-input textarea{flex:1;resize:none;height:40px;border:1px solid #dde5ee;border-radius:9px;'
    + 'padding:9px 10px;font-family:inherit;font-size:12.5px;line-height:1.4;outline:none;color:#16212e}'
    + '.gbac-input button{background:#123a5e;color:#fff;border:none;border-radius:9px;padding:0 14px;'
    + 'font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit;flex:0 0 auto}'
    + '#gbacToast{position:fixed;left:50%;bottom:calc(110px + env(safe-area-inset-bottom,0px));'
    + 'transform:translateX(-50%) translateY(8px);background:rgba(18,58,94,.94);color:#fff;'
    + 'padding:9px 14px;border-radius:9px;font-size:12px;z-index:1004;opacity:0;pointer-events:none;'
    + 'transition:opacity .2s,transform .2s}'
    + '#gbacToast.show{opacity:1;transform:translateX(-50%)}'
    + '@media(max-width:720px){#gbacFab{bottom:calc(86px + env(safe-area-inset-bottom,0px))}'
    + '.gbac-panel{bottom:calc(150px + env(safe-area-inset-bottom,0px));height:min(520px,calc(100vh - 230px))}}';

  function mount() {
    if (document.getElementById('gbacFab')) return;
    var st = document.createElement('style');
    st.setAttribute('data-gbac', '1');
    st.textContent = CSS;
    document.head.appendChild(st);

    var fab = document.createElement('button');
    fab.id = 'gbacFab';
    fab.className = 'chat-fab';
    fab.type = 'button';
    fab.title = '和 ' + agent + ' 对话';
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">'
      + '<path d="M21 11.5a8.4 8.4 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.4 8.4 0 01-3.8-.9L3 21l1.9-5.7'
      + 'a8.4 8.4 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.4 8.4 0 013.8-.9h.5a8.5 8.5 0 018 8v.5z"/></svg>'
      + '<span class="dotc"></span>';

    var panel = document.createElement('div');
    panel.className = 'gbac-panel';
    panel.innerHTML = '<div class="gbac-hd">'
      + '<div class="av"><img src="' + ROOT + 'assets/icon-512.png" alt=""></div>'
      + '<div class="ti"><b>和 ' + agent + ' 对话</b><span>WorkBuddy 智能体 · 异步</span></div>'
      + '<button class="x" id="gbacClose" type="button" title="关闭">×</button></div>'
      + '<div class="gbac-intro">你的问题将发给绑定的 WorkBuddy 智能体邮箱，由 ' + agent
      + ' 读取并回复到你的邮箱。这是异步对话，非即时秒回——请留意查收。</div>'
      + '<div class="gbac-msgs" id="gbacMsgs"></div>'
      + '<div class="gbac-quick" id="gbacQuick"></div>'
      + '<div class="gbac-input"><textarea id="gbacText" placeholder="输入你想问 ' + agent + ' 的问题…"></textarea>'
      + '<button id="gbacSend" type="button">发送</button></div>';

    var toast = document.createElement('div');
    toast.id = 'gbacToast';
    document.body.appendChild(fab);
    document.body.appendChild(panel);
    document.body.appendChild(toast);

    var msgs = document.getElementById('gbacMsgs');
    var text = document.getElementById('gbacText');
    var quick = document.getElementById('gbacQuick');
    var n = 0;

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    }
    function stamp(who) {
      return '<span class="mt">' + who + ' · ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) + '</span>';
    }
    function bot(html) {
      var d = document.createElement('div');
      d.className = 'gbac-msg bot';
      d.innerHTML = html + stamp(agent);
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
    }
    function me(t) {
      var d = document.createElement('div');
      d.className = 'gbac-msg me';
      d.innerHTML = esc(t) + stamp('我');
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
    }
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { toast.classList.remove('show'); }, 2600);
    }
    function today() {
      var d = new Date();
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }
    function submit() {
      var q = text.value.trim();
      if (!q) return;
      me(q);
      text.value = '';
      var date = today();
      var subj = '[' + agent + '提问] ' + date;
      var body = [
        '【来源】' + agent + '汇报中心（右下角对话组件）',
        '【页面】' + location.href,
        '【日期】' + date,
        '',
        '【我的问题】',
        q,
        '',
        '—— 请 ' + agent + ' 处理后回复本邮件。——'
      ].join('\n');
      bot('已为你准备好提问。<br>接下来请在弹出的邮件客户端里点「发送」——我会从 WorkBuddy 智能体邮箱收到并回复到你邮箱。'
        + '<br><span style="color:#7a8b9c;font-size:11px">若没弹出，可点下方「复制问题」后发到 ' + ADDRESS + '。</span>');
      var cid = 'gbacCopy' + (++n);
      var cp = document.createElement('div');
      cp.className = 'gbac-msg bot';
      cp.innerHTML = '<button id="' + cid + '" style="background:#eef2f7;border:1px solid #dde5ee;'
        + 'border-radius:7px;padding:6px 11px;font-size:11.5px;color:#123a5e;cursor:pointer;font-family:inherit">复制问题</button>';
      msgs.appendChild(cp);
      msgs.scrollTop = msgs.scrollHeight;
      document.getElementById(cid).onclick = function () {
        var payload = '收件人：' + ADDRESS + '\n主题：' + subj + '\n\n' + body;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(payload).then(function () { showToast('已复制，请粘贴到邮件发送'); });
        } else {
          showToast('请长按选择文本复制');
        }
      };
      window.location.href = 'mailto:' + ADDRESS
        + '?subject=' + encodeURIComponent(subj)
        + '&body=' + encodeURIComponent(body);
    }

    (QUICK[agent] || []).forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = q;
      b.onclick = function () { submitWith(q); };
      quick.appendChild(b);
    });
    function submitWith(q) { text.value = q; submit(); }

    document.getElementById('gbacSend').onclick = submit;
    text.onkeydown = function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
    };
    fab.onclick = function () {
      panel.classList.toggle('show');
      if (panel.classList.contains('show')) text.focus();
    };
    document.getElementById('gbacClose').onclick = function () { panel.classList.remove('show'); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') panel.classList.remove('show');
    });

    bot('你好，我是 GunBase 的 ' + agent + '。有什么问题需要我处理？<br>'
      + '<span style="color:#7a8b9c;font-size:11px">提问会通过邮件发送到 WorkBuddy 智能体，我读取后回复到你的邮箱。</span>');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
