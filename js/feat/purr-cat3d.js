/* RZ feat #10: «ПОГЛАДЬ 3D-КОТА» — гладим воксельного кота на #cat3d: мур-волны, сердечки и нотки
   на overlay-canvas поверх канваса, тёплое свечение, счётчик мурчания, RZ.audio.purr().
   На 390 (RZ.small) — двойной тап по коту включает мурчание на 2 с с 4 волнами. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;

  var cv = document.getElementById('cat3d');
  if (!cv) return;
  var box = cv.parentNode;
  while (box && box.nodeType === 1 && !/(^|\s)stage3d__box(\s|$)/.test(String(box.className || ''))) box = box.parentNode;
  if (!box || box.nodeType !== 1) box = cv.parentNode || null;
  if (!box) return;
  if (document.getElementById('rzf-purr-canvas')) return;

  function nowMs() {
    if (window.performance && window.performance.now) return window.performance.now();
    return Date.now();
  }
  function raf(cb) {
    if (window.requestAnimationFrame) return window.requestAnimationFrame(cb);
    return window.setTimeout(function () { cb(nowMs()); }, 33);
  }
  function caf(id) {
    if (!id) return;
    if (window.cancelAnimationFrame) { window.cancelAnimationFrame(id); return; }
    window.clearTimeout(id);
  }
  function onPassive(el, name, fn) {
    try { el.addEventListener(name, fn, { passive: true }); }
    catch (err) { el.addEventListener(name, fn, false); }
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  /* ---------- стили (инжект, только rzf-purr-*) ---------- */
  if (!document.getElementById('rzf-purr-style')) {
    var st = document.createElement('style');
    st.id = 'rzf-purr-style';
    st.textContent =
      '.rzf-purr-canvas{position:absolute;pointer-events:none;z-index:2;display:block;border-radius:16px}' +
      '.rzf-purr-count{position:absolute;z-index:3;pointer-events:none;font-family:ui-monospace,Consolas,"Courier New",monospace;' +
      'font-size:11px;letter-spacing:.06em;line-height:1;padding:5px 9px;border-radius:999px;' +
      'background:rgba(20,16,32,.72);color:#ffd166;border:1px solid rgba(255,209,102,.45);' +
      'white-space:nowrap;opacity:0;transform:translateX(-100%);transition:opacity .25s ease}' +
      '.rzf-purr-count.is-on{opacity:1}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- position:relative на карточке через JS ---------- */
  try {
    var cs = window.getComputedStyle ? window.getComputedStyle(box) : null;
    if (!cs || !cs.position || cs.position === 'static') box.style.position = 'relative';
  } catch (e) { box.style.position = 'relative'; }

  /* ---------- оверлей и счётчик ---------- */
  var ov = document.createElement('canvas');
  ov.id = 'rzf-purr-canvas';
  ov.className = 'rzf-purr-canvas';
  ov.setAttribute('aria-hidden', 'true');
  ov.style.position = 'absolute';
  ov.style.pointerEvents = 'none';
  ov.style.zIndex = '2';
  box.appendChild(ov);
  var octx = ov.getContext ? ov.getContext('2d') : null;
  if (!octx) { if (ov.parentNode) ov.parentNode.removeChild(ov); return; }

  var counter = document.createElement('div');
  counter.id = 'rzf-purr-count';
  counter.className = 'rzf-purr-count';
  counter.setAttribute('aria-hidden', 'true');
  box.appendChild(counter);

  var W = 0, H = 0, dpr = 1;

  function layout() {
    var cr = cv.getBoundingClientRect();
    var w = Math.max(120, Math.round(cr.width));
    var h = Math.max(120, Math.round(cr.height));
    var left, top;
    if (cv.offsetParent === box) {
      left = cv.offsetLeft;
      top = cv.offsetTop;
    } else {
      var br = box.getBoundingClientRect();
      left = Math.round(cr.left - br.left - (box.clientLeft || 0));
      top = Math.round(cr.top - br.top - (box.clientTop || 0));
    }
    W = w; H = h;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    ov.style.left = left + 'px';
    ov.style.top = top + 'px';
    ov.style.width = w + 'px';
    ov.style.height = h + 'px';
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (ov.width !== pw || ov.height !== ph) { ov.width = pw; ov.height = ph; }
    try { octx.setTransform(dpr, 0, 0, dpr, 0, 0); } catch (e2) {}
    counter.style.left = (left + w - 10) + 'px';
    counter.style.top = (top + 10) + 'px';
  }

  /* ---------- состояние ---------- */
  var WARM = ['#ffd166', '#ff9f43', '#ff6b9d', '#c9ff36', '#ffe9c9', '#ff5b1a'];
  var MAXP = 160;
  var parts = [];
  var rafId = 0, lastTs = 0;
  var purrAmt = 0;
  var purring = false, lastStrokeT = 0, lastPurrCall = -1e9;
  var nextSpawnT = 0;
  var timedUntil = -1e9, wavesLeft = 0, nextWaveT = 0;
  var purrCount = 0, purrAcc = 0;

  function wake() {
    if (!rafId) { lastTs = 0; rafId = raf(tick); }
  }

  function setCount() {
    if (!counter) return;
    counter.textContent = 'МУРЧАНИЕ ' + purrCount;
    if (counter.classList) counter.classList.add('is-on');
  }

  function playPurr(sec) {
    lastPurrCall = nowMs();
    var au = RZ.audio;
    if (au && typeof au.purr === 'function') {
      try { au.purr(sec || 1.2); } catch (e) {}
    }
  }
  function purrSound(sec) {
    if (nowMs() - lastPurrCall < 900) return;
    playPurr(sec);
  }

  function addPart(p) {
    if (parts.length >= MAXP) parts.shift();
    parts.push(p);
  }

  function makePart(kind, x, y, size, life) {
    var p = {
      kind: kind,
      x: x, y: y,
      vx: rnd(-10, 10),
      vy: -rnd(28, 62),
      swayA: rnd(10, 26),
      swayF: rnd(2.2, 4.2),
      ph: rnd(0, 6.283),
      size: size,
      col: pick(WARM),
      life: life, max: life,
      rot: rnd(-0.35, 0.35),
      rv: rnd(-1.2, 1.2)
    };
    return p;
  }

  function spawnBurst(n) {
    if (!W || !H) layout();
    if (!W || !H) return;
    for (var i = 0; i < n; i++) {
      var r = Math.random();
      var kind = r < 0.30 ? 'arc' : (r < 0.72 ? 'heart' : 'note');
      var x = W * (0.5 + rnd(-0.32, 0.32));
      var y = H * rnd(0.30, 0.66);
      var size = kind === 'arc' ? rnd(7, 13) : (kind === 'heart' ? rnd(12, 20) : rnd(12, 19));
      addPart(makePart(kind, x, y, size, rnd(0.8, 1.5)));
    }
    wake();
  }

  function spawnWave() {
    if (!W || !H) layout();
    if (!W || !H) return;
    var x = W * (0.5 + rnd(-0.2, 0.2));
    var y = H * rnd(0.42, 0.56);
    var wv = makePart('wave', x, y, rnd(26, 40), 1.25);
    wv.vy = -rnd(14, 24);
    wv.vx = rnd(-6, 6);
    wv.swayA = rnd(6, 14);
    wv.swayF = rnd(1.8, 2.8);
    wv.col = '#ffd166';
    addPart(wv);
    for (var i = 0; i < 3; i++) {
      var kind = Math.random() < 0.6 ? 'heart' : 'note';
      var q = makePart(kind, x + rnd(-W * 0.12, W * 0.12), y - rnd(6, 26), rnd(12, 18), rnd(0.9, 1.3));
      q.vy = -rnd(24, 48);
      addPart(q);
    }
    wake();
  }

  function startPurr(now) {
    purring = true;
    lastStrokeT = now;
    nextSpawnT = now;
    purrSound(1.2);
    spawnBurst(7);
    wake();
  }

  function startTimedPurr(now) {
    timedUntil = now + 2000;
    wavesLeft = 4;
    nextWaveT = now;
    playPurr(2);
    wake();
  }

  /* ---------- отрисовка ---------- */
  function draw(now) {
    octx.clearRect(0, 0, W, H);
    if (purrAmt > 0.005) {
      var cx = W * 0.5, cy = H * 0.56, rad = Math.max(W, H) * 0.62;
      var pulse = 0.85 + 0.15 * Math.sin(now / 160);
      var aGlow = 0.34 * purrAmt * pulse;
      var g = octx.createRadialGradient(cx, cy, 10, cx, cy, rad);
      g.addColorStop(0, 'rgba(255,178,84,' + aGlow.toFixed(3) + ')');
      g.addColorStop(0.55, 'rgba(255,107,157,' + (aGlow * 0.35).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,107,157,0)');
      octx.fillStyle = g;
      octx.fillRect(0, 0, W, H);
    }
    var tSec = now / 1000;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var k = p.life / p.max;
      var a = k > 0.75 ? (1 - k) / 0.25 : (k < 0.45 ? k / 0.45 : 1);
      if (a < 0) a = 0;
      if (a > 1) a = 1;
      if (a <= 0.01) continue;
      octx.globalAlpha = a;
      octx.fillStyle = p.col;
      octx.strokeStyle = p.col;
      if (p.kind === 'arc') {
        octx.lineWidth = 2;
        octx.beginPath();
        octx.arc(p.x, p.y, p.size, Math.PI * 1.12, Math.PI * 1.88);
        octx.stroke();
        octx.globalAlpha = a * 0.55;
        octx.beginPath();
        octx.arc(p.x, p.y + 1, p.size * 0.62, Math.PI * 1.12, Math.PI * 1.88);
        octx.stroke();
      } else if (p.kind === 'wave') {
        var grow = p.size * (1 + (1 - k) * 0.9);
        octx.lineWidth = 3;
        for (var wv = 0; wv < 3; wv++) {
          octx.globalAlpha = a * (1 - wv * 0.28);
          octx.beginPath();
          octx.arc(p.x, p.y, grow * (1 + wv * 0.55), Math.PI * 1.1, Math.PI * 1.9);
          octx.stroke();
        }
      } else {
        octx.save();
        octx.translate(p.x, p.y);
        octx.rotate(p.rot + Math.sin(p.ph + tSec * p.swayF) * 0.25);
        octx.font = '700 ' + p.size.toFixed(1) + 'px "Segoe UI Symbol","Apple Symbols","DejaVu Sans",sans-serif';
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.fillText(p.kind === 'heart' ? '♥' : '♪', 0, 0);
        octx.restore();
      }
    }
    octx.globalAlpha = 1;
  }

  /* ---------- цикл (30 fps, в покое спит) ---------- */
  function tick(ts) {
    rafId = 0;
    if (document.hidden) { lastTs = 0; return; }
    var now = (typeof ts === 'number') ? ts : nowMs();
    if (lastTs && now - lastTs < 30) { rafId = raf(tick); return; }
    var dt = lastTs ? (now - lastTs) / 1000 : 0.033;
    if (dt > 0.08) dt = 0.08;
    if (dt <= 0) dt = 0.033;
    lastTs = now;

    if (purring && now - lastStrokeT > 420) purring = false;
    var timed = now < timedUntil;
    var active = purring || timed;

    if (timed && wavesLeft > 0 && now >= nextWaveT) {
      spawnWave();
      wavesLeft--;
      nextWaveT = now + 500;
    }
    if (purring && now >= nextSpawnT) {
      spawnBurst(6 + ((Math.random() * 5) | 0));
      nextSpawnT = now + 120;
    }
    if (purring && now - lastPurrCall >= 900) purrSound(1.2);

    var target = active ? 1 : 0;
    var rate = active ? 7 : 3.2;
    purrAmt += (target - purrAmt) * Math.min(1, dt * rate);
    if (!active && purrAmt < 0.01) purrAmt = 0;

    if (active) {
      purrAcc += dt;
      while (purrAcc >= 0.35) { purrAcc -= 0.35; purrCount++; setCount(); }
    }

    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.y += p.vy * dt;
      p.x += p.vx * dt + Math.sin(p.ph + (now / 1000) * p.swayF) * p.swayA * dt;
      p.rot += p.rv * dt;
      if (p.y < -40 || p.x < -40 || p.x > W + 40) { parts.splice(i, 1); }
    }

    if (W && H) draw(now);

    if (parts.length || purrAmt > 0.005 || active) {
      rafId = raf(tick);
    } else {
      lastTs = 0;
      if (W && H) octx.clearRect(0, 0, W, H);
    }
  }

  /* ---------- ввод: поглаживание и двойной тап ---------- */
  var dragId = null, dragX = 0, dragY = 0, downX = 0, downY = 0, downT = 0, moveT = 0, moved = 0;
  var lastSign = 0, flips = [], pathSamples = [];
  var speed = 0;
  var lastTapT = -1e9, lastTapX = 0, lastTapY = 0;

  function onDown(e) {
    try {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (dragId !== null) return;
      dragId = e.pointerId;
      dragX = downX = e.clientX;
      dragY = downY = e.clientY;
      downT = nowMs();
      moveT = 0;
      moved = 0;
      lastSign = 0;
      speed = 0;
      flips.length = 0;
      pathSamples.length = 0;
    } catch (err) {}
  }

  function onMove(e) {
    try {
      if (dragId === null || e.pointerId !== dragId) return;
      var now = nowMs();
      var dx = e.clientX - dragX;
      var dy = e.clientY - dragY;
      var adx = Math.abs(dx), ady = Math.abs(dy);
      var d = adx + ady;
      if (d <= 0.01) return;
      dragX = e.clientX;
      dragY = e.clientY;
      moved += d;
      var dtm = moveT ? Math.max(4, now - moveT) : 16;
      moveT = now;
      var inst = d / dtm;
      speed = speed ? speed * 0.7 + inst * 0.3 : inst;

      if (adx >= 0.8) {
        var s = dx > 0 ? 1 : -1;
        if (lastSign !== 0 && s !== lastSign) flips.push(now);
        lastSign = s;
      }
      while (flips.length && now - flips[0] > 500) flips.shift();
      pathSamples.push({ t: now, d: d });
      while (pathSamples.length && now - pathSamples[0].t > 500) pathSamples.shift();
      var wpath = 0;
      for (var i = 0; i < pathSamples.length; i++) wpath += pathSamples[i].d;

      if (flips.length >= 2 && wpath >= 8 && wpath <= 240 && speed >= 0.06) {
        lastStrokeT = now;
        if (!purring) startPurr(now);
      }
    } catch (err2) {}
  }

  function onUp(e) {
    try {
      if (dragId === null) return;
      if (e && e.pointerId !== undefined && e.pointerId !== dragId) return;
      var now = nowMs();
      var wasTap = moved < 12 && now - downT < 260;
      dragId = null;
      moveT = 0;
      speed = 0;
      lastSign = 0;
      flips.length = 0;
      pathSamples.length = 0;
      if (purring) purring = false;
      if (wasTap && RZ.small) {
        if (now - lastTapT < 300 && Math.abs(downX - lastTapX) < 48 && Math.abs(downY - lastTapY) < 48) {
          lastTapT = -1e9;
          startTimedPurr(now);
        } else {
          lastTapT = now;
          lastTapX = downX;
          lastTapY = downY;
        }
      } else if (!wasTap) {
        lastTapT = -1e9;
      }
    } catch (err3) {}
  }

  onPassive(cv, 'pointerdown', onDown);
  onPassive(cv, 'pointermove', onMove);
  onPassive(cv, 'pointerup', onUp);
  onPassive(cv, 'pointercancel', onUp);

  window.addEventListener('resize', layout);
  if (window.ResizeObserver) {
    try {
      var ro = new window.ResizeObserver(function () { layout(); });
      ro.observe(cv);
    } catch (e4) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && rafId) { caf(rafId); rafId = 0; lastTs = 0; }
  });
  window.addEventListener('pagehide', function () {
    if (rafId) { caf(rafId); rafId = 0; lastTs = 0; }
  });

  layout();

  RZ.purr3d = {
    demo: function () { startTimedPurr(nowMs()); },
    count: function () { return purrCount; },
    isPurring: function () { return purring || nowMs() < timedUntil; }
  };
})();
