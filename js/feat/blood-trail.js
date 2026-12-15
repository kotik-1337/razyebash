/* RZ feat #1: КРОВОТОЧАЩИЙ КУРСОР — капли из-под курсора, кляксы на «полу», брызги по клику */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (RZ.reduced) return;
  if (document.getElementById('rzbt-cv')) return;
  if (!document.body) return;

  var TWO_PI = Math.PI * 2;
  var COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var SMALL = !!RZ.small || COARSE;
  var DROP_LIMIT = SMALL ? 40 : 90;
  var BLOT_LIMIT = SMALL ? 80 : 120;
  var DROP_STEP = 14;
  var STEP2 = DROP_STEP * DROP_STEP;
  var SMALL_GAP = 60;
  var SPLASH_GAP = 350;
  var COL_A = '#c40022';
  var COL_B = '#8f0018';

  var CSS = '#rzbt-cv{position:fixed;left:0;top:0;z-index:42;pointer-events:none;display:block}';
  var style = document.createElement('style');
  style.id = 'rzbt-css';
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  var cv = document.createElement('canvas');
  cv.id = 'rzbt-cv';
  cv.className = 'rzbt-cv';
  cv.setAttribute('aria-hidden', 'true');
  var ctx = cv.getContext('2d');
  if (!ctx) return;
  document.body.appendChild(cv);

  var W = 0, H = 0, DPR = 1;
  function resize() {
    W = window.innerWidth || document.documentElement.clientWidth || 1;
    H = window.innerHeight || document.documentElement.clientHeight || 1;
    DPR = Math.min(window.devicePixelRatio || 1, 1.35);
    cv.width = Math.max(1, Math.round(W * DPR));
    cv.height = Math.max(1, Math.round(H * DPR));
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();

  var drops = [];
  var blots = [];
  var rafId = 0, lastT = 0, lastDraw = 0;
  var lastX = -99999, lastY = -99999;
  var lastSpawn = 0, lastSplash = 0;

  function wake() {
    if (rafId || document.hidden) return;
    lastT = 0;
    lastDraw = 0;
    rafId = window.requestAnimationFrame(loop);
  }

  function makeBlot(x, y, size) {
    var n = 3 + ((Math.random() * 3) | 0);
    var lobes = [];
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TWO_PI;
      var d = Math.random() * size * 0.85;
      lobes.push({
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d * 0.45,
        rx: size * (0.6 + Math.random() * 0.55),
        ry: size * (0.3 + Math.random() * 0.3),
        c: Math.random() < 0.72 ? COL_A : COL_B
      });
    }
    var life = 1.6 + Math.random() * 0.8;
    if (blots.length >= BLOT_LIMIT) blots.shift();
    blots.push({ x: x, y: y, lobes: lobes, life: life, max: life });
  }

  function pushDrop(x, y, vx, vy, gy, r, c) {
    if (drops.length >= DROP_LIMIT) drops.shift();
    drops.push({ x: x, y: y, vx: vx, vy: vy, g: 900, gy: gy, r: r, c: c });
    wake();
  }

  function spawnDrop(x, y) {
    var gy = y + 40 + Math.random() * 90;
    if (gy > H - 2) gy = H - 2;
    if (gy < y) gy = y;
    pushDrop(x, y, (Math.random() - 0.5) * 40, 20 + Math.random() * 60, gy,
      1.5 + Math.random() * 1.7, Math.random() < 0.72 ? COL_A : COL_B);
  }

  function spawnSplash(x, y) {
    var n = 10 + ((Math.random() * 7) | 0);
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * TWO_PI;
      var sp = 60 + Math.random() * 240;
      var gy = y + 20 + Math.random() * 110;
      if (gy > H - 2) gy = H - 2;
      if (gy < y) gy = y;
      pushDrop(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp - 60, gy,
        1.6 + Math.random() * 2.2, Math.random() < 0.7 ? COL_A : COL_B);
    }
  }

  function update(dt) {
    var i, d;
    for (i = drops.length - 1; i >= 0; i--) {
      d = drops[i];
      d.vy += d.g * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y >= d.gy) {
        drops[i] = drops[drops.length - 1];
        drops.pop();
        makeBlot(d.x, d.gy, 3.6 + d.r * 1.3);
      }
    }
    for (i = blots.length - 1; i >= 0; i--) {
      blots[i].life -= dt;
      if (blots[i].life <= 0) {
        blots[i] = blots[blots.length - 1];
        blots.pop();
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    var i, j, b, l, d;
    for (i = 0; i < blots.length; i++) {
      b = blots[i];
      var a = b.life / b.max;
      if (a > 1) a = 1;
      if (a < 0) a = 0;
      var k = 0.72 + 0.28 * a;
      ctx.globalAlpha = a;
      for (j = 0; j < b.lobes.length; j++) {
        l = b.lobes[j];
        ctx.fillStyle = l.c;
        ctx.beginPath();
        if (ctx.ellipse) {
          ctx.ellipse(b.x + l.dx, b.y + l.dy, l.rx * k, l.ry * k, 0, 0, TWO_PI);
        } else {
          ctx.arc(b.x + l.dx, b.y + l.dy, l.rx * k, 0, TWO_PI);
        }
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < drops.length; i++) {
      d = drops[i];
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, TWO_PI);
      ctx.fill();
    }
  }

  function loop(t) {
    rafId = 0;
    if (document.hidden) return;
    if (!drops.length && !blots.length) { lastT = 0; lastDraw = 0; return; }
    if (!lastT) { lastT = t; lastDraw = t - 34; }
    var step = (t - lastDraw) / 1000;
    rafId = window.requestAnimationFrame(loop);
    if (step < 0.03) return;
    if (step > 0.06) step = 0.06;
    lastDraw = t;
    lastT = t;
    update(step);
    render();
  }

  function isInteractive(el) {
    while (el && el.nodeType === 1) {
      var tag = el.tagName ? el.tagName.toLowerCase() : '';
      if (tag === 'a' || tag === 'button' || tag === 'input' || tag === 'select' || tag === 'textarea' || tag === 'label') return true;
      el = el.parentNode;
    }
    return false;
  }

  function onMove(e) {
    if (RZ.reduced) return;
    if (SMALL && e.pointerType && e.pointerType !== 'mouse') return;
    var x = e.clientX, y = e.clientY;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    if (lastX < -1000) { lastX = x; lastY = y; return; }
    var dx = x - lastX, dy = y - lastY;
    if (dx * dx + dy * dy < STEP2) return;
    lastX = x;
    lastY = y;
    if (SMALL) {
      var now = Date.now();
      if (now - lastSpawn < SMALL_GAP) return;
      lastSpawn = now;
    }
    spawnDrop(x, y);
  }

  function onDown(e) {
    if (RZ.reduced) return;
    if (SMALL && e.pointerType && e.pointerType !== 'mouse') return;
    if (isInteractive(e.target)) return;
    var now = Date.now();
    if (now - lastSplash < SPLASH_GAP) return;
    lastSplash = now;
    var x = e.clientX, y = e.clientY;
    spawnSplash(x, y);
    if (typeof RZ.bloodFlash === 'function') RZ.bloodFlash(x, y);
    if (RZ.audio && typeof RZ.audio.splatter === 'function') RZ.audio.splatter(0.45);
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && (drops.length || blots.length)) wake();
  });
})();
