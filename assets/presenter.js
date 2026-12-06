/* 발표자 보기 (PPT 발표자 노트 방식)
 * P 키 또는 오른쪽 아래 '발표자' 버튼 -> 새 창. 두 창은 BroadcastChannel로 양방향 동기화(장 번호 + 빌드 단계).
 * 슬라이드 쪽에서 window.__deck / window.__deckHook 두 가지만 연결해 둔 상태에서 동작한다.
 * 모드: main(원래 창) / presenter(?presenter=1, 발표자 창) / thumb(?thumb=1, 발표자 창 안의 축소본)
 */
(function () {
  'use strict';
  var D = window.__deck;
  if (!D) return;
  var q = new URLSearchParams(location.search);
  var MODE = q.get('presenter') ? 'presenter' : (q.get('thumb') ? 'thumb' : 'main');
  var BASE = location.pathname.replace(/index\.html$/, '');
  var CH = 'aice-presenter:' + BASE;
  var ID = Math.random().toString(36).slice(2);
  var applying = false;
  var N = D.slides.length;
  var ch = null;
  try { ch = new BroadcastChannel(CH); } catch (e) { ch = null; }

  function css(t) { var s = document.createElement('style'); s.textContent = t; document.head.appendChild(s); }

  /* ---------- 축소본(thumb): 부모 창이 보내는 명령만 따른다 ---------- */
  if (MODE === 'thumb') {
    css('#pg,#nav,#hot,#notes,.pbtn{display:none!important}html,body{overflow:hidden}');
    window.addEventListener('message', function (e) {
      var m = e.data;
      if (!m || m.t !== 'show') return;
      applying = true;
      try { D.set(m.i, m.b, false); } finally { applying = false; }
    });
    window.__deckHook = function () {};
    try { parent.postMessage({ t: 'thumb-ready' }, '*'); } catch (e2) {}
    return;
  }

  /* ---------- 동기화 ---------- */
  function send(i, b) {
    if (ch) ch.postMessage({ t: 'state', i: i, b: b, from: ID });
  }
  window.__deckHook = function (i, b) {
    if (applying) return;
    send(i, b);
    if (MODE === 'presenter') ui(i, b);
  };
  if (ch) {
    ch.onmessage = function (e) {
      var m = e.data;
      if (!m || m.from === ID) return;
      if (m.t === 'state') {
        var cur = D.state(), anim = false;
        if (m.i === cur.i && m.b === cur.b + 1) anim = true;
        if (m.i === cur.i + 1 && m.b === 0) anim = true;
        applying = true;
        try { D.set(m.i, m.b, anim); } finally { applying = false; }
        if (MODE === 'presenter') ui(m.i, m.b);
      } else if (m.t === 'hello') {
        var s = D.state();
        send(s.i, s.b);
      }
    };
  }

  /* ---------- 원래 창: 버튼 + P 키 ---------- */
  var pw = null;
  function openPresenter() {
    if (pw && !pw.closed) { pw.focus(); return; }
    var s = D.state();
    pw = window.open(location.pathname + '?presenter=1#' + (s.i + 1), 'aice-presenter-' + BASE, 'popup=yes,width=1280,height=800');
    if (pw) { try { pw.focus(); } catch (e) {} }
  }

  if (MODE === 'main') {
    css('.pbtn{position:absolute;right:254px;bottom:16px;height:44px;padding:0 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink2);font:inherit;font-size:20px;cursor:pointer;opacity:0;transition:opacity .25s;z-index:6}' +
        '#hot:hover~.pbtn,.pbtn:hover,.pbtn:focus-visible{opacity:1}');
    var stage = document.getElementById('stage');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pbtn';
    btn.id = 'pbtn';
    btn.setAttribute('aria-label', '발표자 보기 (P)');
    btn.textContent = '발표자';
    btn.addEventListener('click', function (e) { e.stopPropagation(); btn.blur(); openPresenter(); });
    stage.appendChild(btn);
    addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'p' || e.key === 'P') { e.preventDefault(); openPresenter(); }
    });
    return;
  }

  /* ---------- 발표자 창 ---------- */
  var titles = D.titles || [];
  css(
    'html,body{margin:0;height:100%;overflow:hidden;background:#14161a}' +
    '#pv{position:fixed;inset:0;z-index:9999;background:#14161a;color:#f2f3f5;font-family:Pretendard Variable,Pretendard,system-ui,sans-serif;display:flex;flex-direction:column}' +
    '#pv *{box-sizing:border-box}' +
    '#pv .top{display:flex;align-items:center;gap:20px;padding:12px 22px;border-bottom:1px solid #2b2f36;flex:none}' +
    '#pv .no{font-size:34px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}' +
    '#pv .no small{font-size:20px;color:#9aa1ad;font-weight:600;margin-left:6px}' +
    '#pv .ttl{flex:1;min-width:0;font-size:20px;color:#b9bfca;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#pv .tm{font-size:34px;font-weight:700;font-variant-numeric:tabular-nums;min-width:120px;text-align:right}' +
    '#pv .tb{display:flex;gap:8px}' +
    '#pv button{font:inherit;font-size:18px;padding:8px 16px;border-radius:10px;border:1px solid #3a3f48;background:#232730;color:#f2f3f5;cursor:pointer}' +
    '#pv button:hover{background:#2d3340}' +
    '#pv .main{flex:1;min-height:0;display:flex;gap:22px;padding:14px 22px;overflow:hidden}' +
    '#pv .lc{flex:none;width:min(42vw,calc((100vh - 300px) * 8 / 9));display:flex;flex-direction:column;gap:12px;min-height:0}' +
    '#pv .lb{font-size:16px;color:#9aa1ad;letter-spacing:.06em;margin-bottom:4px}' +
    '#pv .th{width:100%;aspect-ratio:16/9;border:2px solid #3a3f48;border-radius:10px;overflow:hidden;background:#fff;position:relative}' +
    '#pv .th.cur{border-color:#6ea8ff}' +
    '#pv .th iframe{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none}' +
    '#pv .nt{flex:1;min-width:0;overflow:auto;padding:4px 8px 4px 0}' +
    '#pv .nt p{margin:0 0 .75em;font-size:clamp(22px,2.6vw,38px);line-height:1.5;font-weight:600;letter-spacing:-.01em}' +
    '#pv .nt p.q{background:#2f2a14;color:#ffe08a;border-left:6px solid #f5c542;padding:.35em .6em;border-radius:6px}' +
    '#pv .nt p.empty{color:#6b7280;font-weight:500}' +
    '#pv .bot{display:flex;gap:14px;padding:12px 22px 16px;border-top:1px solid #2b2f36;flex:none}' +
    '#pv .bot button{flex:1;font-size:24px;padding:12px}' +
    '#pv .bot .step{flex:none;align-self:center;color:#9aa1ad;font-size:18px;min-width:110px;text-align:center}'
  );

  var pv = document.createElement('div');
  pv.id = 'pv';
  pv.innerHTML =
    '<div class="top"><div class="no" id="pv-no"></div><div class="ttl" id="pv-ttl"></div>' +
    '<div class="tm" id="pv-tm">00:00</div><div class="tb"><button type="button" id="pv-tp">일시정지</button><button type="button" id="pv-tr">0부터</button></div></div>' +
    '<div class="main"><div class="lc">' +
    '<div><div class="lb">지금 화면</div><div class="th cur"><iframe id="pv-f0" tabindex="-1" title="현재 장"></iframe></div></div>' +
    '<div><div class="lb">다음 장</div><div class="th"><iframe id="pv-f1" tabindex="-1" title="다음 장"></iframe></div></div>' +
    '</div><div class="nt" id="pv-nt"></div></div>' +
    '<div class="bot"><button type="button" id="pv-pr">&#8592; 이전</button><div class="step" id="pv-st"></div><button type="button" id="pv-nx">다음 &#8594;</button></div>';
  document.body.appendChild(pv);
  document.title = '발표자 보기 · ' + document.title;

  var $ = function (id) { return document.getElementById(id); };
  var f0 = $('pv-f0'), f1 = $('pv-f1');
  var ready = { 0: false, 1: false };
  f0.src = location.pathname + '?thumb=1#1';
  f1.src = location.pathname + '?thumb=1#1';
  var last = { i: -1, b: -1 };

  function post(f, i, b) {
    try { f.contentWindow.postMessage({ t: 'show', i: i, b: b }, '*'); } catch (e) {}
  }
  function push() {
    var i = last.i, b = last.b;
    if (ready[0]) post(f0, i, b);
    if (ready[1]) post(f1, Math.min(N - 1, i + 1), 0);
  }
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.t !== 'thumb-ready') return;
    if (e.source === f0.contentWindow) ready[0] = true;
    if (e.source === f1.contentWindow) ready[1] = true;
    push();
  });

  function ui(i, b) {
    last = { i: i, b: b };
    $('pv-no').innerHTML = (i + 1) + '<small>/ ' + N + '</small>';
    $('pv-ttl').textContent = titles[i] || '';
    var nb = D.builds(D.slides[i]);
    $('pv-st').textContent = nb ? ('단계 ' + b + ' / ' + nb) : '';
    $('pv-pr').disabled = (i === 0 && b === 0);
    $('pv-nx').disabled = (i === N - 1 && b >= nb);
    var box = $('pv-nt');
    box.innerHTML = '';
    var txt = (D.notes[i] || '').split('\n').filter(Boolean);
    if (!txt.length) { var p0 = document.createElement('p'); p0.className = 'empty'; p0.textContent = '(이 장의 대사 없음)'; box.appendChild(p0); }
    txt.forEach(function (t) {
      var p = document.createElement('p');
      if (t.indexOf('[질문]') === 0) p.className = 'q';
      p.textContent = t;
      box.appendChild(p);
    });
    box.scrollTop = 0;
    push();
    $('pv-f1').parentNode.style.visibility = (i >= N - 1) ? 'hidden' : 'visible';
  }

  $('pv-nx').addEventListener('click', function () { this.blur(); D.next(); });
  $('pv-pr').addEventListener('click', function () { this.blur(); D.prev(); });

  /* 경과 시간 */
  var t0 = Date.now(), acc = 0, running = true;
  function fmt(ms) {
    var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    return (h ? h + ':' : '') + z(m) + ':' + z(r);
  }
  function tick() { $('pv-tm').textContent = fmt(acc + (running ? Date.now() - t0 : 0)); }
  setInterval(tick, 500); tick();
  $('pv-tp').addEventListener('click', function () {
    this.blur();
    if (running) { acc += Date.now() - t0; running = false; this.textContent = '다시 시작'; }
    else { t0 = Date.now(); running = true; this.textContent = '일시정지'; }
    tick();
  });
  $('pv-tr').addEventListener('click', function () { this.blur(); acc = 0; t0 = Date.now(); tick(); });

  /* 처음 열릴 때: 원래 창의 현재 단계를 받아 온다 */
  var s0 = D.state();
  ui(s0.i, s0.b);
  if (ch) ch.postMessage({ t: 'hello', from: ID });
})();
