/* RZ feat 14: хвост за курсором — пиксельный кошачий хвост из 9 сегментов на пружинной инерции,
   клик — рывок кончику и горсть искр. Свой fixed-canvas (z-index 39), только мышь, уважает reduced/small. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  /* только мышь с hover и точным указателем; reduced-motion и узкие экраны — выкл (канвас не создаётся) */
  var canHover = !!(window.matchMedia && window.matchMedia('(hover: hover)').matches);
  var finePointer = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
  if (RZ.reduced || RZ.small || !canHover || !finePointer) return;

  var N = 9;
  var FOLLOW = 0.35;
  var HANG = 0.55;
  var SPARK_LIFE = 0.4;
  var COLORS = ['#c9ff36', '#c9ff36', '#ffe600', '#ffe600', '#ff5b1a', '#ff5b1a', '#ff3d9a', '#ff3d9a', '#f5efe2'];
  var OUTLINE = '#0d0b12';

  var style = document.createElement('style');
  style.id = 'rzf-tail-style';
  style.textContent = '.rzf-tail-canvas{position:fixed;left:0;top:0;width:100vw;height:100vh;max-width:100%;z-index:39;pointer-events:none;display:block}';
  if (!document.getElementById('rzf-tail-style')) {
    (document.head || document.documentElement).appendChild(style);
  }

  var canvas = document.createElement('canvas');
  canvas.id = 'rzf-tail-canvas';
  canvas.className = 'rzf-tail-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  var host = document.body || document.documentElement;
  if (!host) return;
  host.appendChild(canvas);

  var ctx = null;
  try { ctx = canvas.getContext('2d'); } catch (err) { ctx = null; }
  if (!ctx) {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    return;
  }

  var W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.35);
    W = window.innerWidth || document.documentElement.clientWidth || 0;
    H = window.innerHeight || document.documentElement.clientHeight || 0;
    canvas.width = Math.max(1, Math.round(W * DPR));
    canvas.height = Math.max(1, Math.round(H * DPR));
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    try { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); } catch (err) { /* ок */ }
  }
  resize();

  var pts = [];
  var i;
  for (i = 0; i < N; i++) pts.push({ x: 0, y: 0 });

  var target = { x: 0, y: 0 };
  var hasTarget = false;
  var hidden = true;
  var sparks = [];
  var rafId = 0;
  var running = false;
  var lastT = 0;
  var lastDraw = 0;

  function snapAll() {
    for (var k = 0; k < N; k++) {
      pts[k].x = target.x - k * 3;
      pts[k].y = target.y + k * 2.2;
    }
  }

  function clearCanvas() {
    try { ctx.clearRect(0, 0, W, H); } catch (err) { /* ок */ }
  }

  function isOverForm(el) {
    if (!el || !el.closest) return false;
    try {
      return !!el.closest('input,textarea,select,label,form');
    } catch (err) {
      return false;
    }
  }

  function step(dt) {
    var moved = 0;
    if (hasTarget) {
      var p0 = pts[0];
      var dx = (target.x - p0.x) * FOLLOW;
      var dy = (target.y - p0.y) * FOLLOW;
      p0.x += dx; p0.y += dy;
      var d = Math.abs(dx) + Math.abs(dy);
      if (d > moved) moved = d;
      for (var k = 1; k < N; k++) {
        var p = pts[k], prev = pts[k - 1];
        var mx = (prev.x - p.x) * FOLLOW;
        var my = (prev.y - p.y) * FOLLOW + HANG;
        p.x += mx; p.y += my;
        var md = Math.abs(mx) + Math.abs(my);
        if (md > moved) moved = md;
      }
    }
    for (var s = sparks.length - 1; s >= 0; s--) {
      var sp = sparks[s];
      sp.life -= dt;
      if (sp.life <= 0) { sparks.splice(s, 1); continue; }
      sp.vy += 900 * dt;
      sp.vx *= 0.985;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      moved += 1;
    }
    return moved;
  }

  function draw() {
    try { ctx.clearRect(0, 0, W, H); } catch (err) { return; }
    if (hidden || !hasTarget) return;
    var pass, k;
    for (pass = 0; pass < 2; pass++) {
      for (k = N - 1; k >= 0; k--) {
        var sz = Math.round(12 - k * (6 / (N - 1)));
        var x = Math.round(pts[k].x - sz / 2);
        var y = Math.round(pts[k].y - sz / 2);
        if (pass === 0) {
          ctx.fillStyle = OUTLINE;
          ctx.fillRect(x - 2, y - 2, sz + 4, sz + 4);
        } else {
          ctx.fillStyle = COLORS[k];
          ctx.fillRect(x, y, sz, sz);
          var hl = Math.max(2, sz >> 2);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(x + 1, y + 1, hl, hl);
        }
      }
    }
    for (k = 0; k < sparks.length; k++) {
      var s = sparks[k];
      var a = s.life / SPARK_LIFE;
      if (a < 0) a = 0;
      if (a > 1) a = 1;
      ctx.globalAlpha = Math.round(a * 8) / 8 || 0.125;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x - s.size / 2), Math.round(s.y - s.size / 2), s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function stop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    running = false;
    lastT = 0;
    lastDraw = 0;
  }

  function tick(t) {
    rafId = 0;
    if (!running) return;
    if (document.hidden) { stop(); return; }
    var dt = lastT ? (t - lastT) / 1000 : 0.016;
    if (dt > 0.08) dt = 0.08;
    if (dt < 0) dt = 0;
    lastT = t;
    var moved = step(dt);
    var done = moved < 0.04 && sparks.length === 0;
    if (t - lastDraw < 29 && !done) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    lastDraw = t;
    draw();
    if (done) {
      running = false;
      lastT = 0;
      lastDraw = 0;
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function kick() {
    if (!running) {
      running = true;
      lastT = 0;
    }
    if (!rafId) rafId = window.requestAnimationFrame(tick);
  }

  function onMove(e) {
    if (!e || e.pointerType !== 'mouse') return;
    if (RZ.reduced || RZ.small) return;
    target.x = e.clientX;
    target.y = e.clientY;
    if (!hasTarget) {
      hasTarget = true;
      snapAll();
    }
    if (isOverForm(e.target)) {
      hidden = true;
      clearCanvas();
      stop();
      return;
    }
    hidden = false;
    kick();
  }

  function onDown(e) {
    if (!e || e.pointerType !== 'mouse') return;
    if (typeof e.button === 'number' && e.button !== 0) return;
    if (hidden || !hasTarget || RZ.reduced || RZ.small) return;
    var k;
    for (k = 0; k < 3; k++) {
      var q = pts[N - 1 - k];
      q.x += (Math.random() * 2 - 1) * 14;
      q.y += 10 + Math.random() * 14;
    }
    var tip = pts[N - 1];
    var count = 8 + ((Math.random() * 3) | 0);
    for (k = 0; k < count; k++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = 60 + Math.random() * 220;
      var pal = (RZ.BRIGHT && RZ.BRIGHT.length) ? RZ.BRIGHT : ['#ffe600', '#ff5b1a', '#c9ff36'];
      sparks.push({
        x: tip.x,
        y: tip.y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 80,
        life: SPARK_LIFE,
        size: 3 + ((Math.random() * 3) | 0),
        color: pal[(Math.random() * pal.length) | 0]
      });
    }
    if (sparks.length > 40) sparks.splice(0, sparks.length - 40);
    kick();
  }

  function onOut(e) {
    if (!e || e.pointerType !== 'mouse') return;
    if (e.relatedTarget) return;
    hasTarget = false;
    hidden = true;
    sparks.length = 0;
    clearCanvas();
    stop();
  }

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerout', onOut, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stop();
    } else if (hasTarget && !hidden && (sparks.length || running)) {
      kick();
    }
  });

  window.addEventListener('resize', function () {
    resize();
    if (RZ.reduced || RZ.small) {
      hasTarget = false;
      hidden = true;
      sparks.length = 0;
      clearCanvas();
      stop();
      return;
    }
    if (hidden || !hasTarget) { clearCanvas(); return; }
    kick();
  }, { passive: true });
})();
