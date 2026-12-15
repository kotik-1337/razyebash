/* Фича №2 «КИСЛОТНЫЙ ПРИЛИВ»: неоновая кислота по нижней кромке экрана.
   Три слоя волн (лайм → розовый → синий), пузыри-пиксели, горб под курсором у низа, брызги на резком скролле. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;
  var body = document.body;
  if (!body || document.getElementById('rzf-tide-canvas')) return;

  var style = document.createElement('style');
  style.id = 'rzf-tide-style';
  style.textContent = '.rzf-tide-wave{position:fixed;left:0;bottom:0;width:100vw;height:140px;display:block;z-index:0;pointer-events:none}';
  (document.head || document.documentElement).appendChild(style);

  var cv = document.createElement('canvas');
  cv.id = 'rzf-tide-canvas';
  cv.className = 'rzf-tide-wave';
  cv.setAttribute('aria-hidden', 'true');
  var ctx = null;
  try { ctx = cv.getContext('2d'); } catch (e) { ctx = null; }
  if (!ctx) return;
  body.appendChild(cv);

  var COLORS = ['#c9ff36', '#ff3d9a', '#5668ff', '#00ffd5', '#ffe600'];
  var W = 0, Hc = 140, dpr = 1, small = false, sigma = 92, humpH = 58, pad = 170;
  var layers = [], grads = [], bubbles = [], splashes = [];
  var rafId = 0, lastFrame = 0, simT = 0, lastInput = -1e9;
  var humpX = 0, humpTargetX = 0, strength = 0, strengthTarget = 0;
  var lastScrollY = 0, lastSplash = 0, resizeTimer = 0;
  var IDLE_MS = 2600;

  var passiveSupported = false;
  try {
    var testOpts = Object.defineProperty({}, 'passive', { get: function () { passiveSupported = true; return false; } });
    window.addEventListener('rzf-tide-test', function () {}, testOpts);
    window.removeEventListener('rzf-tide-test', function () {}, testOpts);
  } catch (e) { passiveSupported = false; }
  var POPTS = passiveSupported ? { passive: true } : false;

  function now() {
    return (window.performance && window.performance.now) ? window.performance.now() : Date.now();
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function buildLayers() {
    grads = [];
    if (small) {
      layers = [
        { base: 0.50, amp: 7, k: 0.028, sp: 0.9, hump: 0.72, top: 'rgba(201,255,54,.88)', bot: 'rgba(255,61,154,.5)', line: 'rgba(201,255,54,.85)' },
        { base: 0.74, amp: 10, k: 0.044, sp: 1.5, hump: 1, top: 'rgba(255,61,154,.88)', bot: 'rgba(86,104,255,.72)', line: 'rgba(0,255,213,.85)' }
      ];
    } else {
      layers = [
        { base: 0.56, amp: 9, k: 0.014, sp: 0.8, hump: 0.65, top: 'rgba(201,255,54,.88)', bot: 'rgba(255,61,154,.45)', line: 'rgba(201,255,54,.8)' },
        { base: 0.68, amp: 12, k: 0.021, sp: 1.15, hump: 0.85, top: 'rgba(255,61,154,.88)', bot: 'rgba(86,104,255,.55)', line: 'rgba(255,61,154,.85)' },
        { base: 0.80, amp: 15, k: 0.03, sp: 1.6, hump: 1, top: 'rgba(86,104,255,.92)', bot: 'rgba(30,26,96,.95)', line: 'rgba(0,255,213,.85)' }
      ];
    }
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      L.p1 = Math.random() * 6.283;
      L.p2 = Math.random() * 6.283;
      L.p3 = Math.random() * 6.283;
      var topY = Hc * L.base - L.amp * 2.2 - humpH * L.hump;
      var g = ctx.createLinearGradient(0, topY, 0, Hc);
      g.addColorStop(0, L.top);
      g.addColorStop(1, L.bot);
      grads.push(g);
    }
  }

  function makeBubble(y) {
    return {
      x: Math.random() * Math.max(1, W),
      y: y,
      s: small ? rand(2.5, 6) : rand(3, 8),
      v: rand(10, 34),
      wob: rand(0.5, 1.8),
      ph: Math.random() * 6.283,
      c: pick(COLORS)
    };
  }

  function buildBubbles() {
    bubbles = [];
    var n = small ? 14 : 36;
    for (var i = 0; i < n; i++) bubbles.push(makeBubble(rand(Hc * 0.36, Hc + 10)));
  }

  function setup() {
    W = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 320);
    small = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
    var hCss = small ? 96 : 140;
    dpr = small ? 1 : Math.min(window.devicePixelRatio || 1, 1.35);
    pad = small ? 120 : 170;
    sigma = small ? 62 : 92;
    humpH = small ? 40 : 58;
    cv.style.width = W + 'px';
    cv.style.height = hCss + 'px';
    cv.width = Math.max(1, Math.round(W * dpr));
    cv.height = Math.max(1, Math.round(hCss * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Hc = hCss;
    if (humpX <= 0 || humpX > W) { humpX = W * 0.5; humpTargetX = humpX; }
    buildLayers();
    buildBubbles();
    lastScrollY = window.pageYOffset || window.scrollY || 0;
  }

  function waveY(x, L, t) {
    var y = Hc * L.base +
      Math.sin(x * L.k + t * L.sp + L.p1) * L.amp +
      Math.sin(x * L.k * 2.3 - t * L.sp * 0.7 + L.p2) * L.amp * 0.42 +
      Math.sin(x * L.k * 0.55 + t * L.sp * 0.45 + L.p3) * L.amp * 0.62;
    if (strength > 0.004) {
      var d = x - humpX;
      y -= Math.exp(-(d * d) / (2 * sigma * sigma)) * humpH * L.hump * strength;
    }
    return y;
  }

  function draw(t) {
    ctx.clearRect(0, 0, W + 2, Hc);
    var step = small ? 10 : 8;
    var li, L, g, x, yy;

    for (li = 0; li < layers.length; li++) {
      L = layers[li];
      g = grads[li];
      if (!g) continue;
      ctx.beginPath();
      ctx.moveTo(0, Hc + 1);
      for (x = 0; x < W; x += step) ctx.lineTo(x, waveY(x, L, t));
      ctx.lineTo(W, waveY(W, L, t));
      ctx.lineTo(W, Hc + 1);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();

      ctx.beginPath();
      for (x = 0; x < W; x += step) {
        yy = waveY(x, L, t);
        if (x === 0) ctx.moveTo(0, yy); else ctx.lineTo(x, yy);
      }
      ctx.lineTo(W, waveY(W, L, t));
      ctx.strokeStyle = L.line;
      ctx.lineWidth = small ? 1.6 : 2;
      ctx.stroke();
    }

    var i, b, a, fade;
    for (i = 0; i < bubbles.length; i++) {
      b = bubbles[i];
      fade = (b.y - Hc * 0.36) / 24;
      if (fade > 1) fade = 1; else if (fade < 0) fade = 0;
      a = (0.55 + 0.45 * Math.abs(Math.sin(t * 1.7 + b.ph))) * fade;
      if (a <= 0.02) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = b.c;
      ctx.fillRect(Math.round(b.x + Math.sin(t * b.wob + b.ph) * 5), Math.round(b.y), b.s, b.s);
    }

    var s;
    for (i = 0; i < splashes.length; i++) {
      s = splashes[i];
      a = s.life / s.max;
      if (a < 0) a = 0; else if (a > 1) a = 1;
      ctx.globalAlpha = a;
      ctx.fillStyle = s.c;
      ctx.fillRect(Math.round(s.x - s.s * 0.5), Math.round(s.y - s.s * 0.5), s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function update(dt) {
    var i, b, s;
    for (i = 0; i < bubbles.length; i++) {
      b = bubbles[i];
      b.y -= b.v * dt;
      if (b.y < Hc * 0.36) {
        b.y = Hc + rand(0, 14);
        b.x = Math.random() * Math.max(1, W);
        b.s = small ? rand(2.5, 6) : rand(3, 8);
        b.v = rand(10, 34);
        b.c = pick(COLORS);
      }
    }
    for (i = splashes.length - 1; i >= 0; i--) {
      s = splashes[i];
      s.vy += 900 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0 || s.y > Hc + 30) {
        splashes[i] = splashes[splashes.length - 1];
        splashes.pop();
      }
    }
  }

  function spawnSplash(px, n) {
    for (var i = 0; i < n; i++) {
      var lf = rand(0.45, 0.95);
      splashes.push({
        x: px + rand(-70, 70),
        y: Hc * rand(0.55, 0.8),
        vx: rand(-170, 170),
        vy: rand(-340, -140),
        life: lf,
        max: lf,
        s: small ? rand(2, 5) : rand(3, 8),
        c: pick(COLORS)
      });
    }
    while (splashes.length > 160) splashes.shift();
  }

  function frame(ts) {
    rafId = 0;
    if (document.hidden || RZ.reduced) return;
    if (lastFrame && ts - lastFrame < 33) {
      rafId = window.requestAnimationFrame(frame);
      return;
    }
    var dt = lastFrame ? (ts - lastFrame) / 1000 : 0.033;
    lastFrame = ts;
    if (dt > 0.08) dt = 0.08;
    if (dt < 0.001) dt = 0.001;
    simT += dt;

    strength += (strengthTarget - strength) * (1 - Math.exp(-dt * 8));
    humpX += (humpTargetX - humpX) * (1 - Math.exp(-dt * 10));
    if (strength < 0.003) strength = 0;

    update(dt);
    draw(simT);

    var idle = strengthTarget <= 0 && strength < 0.01 && splashes.length === 0 && (ts - lastInput) > IDLE_MS;
    if (idle) { lastFrame = 0; return; }
    rafId = window.requestAnimationFrame(frame);
  }

  function wake() {
    lastInput = now();
    if (RZ.reduced || document.hidden) return;
    if (!rafId) {
      lastFrame = 0;
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function onMove(e) {
    if (!e || typeof e.clientX !== 'number') return;
    var x = e.clientX;
    if (x < 0) x = 0; else if (x > W) x = W;
    humpTargetX = x;
    var hh = window.innerHeight || RZ.H || 600;
    var fromBottom = hh - e.clientY;
    if (fromBottom < pad) strengthTarget = 1;
    else if (fromBottom < pad * 1.9) strengthTarget = 0.35;
    else strengthTarget = 0;
    wake();
  }

  function onScroll() {
    var sy = window.pageYOffset || window.scrollY || 0;
    var dy = Math.abs(sy - lastScrollY);
    lastScrollY = sy;
    wake();
    if (dy >= 22) {
      var tn = now();
      if (tn - lastSplash > 140) {
        lastSplash = tn;
        if (strength > 0.25 || strengthTarget > 0.25) {
          spawnSplash(humpX, small ? 8 : 16);
        } else {
          spawnSplash(rand(W * 0.12, W * 0.88), small ? 5 : 9);
          if (!small) spawnSplash(rand(0, W), 6);
        }
      }
    }
  }

  function onVisibility() {
    if (document.hidden) {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      lastFrame = 0;
    } else {
      wake();
    }
  }

  function onResize() {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      resizeTimer = 0;
      setup();
      draw(simT);
      wake();
    }, 120);
  }

  document.addEventListener('pointermove', onMove, POPTS);
  document.addEventListener('mouseout', function (e) {
    if (e && !e.relatedTarget) strengthTarget = 0;
  }, POPTS);
  window.addEventListener('blur', function () { strengthTarget = 0; }, POPTS);
  window.addEventListener('scroll', onScroll, POPTS);
  window.addEventListener('resize', onResize, POPTS);
  document.addEventListener('visibilitychange', onVisibility);

  setup();
  draw(simT);
  wake();
})();
