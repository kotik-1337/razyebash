/* RZ core: пространство имён, FX-частицы на #fx, тост, тряска, кровь, конфетти */
(function () {
  'use strict';
  var RZ = window.RZ = window.RZ || {};

  var html = document.documentElement;
  html.classList.add('js');

  RZ.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  RZ.small = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
  RZ.ACCENTS = ['#ff5b1a', '#c9ff36', '#f5efe2', '#ff3d9a', '#5668ff'];
  RZ.BRIGHT = ['#ff00d4', '#ffe600', '#00ffd5', '#ff3d2a', '#c9ff36', '#7cff00', '#ff0055', '#00b3ff', '#8a2be2'];
  RZ.COLORS = { paper: '#f5efe2', flame: '#ff5b1a', lime: '#c9ff36', pink: '#ff3d9a', blue: '#5668ff' };

  /* ---------- частицы ---------- */
  var canvas = document.getElementById('fx');
  var ctx = canvas.getContext('2d');
  var parts = [];
  var MAX_PARTS = RZ.small ? 1000 : 2400;
  var rafId = 0, lastT = 0;
  RZ.W = 0;
  RZ.H = 0;

  function resize() {
    RZ.W = window.innerWidth;
    RZ.H = window.innerHeight;
    canvas.width = RZ.W;
    canvas.height = RZ.H;
    canvas.style.width = RZ.W + 'px';
    canvas.style.height = RZ.H + 'px';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  resize();

  function addParticle(x, y, vx, vy, g, drag, ttl, size, color) {
    if (RZ.reduced || parts.length >= MAX_PARTS) return false;
    parts.push({ x: x, y: y, vx: vx, vy: vy, g: g, drag: drag, life: ttl, size: size, color: color });
    return true;
  }

  function canAdd() {
    return !RZ.reduced && parts.length < MAX_PARTS;
  }

  function tick(t) {
    rafId = 0;
    var dt = lastT ? (t - lastT) / 1000 : 0.016;
    if (dt > 0.033) dt = 0.033;
    lastT = t;
    ctx.clearRect(0, 0, RZ.W, RZ.H);
    var lastFill = '';
    var lastAlpha = -1;
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        parts[i] = parts[parts.length - 1];
        parts.pop();
        continue;
      }
      p.vy += p.g * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var a = 1;
      if (p.life < 0.3) {
        a = Math.round(p.life / 0.3 * 8) / 8;
        if (a < 0.125) a = 0.125;
      }
      if (a !== lastAlpha) { ctx.globalAlpha = a; lastAlpha = a; }
      if (p.color !== lastFill) { ctx.fillStyle = p.color; lastFill = p.color; }
      var half = p.size * 0.5;
      ctx.fillRect((p.x - half) | 0, (p.y - half) | 0, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    if (parts.length) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      lastT = 0;
    }
  }

  function kick() {
    if (RZ.reduced || rafId || !parts.length) return;
    lastT = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  /* ---------- тост ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-on'); }, 2800);
  }

  /* ---------- общие эффекты ---------- */
  function shakeScreen() {
    if (RZ.reduced) return;
    document.body.classList.remove('is-shaking');
    void document.body.offsetWidth;
    document.body.classList.add('is-shaking');
    window.setTimeout(function () { document.body.classList.remove('is-shaking'); }, 440);
  }

  var bloodFxEl = document.getElementById('bloodfx');
  function bloodFlash(x, y) {
    if (RZ.reduced || !bloodFxEl) return;
    var px = (typeof x === 'number') ? Math.max(10, Math.min(90, (x / RZ.W) * 100)) : 50;
    var py = (typeof y === 'number') ? Math.max(10, Math.min(90, (y / RZ.H) * 100)) : 50;
    bloodFxEl.style.background = 'radial-gradient(ellipse at ' + px.toFixed(0) + '% ' + py.toFixed(0) + '%, rgba(255,0,45,0) 28%, rgba(255,0,45,.62) 100%)';
    bloodFxEl.classList.remove('is-on');
    void bloodFxEl.offsetWidth;
    bloodFxEl.classList.add('is-on');
  }

  function confettiBurst(n, cx, cy) {
    if (RZ.reduced) return;
    var count = n || 120;
    var ox = (typeof cx === 'number') ? cx : RZ.W * 0.5;
    var oy = (typeof cy === 'number') ? cy : RZ.H * 0.35;
    for (var i = 0; i < count && parts.length < MAX_PARTS; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = 180 + Math.random() * 720;
      addParticle(
        ox + (Math.random() - 0.5) * 130, oy + (Math.random() - 0.5) * 90,
        Math.cos(ang) * sp, Math.sin(ang) * sp - 160,
        950, 0.985, 0.9 + Math.random() * 1.0,
        4 + Math.random() * 9, RZ.BRIGHT[(Math.random() * RZ.BRIGHT.length) | 0]
      );
    }
    kick();
  }

  RZ.fx = {
    addParticle: addParticle,
    kick: kick,
    canAdd: canAdd,
    count: function () { return parts.length; }
  };
  RZ.toast = toast;
  RZ.shakeScreen = shakeScreen;
  RZ.bloodFlash = bloodFlash;
  RZ.confettiBurst = confettiBurst;

  window.addEventListener('resize', function () {
    resize();
    var s = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
    if (s !== RZ.small) {
      RZ.small = s;
      MAX_PARTS = s ? 1000 : 2400;
    }
  });
})();
