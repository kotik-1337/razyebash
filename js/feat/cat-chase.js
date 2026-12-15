/* КОТ-ОХОТНИК (№10): 5 кликов по 3D-коту или «кис-кис» — пиксельный котёнок 12 с гоняется за курсором */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (RZ.reduced) return;
  if (RZ.small) return;
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
  if (document.getElementById('rzcc-cat')) return;

  var GRID_W = 16, GRID_H = 12;
  var CSS_W = 64, CSS_H = 48;
  var GAME_MS = 12000;
  var CATCH_DIST = 30;
  var MAX_SPEED = 300;
  var ACCEL = 1400;
  var CLICKS_NEED = 5;
  var CLICK_WINDOW_MS = 6000;

  var PAL = {
    o: '#0d0b12',
    B: '#ff5b1a',
    b: '#c9450e',
    w: '#f5efe2',
    e: '#0d0b12',
    p: '#ff3d9a',
    h: '#ff3d9a'
  };

  var RUN_A = [
    '................',
    '..o.........o...',
    '.oBo.......oBo..',
    '.oBBoooooooBBo..',
    'oBBBBBBBBBBBBBo.',
    'oBBBBBBBBBBBBBo.',
    'oBBeBBBBBeBBBBo.',
    'oBBBBBBpBBBBBBo.',
    '.oBBBBBBBBBBBo..',
    '..oBBBBBBBBBoo..',
    '..oBoo...ooBo...',
    '..oo......oo....'
  ];
  var RUN_B = [
    '................',
    '..o.........o...',
    '.oBo.......oBo..',
    '.oBBoooooooBBo..',
    'oBBBBBBBBBBBBBo.',
    'oBBBBBBBBBBBBBo.',
    'oBBeBBBBBeBBBBo.',
    'oBBBBBBpBBBBBBo.',
    '.oBBBBBBBBBBBo..',
    '..oBBBBBBBBBoo..',
    '...oBoo..ooBo...',
    '....oo....oo....'
  ];
  var HEART = [
    '.h.h.',
    'hhhhh',
    '.hhh.',
    '..h..'
  ];

  var CSS = [
    '#rzcc-cat{position:fixed;left:0;top:0;width:64px;height:48px;display:none;z-index:36;pointer-events:none;' +
      'image-rendering:pixelated;image-rendering:-moz-crisp-edges;image-rendering:crisp-edges;will-change:transform;' +
      'filter:drop-shadow(0 2px 0 rgba(13,11,18,.55))}',
    '.rzcc-say{position:fixed;left:0;top:0;display:none;z-index:37;pointer-events:none;white-space:nowrap;' +
      'font:900 17px/1 Impact,"Arial Black","Sofia Sans Extra Condensed",sans-serif;letter-spacing:.03em;color:#c9ff36;' +
      'text-shadow:2px 2px 0 #0d0b12,-1px -1px 0 #0d0b12,1px -1px 0 #0d0b12,-1px 1px 0 #0d0b12}',
    '.rzcc-say--on{animation:rzcc-say-kf .26s cubic-bezier(.2,1.6,.4,1) both}',
    '@keyframes rzcc-say-kf{0%{opacity:0}100%{opacity:1}}',
    '@media (max-width:700px){.rzcc-say{font-size:14px}}'
  ].join('\n');

  var host = document.body || document.documentElement;
  if (!host) return;

  function injectStyle() {
    if (document.getElementById('rzcc-css')) return;
    try {
      var st = document.createElement('style');
      st.id = 'rzcc-css';
      st.type = 'text/css';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement || host).appendChild(st);
    } catch (e) { /* ок */ }
  }
  injectStyle();

  var cvs = document.createElement('canvas');
  cvs.id = 'rzcc-cat';
  cvs.className = 'rzcc-cat';
  cvs.setAttribute('aria-hidden', 'true');
  host.appendChild(cvs);
  var ctx = null;
  try { ctx = cvs.getContext('2d'); } catch (e) { ctx = null; }
  if (!ctx) {
    if (cvs.parentNode) cvs.parentNode.removeChild(cvs);
    return;
  }

  var sayEl = document.createElement('span');
  sayEl.className = 'rzcc-say';
  sayEl.setAttribute('aria-hidden', 'true');
  host.appendChild(sayEl);

  var UNIT = 4;
  var state = 'idle';
  var rafId = 0;
  var lastT = 0;
  var startAt = 0;
  var stateAt = 0;
  var clickTimes = [];
  var keyBuf = '';
  var cat = { x: 0, y: 0, vx: 0, vy: 0, face: 1, exitDir: 1 };
  var target = { x: 0, y: 0 };
  var lastPtr = { x: null, y: null };

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function sound(name, args) {
    try {
      var a = RZ.audio;
      if (!a || typeof a[name] !== 'function') return;
      if (typeof a.enabled === 'function' && !a.enabled()) return;
      if (typeof a.unavailable === 'function' && a.unavailable()) return;
      a[name].apply(a, args || []);
    } catch (e) { /* звук не критичен */ }
  }

  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    try {
      if (el.closest && el.closest('input,textarea,select,[contenteditable=""],[contenteditable="true"]')) return true;
    } catch (e) { /* ок */ }
    return false;
  }

  /* ---------- канвас и спрайты ---------- */
  function setupCanvas() {
    var dpr = window.devicePixelRatio || 1;
    if (!(dpr > 0)) dpr = 1;
    if (dpr > 1.35) dpr = 1.35;
    UNIT = Math.max(4, Math.ceil(4 * dpr));
    var w = GRID_W * UNIT, h = GRID_H * UNIT;
    if (cvs.width !== w) cvs.width = w;
    if (cvs.height !== h) cvs.height = h;
    try {
      ctx.imageSmoothingEnabled = false;
      ctx.mozImageSmoothingEnabled = false;
      ctx.webkitImageSmoothingEnabled = false;
      ctx.msImageSmoothingEnabled = false;
    } catch (e) { /* ок */ }
  }

  function drawGrid(rows, ox, oy, u, flipped) {
    for (var y = 0; y < GRID_H; y++) {
      var row = rows[y] || '';
      for (var x = 0; x < GRID_W; x++) {
        var col = PAL[row.charAt(x)];
        if (!col) continue;
        ctx.fillStyle = col;
        if (flipped) ctx.fillRect(ox + (GRID_W - 1 - x) * u, oy + y * u, u, u);
        else ctx.fillRect(ox + x * u, oy + y * u, u, u);
      }
    }
  }

  function drawCat(face, frameB) {
    drawGrid(frameB ? RUN_B : RUN_A, 0, 0, UNIT, face < 0);
  }

  function drawHeart(cx, cy, u) {
    ctx.fillStyle = PAL.h;
    for (var y = 0; y < HEART.length; y++) {
      var row = HEART[y];
      for (var x = 0; x < row.length; x++) {
        if (row.charAt(x) === 'h') ctx.fillRect(Math.round(cx) + x * u, Math.round(cy) + y * u, u, u);
      }
    }
  }

  function drawHearts(elapsedSec) {
    var u = Math.round(UNIT * 0.75);
    if (u < 1) u = 1;
    var bob = Math.sin(elapsedSec * 7) * 1.5;
    drawHeart(1 * UNIT, 0, u);
    drawHeart(9 * UNIT + 2, Math.round(-2 + bob), u);
    drawHeart(5 * UNIT + 2, Math.round(1 * UNIT + bob), u);
  }

  function positionSay() {
    sayEl.style.transform = 'translate3d(' + Math.round(cat.x) + 'px,' + Math.round(cat.y - 34) + 'px,0) translate(-50%,-100%)';
  }

  function render(nowMs) {
    if (!ctx) return;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    if (state === 'caught') {
      var e = nowMs - stateAt;
      if (e < 500) {
        var ang = (e / 500) * Math.PI * 2;
        ctx.save();
        ctx.translate(cvs.width / 2, cvs.height / 2);
        ctx.rotate(ang);
        ctx.translate(-cvs.width / 2, -cvs.height / 2);
        drawCat(1, false);
        ctx.restore();
      } else {
        drawCat(cat.face, false);
        drawHearts((e - 500) / 1000);
      }
    } else if (state === 'leave') {
      drawCat(cat.face, Math.floor(nowMs / 95) & 1);
    } else {
      var moving = Math.abs(cat.vx) + Math.abs(cat.vy) > 25;
      drawCat(cat.face, moving ? (Math.floor(nowMs / 110) & 1) : 0);
    }
    var left = Math.round(cat.x - CSS_W / 2);
    var top = Math.round(cat.y - CSS_H / 2);
    cvs.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
    if (sayEl.style.display !== 'none') positionSay();
  }

  function showSay(text) {
    sayEl.textContent = text;
    sayEl.style.display = 'block';
    sayEl.classList.remove('rzcc-say--on');
    void sayEl.offsetWidth;
    sayEl.classList.add('rzcc-say--on');
    positionSay();
  }

  /* ---------- состояния игры ---------- */
  function onCaught(nowMs) {
    state = 'caught';
    stateAt = nowMs;
    cat.vx = 0;
    cat.vy = 0;
    sound('meow', [1.3]);
    try {
      if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(14, cat.x, cat.y);
    } catch (e) { /* ок */ }
    showSay('МЯУ!');
  }

  function onLeave(nowMs) {
    state = 'leave';
    stateAt = nowMs;
    var W = window.innerWidth || 1;
    cat.exitDir = (cat.x < W / 2) ? -1 : 1;
    cat.face = cat.exitDir;
    cat.vx = cat.exitDir * 430;
    cat.vy = -50;
    showSay('мрр…');
  }

  function finish() {
    state = 'idle';
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
    lastT = 0;
    try { ctx.clearRect(0, 0, cvs.width, cvs.height); } catch (e) { /* ок */ }
    cvs.style.display = 'none';
    sayEl.style.display = 'none';
    sayEl.classList.remove('rzcc-say--on');
  }

  function tick(ts) {
    rafId = 0;
    if (state === 'idle') { lastT = 0; return; }
    if (typeof ts !== 'number') ts = Date.now();
    if (lastT && ts - lastT < 31) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    var dt = lastT ? (ts - lastT) / 1000 : 0.033;
    if (dt > 0.08) dt = 0.08;
    if (dt < 0) dt = 0;
    lastT = ts;
    var nowMs = Date.now();
    var W = window.innerWidth || 1;
    var H = window.innerHeight || 1;

    if (state === 'chase') {
      var dx = target.x - cat.x;
      var dy = target.y - cat.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var runMs = nowMs - startAt;
      if (dist < CATCH_DIST) {
        onCaught(nowMs);
      } else if (runMs >= GAME_MS) {
        onLeave(nowMs);
      } else {
        if (dist > 0.001) {
          cat.vx += (dx / dist) * ACCEL * dt;
          cat.vy += (dy / dist) * ACCEL * dt;
        }
        var fr = Math.pow(0.9, dt * 30);
        cat.vx *= fr;
        cat.vy *= fr;
        var sp = Math.sqrt(cat.vx * cat.vx + cat.vy * cat.vy);
        if (sp > MAX_SPEED) {
          cat.vx = (cat.vx / sp) * MAX_SPEED;
          cat.vy = (cat.vy / sp) * MAX_SPEED;
        }
        cat.x += cat.vx * dt;
        cat.y += cat.vy * dt;
        if (runMs > 350) {
          var pad = 26;
          if (cat.x < pad) { cat.x = pad; cat.vx = Math.abs(cat.vx) * 0.35; }
          if (cat.x > W - pad) { cat.x = W - pad; cat.vx = -Math.abs(cat.vx) * 0.35; }
          if (cat.y < pad) { cat.y = pad; cat.vy = Math.abs(cat.vy) * 0.35; }
          if (cat.y > H - pad) { cat.y = H - pad; cat.vy = -Math.abs(cat.vy) * 0.35; }
        }
        if (dx < -4) cat.face = -1;
        else if (dx > 4) cat.face = 1;
      }
    } else if (state === 'caught') {
      if (nowMs - stateAt >= 1350) { finish(); return; }
    } else if (state === 'leave') {
      cat.x += cat.exitDir * 430 * dt;
      cat.y += cat.vy * dt;
      cat.vy *= Math.pow(0.86, dt * 30);
      if (cat.x < -56 || cat.x > W + 56 || nowMs - stateAt > 2500) { finish(); return; }
    }
    render(nowMs);
    rafId = window.requestAnimationFrame(tick);
  }

  function startGame() {
    if (state !== 'idle') return;
    if (RZ.reduced || RZ.small) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    setupCanvas();
    var W = window.innerWidth || 1;
    var H = window.innerHeight || 1;
    var fromLeft = Math.random() < 0.5;
    cat.x = fromLeft ? -24 : W + 24;
    cat.y = H * (0.25 + Math.random() * 0.5);
    cat.vx = fromLeft ? 300 : -300;
    cat.vy = 0;
    cat.face = fromLeft ? 1 : -1;
    cat.exitDir = fromLeft ? -1 : 1;
    if (lastPtr.x !== null && lastPtr.y !== null) {
      target.x = clamp(lastPtr.x, 0, W);
      target.y = clamp(lastPtr.y, 0, H);
    } else {
      target.x = W * 0.5;
      target.y = H * 0.5;
    }
    state = 'chase';
    startAt = Date.now();
    lastT = 0;
    cvs.style.display = 'block';
    sayEl.style.display = 'none';
    sayEl.classList.remove('rzcc-say--on');
    render(startAt);
    if (!rafId) rafId = window.requestAnimationFrame(tick);
  }

  /* ---------- активаторы: клики по коту и «кис-кис» ---------- */
  function onKeyDown(e) {
    if (!e) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isEditable(e.target) || isEditable(document.activeElement)) { keyBuf = ''; return; }
    var k = e.key;
    if (typeof k !== 'string' || k.length !== 1) return;
    k = k.toLowerCase();
    if (!/[а-яёa-z\-]/.test(k)) return;
    keyBuf = (keyBuf + k).slice(-12);
    if (keyBuf.slice(-7) === 'кис-кис' || keyBuf.slice(-7) === 'kis-kis' ||
        keyBuf.slice(-6) === 'кискис' || keyBuf.slice(-6) === 'kiskis') {
      keyBuf = '';
      startGame();
    }
  }

  function onPointerMove(e) {
    if (!e) return;
    var x = e.clientX, y = e.clientY;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    lastPtr.x = x;
    lastPtr.y = y;
    if (state === 'chase') {
      target.x = x;
      target.y = y;
    }
  }

  function onVis() {
    if (document.hidden) {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      lastT = 0;
    } else if (state !== 'idle' && !rafId) {
      lastT = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  var cat3d = document.getElementById('cat3d');
  if (cat3d && cat3d.addEventListener) {
    cat3d.addEventListener('click', function () {
      if (state !== 'idle') return;
      var t = Date.now();
      clickTimes.push(t);
      while (clickTimes.length && t - clickTimes[0] > CLICK_WINDOW_MS) clickTimes.shift();
      if (clickTimes.length >= CLICKS_NEED) {
        clickTimes.length = 0;
        startGame();
      }
    }, { passive: true, capture: true });
  }
  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('keydown', onKeyDown, { passive: true });
  document.addEventListener('visibilitychange', onVis, false);
})();
