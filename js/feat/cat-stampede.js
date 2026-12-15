/* КОТОПОТОП (секрет «МЯУ»): набери «мяу»/«meow» — по экрану несётся стадо из 14 пиксельных котов */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;
  if (RZ.reduced) return;
  var host = document.body || document.documentElement;
  if (!host || !document.createElement) return;

  var CAT_COUNT = 14;
  var RUN_S = 3.5;
  var COOLDOWN_MS = 20000;
  var BONUS_HITS = 5;
  var BONUS_WINDOW_MS = 3500;
  var LANES = [0.10, 0.24, 0.38, 0.52, 0.65, 0.78, 0.90];

  /* собственные 8-битные спрайты бега, 16×12, два кадра */
  var RUN_A = [
    '................',
    '.....o....o.....',
    '....oBo..oBo....',
    '....oBBBBBBo....',
    '....oBeBBeBo....',
    '....oBBppBBo....',
    '..oooBBBBBBo....',
    '.oBBBBBBBBbo....',
    'oBoBBwwBBBbo....',
    '.oBBBBBBBo......',
    'oBo..oBo..oBo...',
    'oo...oo...oo....'
  ];
  var RUN_B = [
    '................',
    '.....o....o.....',
    '....oBo..oBo....',
    '....oBBBBBBo....',
    '....oBeBBeBo....',
    '....oBBppBBo....',
    '..oooBBBBBBo....',
    '.oBBBBBBBBbo....',
    'oBoBBwwBBBbo....',
    '.oBBBBBBBo......',
    '..oBo.oBo.oBo...',
    '..oo..oo..oo....'
  ];
  var PALS = [
    { o: '#0b0910', B: '#ff8c2e', b: '#c95a0e', w: '#ffe9c9', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#b9b3a6', b: '#7f796e', w: '#f5efe2', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#f5efe2', b: '#b9b2a4', w: '#ffffff', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#8f9bff', b: '#4453e0', w: '#e8ebff', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#c9ff36', b: '#7fbf14', w: '#f5efe2', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#2de2ff', b: '#0a8fb8', w: '#eaffff', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#ff3dd0', b: '#b01a8a', w: '#ffe6fa', e: '#17131f', p: '#ffe600' },
    { o: '#0b0910', B: '#ffe600', b: '#c9a800', w: '#fff8c2', e: '#17131f', p: '#ff3d2a' },
    { o: '#0b0910', B: '#ff3d2a', b: '#a81f10', w: '#ffd9d2', e: '#17131f', p: '#ffe600' }
  ];

  var CSS = '' +
    '#rzf-stamp-canvas{position:fixed;left:0;top:0;width:100%;height:100%;z-index:45;pointer-events:none;display:block;image-rendering:pixelated;image-rendering:-moz-crisp-edges}' +
    '.rzf-stamp-hud{position:fixed;left:50%;top:12%;transform:translate(-50%,-50%) rotate(-2deg);z-index:46;pointer-events:none;margin:0;padding:0;' +
    'font-family:Impact,"Arial Black","Sofia Sans Extra Condensed",sans-serif;font-size:26px;font-size:clamp(18px,4vw,52px);line-height:1;letter-spacing:.02em;' +
    'text-align:center;white-space:nowrap;color:#c9ff36;text-transform:uppercase;' +
    'text-shadow:-2px -2px 0 #0d0b12,2px -2px 0 #0d0b12,-2px 2px 0 #0d0b12,2px 2px 0 #0d0b12,4px 4px 0 #0d0b12,0 0 22px rgba(201,255,54,.7);' +
    'opacity:0;visibility:hidden}' +
    '.rzf-stamp-hud.rzf-stamp-on{visibility:visible;animation:rzf-stamp-blink .24s steps(1,end) infinite}' +
    '@keyframes rzf-stamp-blink{0%,100%{opacity:1;color:#c9ff36}50%{opacity:.6;color:#ff5b1a}}' +
    '.rzf-stamp-bonus{position:fixed;left:50%;top:26%;transform:translate(-50%,-50%) rotate(-2deg);z-index:46;pointer-events:none;margin:0;' +
    'font-family:Impact,"Arial Black","Sofia Sans Extra Condensed",sans-serif;font-size:36px;font-size:clamp(24px,5.4vw,68px);line-height:1;letter-spacing:.02em;' +
    'white-space:nowrap;color:#ffe600;' +
    'text-shadow:-2px -2px 0 #0d0b12,2px -2px 0 #0d0b12,-2px 2px 0 #0d0b12,2px 2px 0 #0d0b12,4px 4px 0 #0d0b12,0 0 24px rgba(255,61,154,.85);' +
    'opacity:0;visibility:hidden}' +
    '.rzf-stamp-bonus.rzf-stamp-on{visibility:visible;animation:rzf-stamp-pop .55s cubic-bezier(.2,1.5,.4,1) both}' +
    '@keyframes rzf-stamp-pop{0%{opacity:0;transform:translate(-50%,-50%) scale(.35) rotate(-9deg)}' +
    '55%{opacity:1;transform:translate(-50%,-50%) scale(1.14) rotate(3deg)}' +
    '100%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-2deg)}}' +
    '@media (max-width:700px){.rzf-stamp-hud{top:10%;font-size:15px;font-size:clamp(15px,4.6vw,28px)}' +
    '.rzf-stamp-bonus{top:22%;font-size:22px;font-size:clamp(22px,6vw,40px)}}';

  var canvas = null;
  var ctx = null;
  var hudEl = null;
  var bonusEl = null;
  var W = 1;
  var H = 1;
  var dpr = 1;
  var running = false;
  var rafId = 0;
  var lastT = 0;
  var runStart = 0;
  var cooldownUntil = 0;
  var cats = [];
  var hitTimes = [];
  var bonusDone = false;
  var meowTimer = 0;
  var bonusTimer = 0;
  var logoTaps = [];
  var keyBuf = '';

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function injectStyle() {
    if (document.getElementById('rzf-stamp-style')) return;
    try {
      var st = document.createElement('style');
      st.id = 'rzf-stamp-style';
      st.type = 'text/css';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement || host).appendChild(st);
    } catch (e) { /* ок */ }
  }

  function measure() {
    W = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 1;
    H = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 1;
    if (W < 1) W = 1;
    if (H < 1) H = 1;
    var d = window.devicePixelRatio || 1;
    if (!(d > 0)) d = 1;
    if (d > 1.35) d = 1.35;
    dpr = d;
    if (!canvas || !ctx) return;
    var cw = Math.max(1, Math.round(W * dpr));
    var ch = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    try {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.mozImageSmoothingEnabled = false;
      ctx.webkitImageSmoothingEnabled = false;
      ctx.msImageSmoothingEnabled = false;
    } catch (e) { /* ок */ }
  }

  function buildSprite(pal, rows, scale) {
    var cv = document.createElement('canvas');
    cv.width = 16 * scale;
    cv.height = 12 * scale;
    var g = null;
    try { g = cv.getContext('2d'); } catch (e) { g = null; }
    if (!g) return cv;
    for (var y = 0; y < 12; y++) {
      var row = rows[y] || '';
      for (var x = 0; x < 16; x++) {
        var col = pal[row.charAt(x)];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return cv;
  }

  function spawnCats() {
    var list = [];
    var small = !!RZ.small;
    var baseSpeed = (W + 220) / (RUN_S * 0.85);
    for (var i = 0; i < CAT_COUNT; i++) {
      var scale = small ? (Math.random() < 0.55 ? 2 : 3) : (3 + ((Math.random() * 3) | 0));
      var pal = PALS[i % PALS.length];
      var w = 16 * scale;
      var h = 12 * scale;
      var laneFrac = LANES[i % LANES.length] + (Math.random() - 0.5) * 0.05;
      laneFrac = clamp(laneFrac, 0.02, 0.96);
      var laneY = h + 8 + laneFrac * Math.max(10, H - h - 16);
      var x0;
      if (i % 4 === 0) {
        x0 = W * (0.05 + 0.155 * (i / 4)) + (Math.random() - 0.5) * W * 0.05;
      } else {
        x0 = -w - (0.03 + Math.random() * 0.5) * W;
      }
      var speed = baseSpeed * (0.88 + Math.random() * 0.24);
      var need;
      if (i % 4 === 0) {
        need = (W + w - x0) / (RUN_S * 0.88);
      } else {
        need = (W + w - x0) / (RUN_S * 1.05);
      }
      if (need > speed) speed = need;
      list.push({
        x0: x0,
        speed: speed,
        w: w,
        h: h,
        laneFrac: laneFrac,
        laneY: laneY,
        pitch: 0.8 + Math.random() * 0.6,
        animOff: Math.random(),
        animRate: 6.5 + Math.random() * 3,
        hopW: 4.5 + Math.random() * 2.4,
        hopP: Math.random() * 6.283,
        hopAmp: h * (0.5 + Math.random() * 0.65),
        sprites: [buildSprite(pal, RUN_A, scale), buildSprite(pal, RUN_B, scale)],
        cx: -9999,
        cy: -9999,
        hit: false,
        popT: 0,
        sayT: 0.25 + Math.random() * 0.6
      });
    }
    return list;
  }

  function soundMeow(p) {
    try {
      var a = RZ.audio;
      if (!a || typeof a.meow !== 'function') return;
      if (typeof a.enabled === 'function' && !a.enabled()) return;
      if (typeof a.unavailable === 'function' && a.unavailable()) return;
      if (typeof p !== 'number' || !isFinite(p)) p = 1;
      a.meow(clamp(p, 0.8, 1.4));
    } catch (e) { /* звук не критичен */ }
  }

  function soundBonus() {
    try {
      var a = RZ.audio;
      if (!a) return;
      if (typeof a.enabled === 'function' && !a.enabled()) return;
      if (typeof a.unavailable === 'function' && a.unavailable()) return;
      if (typeof a.ding === 'function') a.ding();
      if (typeof a.sparkle === 'function') a.sparkle();
    } catch (e) { /* ок */ }
  }

  function showBonus(x, y) {
    var bx = (typeof x === 'number' && isFinite(x)) ? x : W * 0.5;
    var by = (typeof y === 'number' && isFinite(y)) ? y : H * 0.4;
    try {
      if (typeof RZ.confettiBurst === 'function') {
        RZ.confettiBurst(90, bx, by);
        RZ.confettiBurst(60, W * 0.5, H * 0.32);
      }
    } catch (e) { /* ок */ }
    soundBonus();
    if (bonusEl) {
      bonusEl.classList.remove('rzf-stamp-on');
      void bonusEl.offsetWidth;
      bonusEl.classList.add('rzf-stamp-on');
      window.clearTimeout(bonusTimer);
      bonusTimer = window.setTimeout(function () {
        if (bonusEl) bonusEl.classList.remove('rzf-stamp-on');
      }, 1700);
    }
  }

  function registerHit(cat, px, py) {
    if (cat.hit) return;
    cat.hit = true;
    cat.popT = 0.28;
    cat.sayT = 0.6;
    soundMeow(cat.pitch * (0.9 + Math.random() * 0.25));
    var now = Date.now();
    hitTimes.push(now);
    while (hitTimes.length && now - hitTimes[0] > BONUS_WINDOW_MS) hitTimes.shift();
    if (!bonusDone && hitTimes.length >= BONUS_HITS) {
      bonusDone = true;
      showBonus(px, py);
    }
  }

  function tick(ts) {
    rafId = 0;
    if (!running) { lastT = 0; return; }
    if (typeof ts !== 'number') ts = Date.now();
    if (lastT && ts - lastT < 31) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    var dt = lastT ? (ts - lastT) / 1000 : 0.016;
    if (dt > 0.08) dt = 0.08;
    if (dt < 0) dt = 0;
    lastT = ts;
    if (!runStart) runStart = ts;
    var elapsed = (ts - runStart) / 1000;
    if (elapsed < 0) elapsed = 0;
    if (elapsed >= RUN_S || !ctx) { endRun(); return; }

    ctx.clearRect(0, 0, W, H);

    meowTimer -= dt;
    if (meowTimer <= 0) {
      meowTimer = 0.16 + Math.random() * 0.3;
      var seen = [];
      for (var mi = 0; mi < cats.length; mi++) {
        var mc = cats[mi];
        if (!mc) continue;
        var mx = mc.x0 + mc.speed * elapsed;
        if (mx + mc.w > 0 && mx < W) seen.push(mc);
      }
      if (seen.length) {
        var mcat = seen[(Math.random() * seen.length) | 0];
        mcat.sayT = 0.55;
        soundMeow(mcat.pitch);
      }
    }

    var small = !!RZ.small;
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      if (!c) continue;
      if (c.popT > 0) { c.popT -= dt; if (c.popT < 0) c.popT = 0; }
      if (c.sayT > 0) { c.sayT -= dt; if (c.sayT < 0) c.sayT = 0; }
      var x = c.x0 + c.speed * elapsed;
      c.cx = x;
      if (x > W + 4 || x + c.w < -4) {
        c.cy = -9999;
        continue;
      }
      var hop = Math.sin(elapsed * c.hopW + c.hopP);
      if (hop < 0) hop = 0;
      hop *= c.hopAmp;
      if (c.popT > 0) hop += Math.sin((1 - c.popT / 0.28) * Math.PI) * c.h * 0.5;
      var y = c.laneY - c.h - hop;
      c.cy = y;
      var frame = Math.floor((elapsed + c.animOff) * c.animRate) & 1;
      var img = c.sprites[frame] || c.sprites[0];
      if (img) ctx.drawImage(img, Math.round(x), Math.round(y));
      if (c.sayT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, c.sayT / 0.18);
        ctx.font = '900 ' + (small ? 13 : 17) + 'px Impact,"Arial Black","Sofia Sans Extra Condensed",sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0d0b12';
        ctx.fillStyle = '#ffe600';
        var tx = Math.round(x + c.w * 0.5);
        var ty = Math.round(y - 8);
        ctx.strokeText('мяу!', tx, ty);
        ctx.fillText('мяу!', tx, ty);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    rafId = window.requestAnimationFrame(tick);
  }

  function startRun() {
    if (!ctx || RZ.reduced) return;
    measure();
    cats = spawnCats();
    hitTimes = [];
    bonusDone = false;
    running = true;
    runStart = 0;
    lastT = 0;
    meowTimer = 0.08;
    if (hudEl) hudEl.classList.add('rzf-stamp-on');
    if (bonusEl) bonusEl.classList.remove('rzf-stamp-on');
    if (!rafId) rafId = window.requestAnimationFrame(tick);
  }

  function endRun() {
    running = false;
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
    lastT = 0;
    runStart = 0;
    if (hudEl) hudEl.classList.remove('rzf-stamp-on');
    if (ctx) {
      try {
        ctx.globalAlpha = 1;
        ctx.textAlign = 'left';
        ctx.clearRect(0, 0, W, H);
      } catch (e) { /* ок */ }
    }
    cooldownUntil = Date.now() + COOLDOWN_MS;
  }

  function trigger() {
    if (RZ.reduced) return;
    if (running) return;
    if (Date.now() < cooldownUntil) return;
    startRun();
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

  function onKeyDown(e) {
    if (!e) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (isEditable(e.target) || isEditable(document.activeElement)) { keyBuf = ''; return; }
    if (e.repeat) return;
    var k = e.key;
    if (typeof k !== 'string' || k.length !== 1) return;
    k = k.toLowerCase();
    if (!/^[a-zа-яё]$/.test(k)) return;
    keyBuf = (keyBuf + k).slice(-8);
    if ((keyBuf.length >= 3 && keyBuf.slice(-3) === 'мяу') ||
        (keyBuf.length >= 4 && keyBuf.slice(-4) === 'meow')) {
      keyBuf = '';
      trigger();
    }
  }

  function onPointerDown(e) {
    if (!running || !e) return;
    var px = e.clientX;
    var py = e.clientY;
    if (typeof px !== 'number' || typeof py !== 'number') return;
    for (var i = cats.length - 1; i >= 0; i--) {
      var c = cats[i];
      if (!c || c.hit) continue;
      if (typeof c.cx !== 'number' || typeof c.cy !== 'number' || c.cy < -9000) continue;
      if (px >= c.cx - 6 && px <= c.cx + c.w + 6 && py >= c.cy - 6 && py <= c.cy + c.h + 6) {
        registerHit(c, px, py);
        break;
      }
    }
  }

  function bindLogo() {
    var logo = document.querySelector('.top .logo') || document.querySelector('.logo');
    if (!logo || !logo.addEventListener) return;
    logo.addEventListener('pointerdown', function () {
      if (!RZ.small) return;
      var t = Date.now();
      logoTaps.push(t);
      while (logoTaps.length && t - logoTaps[0] > 600) logoTaps.shift();
      if (logoTaps.length >= 3) {
        logoTaps.length = 0;
        trigger();
      }
    }, { passive: true });
  }

  function onResize() {
    measure();
    if (!running) return;
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      if (!c) continue;
      c.laneY = c.h + 8 + c.laneFrac * Math.max(10, H - c.h - 16);
    }
  }

  function onPageHide() {
    if (!running) return;
    running = false;
    if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
    if (hudEl) hudEl.classList.remove('rzf-stamp-on');
  }

  /* ---------- сборка узлов ---------- */
  injectStyle();

  canvas = document.createElement('canvas');
  canvas.id = 'rzf-stamp-canvas';
  canvas.className = 'rzf-stamp-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
  if (!ctx) {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    return;
  }
  measure();

  hudEl = document.createElement('div');
  hudEl.id = 'rzf-stamp-hud';
  hudEl.className = 'rzf-stamp-hud';
  hudEl.setAttribute('aria-hidden', 'true');
  hudEl.textContent = 'SECRET UNLOCKED: КОТОПОТОП (ТЫ САМ ВЫЗВАЛ ЭТУ ХУЙНЮ)';
  host.appendChild(hudEl);

  bonusEl = document.createElement('div');
  bonusEl.id = 'rzf-stamp-bonus';
  bonusEl.className = 'rzf-stamp-bonus';
  bonusEl.setAttribute('aria-hidden', 'true');
  bonusEl.textContent = 'КОТО-БОНУС, БЛЯТЬ!';
  host.appendChild(bonusEl);

  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('keydown', onKeyDown, false);
  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pagehide', onPageHide, false);
  bindLogo();
})();
