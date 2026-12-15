/* RZ feat #1: СТЕКЛО В ДРЕБЕЗГИ — клик по фону рисует паутину трещин, осколки и хруст */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;
  if (RZ.reduced) return;
  if (typeof document === 'undefined' || !document.body) return;
  if (document.getElementById('rzf-glass-canvas')) return;

  var IGNORE = 'a,button,input,label,textarea,select,.letter,.cat,canvas,.top';
  var WEB_LIFE = 2.4;
  var WEB_HOLD = 1.9;

  var raf = window.requestAnimationFrame
    ? window.requestAnimationFrame.bind(window)
    : function (fn) { return window.setTimeout(function () { fn(+new Date()); }, 33); };

  /* ---------- стили ---------- */
  var style = document.createElement('style');
  style.id = 'rzf-glass-style';
  style.textContent =
    '#rzf-glass-canvas.rzf-glass-canvas{position:fixed;left:0;top:0;width:100%;height:100%;' +
    'pointer-events:none;z-index:41;display:block}';
  (document.head || document.documentElement).appendChild(style);

  /* ---------- канвас ---------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'rzf-glass-canvas';
  canvas.className = 'rzf-glass-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  if (!ctx) { canvas.parentNode.removeChild(canvas); return; }

  var W = 0, H = 0, DPR = 1;
  function resizeCanvas() {
    W = window.innerWidth || document.documentElement.clientWidth || 1;
    H = window.innerHeight || document.documentElement.clientHeight || 1;
    DPR = Math.min(window.devicePixelRatio || 1, 1.35);
    if (DPR < 1) DPR = 1;
    canvas.width = Math.max(1, Math.round(W * DPR));
    canvas.height = Math.max(1, Math.round(H * DPR));
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resizeCanvas();

  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- данные ---------- */
  var webs = [];
  var shards = [];

  function buildWeb(x, y, small) {
    var polys = [];
    var n = small ? 7 : (9 + ((Math.random() * 6) | 0));
    var baseR = Math.min(W, H) * 0.42;
    if (baseR < 80) baseR = 80;
    if (baseR > 240) baseR = 240;
    var step = Math.PI * 2 / n;
    var i, s, b, k;
    for (i = 0; i < n; i++) {
      var ang = i * step + rnd(-0.22, 0.22) * step + rnd(0, 0.2);
      var segs = 4 + ((Math.random() * 4) | 0);
      var len = baseR * rnd(0.45, 1.0);
      var pts = [[x, y]];
      var px = x, py = y, a = ang;
      var segLen = len / segs;
      for (s = 0; s < segs; s++) {
        a += rnd(-0.28, 0.28);
        px += Math.cos(a) * segLen * rnd(0.7, 1.3);
        py += Math.sin(a) * segLen * rnd(0.7, 1.3);
        pts.push([px, py]);
      }
      polys.push({ p: pts, w: 1.8 });

      var branches = (Math.random() < 0.35 && !small) ? 2 : 1;
      for (b = 0; b < branches; b++) {
        var vi = 1 + ((Math.random() * (segs - 1)) | 0);
        var bp = pts[vi];
        if (!bp) continue;
        var ba = a + (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1.15);
        var bl = len * rnd(0.25, 0.55) * (1 - vi / (segs + 1));
        if (bl < 18) bl = 18;
        var bn = 2 + ((Math.random() * 3) | 0);
        var bpts = [[bp[0], bp[1]]];
        var bx = bp[0], by = bp[1], bseg = bl / bn;
        for (k = 0; k < bn; k++) {
          ba += rnd(-0.35, 0.35);
          bx += Math.cos(ba) * bseg * rnd(0.75, 1.2);
          by += Math.sin(ba) * bseg * rnd(0.75, 1.2);
          bpts.push([bx, by]);
        }
        polys.push({ p: bpts, w: 1.1 });
      }
    }
    return { x: x, y: y, polys: polys, age: 0 };
  }

  function spawnShards(x, y, count) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = rnd(140, 420);
      var sz = rnd(6, 15);
      var shape = [];
      for (var k = 0; k < 3; k++) {
        var th = k * 2.094 + rnd(-0.5, 0.5);
        var r = sz * rnd(0.5, 1.2);
        shape.push([Math.cos(th) * r, Math.sin(th) * r]);
      }
      var life = rnd(0.8, 1.35);
      shards.push({
        x: x + rnd(-8, 8), y: y + rnd(-8, 8),
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 140,
        rot: Math.random() * 6.28, vr: rnd(-9, 9),
        shape: shape, life: life
      });
    }
  }

  function crack(x, y) {
    if (x < 0 || y < 0 || x > W || y > H) return;
    if (webs.length >= 3) webs.shift();
    webs.push(buildWeb(x, y, !!RZ.small));
    spawnShards(x, y, RZ.small ? 2 : 5 + ((Math.random() * 4) | 0));
    if (RZ.audio && typeof RZ.audio.noiseBurst === 'function') RZ.audio.noiseBurst(0.08, 0.07);
    if (typeof RZ.shakeScreen === 'function') RZ.shakeScreen();
    kick();
  }

  /* ---------- отрисовка ---------- */
  function update(dt) {
    var i;
    for (i = webs.length - 1; i >= 0; i--) {
      webs[i].age += dt;
      if (webs[i].age > WEB_LIFE) webs.splice(i, 1);
    }
    for (i = shards.length - 1; i >= 0; i--) {
      var s = shards[i];
      s.vy += 980 * dt;
      s.vx *= 0.992;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vr * dt;
      s.life -= dt;
      if (s.life <= 0 || s.y > H + 60) shards.splice(i, 1);
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    var i, j, k;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (i = 0; i < webs.length; i++) {
      var w = webs[i];
      var a = w.age < WEB_HOLD ? 1 : Math.max(0, 1 - (w.age - WEB_HOLD) / (WEB_LIFE - WEB_HOLD));
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      ctx.strokeStyle = 'rgba(8,6,12,0.62)';
      for (j = 0; j < w.polys.length; j++) {
        var pl = w.polys[j];
        ctx.lineWidth = pl.w + 1.3;
        ctx.beginPath();
        ctx.moveTo(pl.p[0][0], pl.p[0][1]);
        for (k = 1; k < pl.p.length; k++) ctx.lineTo(pl.p[k][0], pl.p[k][1]);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(245,239,226,0.92)';
      for (j = 0; j < w.polys.length; j++) {
        var pl2 = w.polys[j];
        ctx.lineWidth = pl2.w;
        ctx.beginPath();
        ctx.moveTo(pl2.p[0][0], pl2.p[0][1]);
        for (k = 1; k < pl2.p.length; k++) ctx.lineTo(pl2.p[k][0], pl2.p[k][1]);
        ctx.stroke();
      }
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(245,239,226,0.9)';
      ctx.beginPath();
      ctx.arc(w.x, w.y, 5.5, 0, 6.2832);
      ctx.stroke();
      ctx.fillStyle = 'rgba(245,239,226,0.85)';
      ctx.beginPath();
      ctx.arc(w.x, w.y, 2.2, 0, 6.2832);
      ctx.fill();
    }
    for (i = 0; i < shards.length; i++) {
      var s = shards[i];
      var sa = Math.min(1, s.life / 0.5);
      ctx.save();
      ctx.globalAlpha = sa;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.beginPath();
      ctx.moveTo(s.shape[0][0], s.shape[0][1]);
      ctx.lineTo(s.shape[1][0], s.shape[1][1]);
      ctx.lineTo(s.shape[2][0], s.shape[2][1]);
      ctx.closePath();
      ctx.fillStyle = 'rgba(245,239,226,0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(245,239,226,0.9)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- rAF (30 fps, спит когда пусто) ---------- */
  var rafId = 0, lastT = 0, lastDraw = 0;
  function loop(t) {
    rafId = 0;
    if (!webs.length && !shards.length) {
      ctx.clearRect(0, 0, W, H);
      lastT = 0;
      lastDraw = 0;
      return;
    }
    if (t - lastDraw < 33) {
      rafId = raf(loop);
      return;
    }
    var dt = lastT ? (t - lastT) / 1000 : 0.033;
    if (dt > 0.06) dt = 0.06;
    lastT = t;
    lastDraw = t;
    update(dt);
    render();
    rafId = raf(loop);
  }
  function kick() {
    if (rafId) return;
    lastT = 0;
    lastDraw = 0;
    rafId = raf(loop);
  }

  /* ---------- ввод ---------- */
  function ignored(t) {
    if (!t || typeof t.closest !== 'function') return true;
    return !!t.closest(IGNORE);
  }

  var pending = null;

  function onDown(e) {
    if (e.button !== 0 && e.button !== undefined) return;
    if (ignored(e.target)) return;
    if (e.pointerType === 'touch') {
      if (pending) return;
      pending = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    crack(e.clientX, e.clientY);
  }

  function onUp(e) {
    if (!pending) return;
    if (e.pointerId !== undefined && e.pointerId !== pending.id) return;
    var p = pending;
    pending = null;
    if (Math.abs(e.clientX - p.x) > 10 || Math.abs(e.clientY - p.y) > 10) return;
    crack(e.clientX, e.clientY);
  }

  function onCancel(e) {
    if (!pending) return;
    if (e.pointerId !== undefined && e.pointerId !== pending.id) return;
    pending = null;
  }

  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointercancel', onCancel, { passive: true });

  window.addEventListener('resize', function () {
    resizeCanvas();
    var s = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
    if (s !== RZ.small) RZ.small = s;
    if (webs.length || shards.length) kick();
  }, { passive: true });
})();
