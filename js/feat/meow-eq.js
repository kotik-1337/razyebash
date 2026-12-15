/* RZ feat #5: «МЯУ-ЭКВАЛАЙЗЕР» — пиксельные столбики-спектр в левом нижнем углу.
   Честный спектр: патч AudioContext.prototype.createDynamicsCompressor (AnalyserNode
   fftSize 256, smoothing 0.75) от того же ctx; фолбэк — синтетический спектр от
   вызовов RZ.audio, если анализер так и не появился за ~1 с после первого звука. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;

  var COL = {
    lime: (RZ.COLORS && RZ.COLORS.lime) || '#c9ff36',
    pink: (RZ.COLORS && RZ.COLORS.pink) || '#ff3d9a',
    flame: (RZ.COLORS && RZ.COLORS.flame) || '#ff5b1a'
  };
  var OFF_COL = 'rgba(245,239,226,0.08)';
  var ZONE = 0.12;
  var ENV_MIN = 0.02;
  var SOUND_NAMES = ['meow', 'pop', 'boom', 'explosion', 'thump', 'whoosh', 'click',
    'error', 'success', 'splatter', 'ding', 'print', 'hiss', 'growl', 'purr', 'noiseBurst', 'tick', 'sparkle'];
  /* [центр 0..1, ширина, амплитуда] для синтетического спектра */
  var PAT = {
    meow: [0.30, 0.26, 0.95],
    boom: [0.12, 0.20, 1.0],
    explosion: [0.22, 0.34, 1.0],
    thump: [0.10, 0.18, 0.85],
    whoosh: [0.46, 0.30, 0.75],
    pop: [0.60, 0.12, 0.75],
    click: [0.82, 0.10, 0.55],
    tick: [0.62, 0.12, 0.6],
    error: [0.36, 0.20, 0.85],
    success: [0.56, 0.22, 0.8],
    splatter: [0.30, 0.22, 0.9],
    ding: [0.88, 0.10, 0.7],
    print: [0.42, 0.30, 0.6],
    hiss: [0.85, 0.25, 0.55],
    growl: [0.14, 0.20, 0.85],
    purr: [0.20, 0.25, 0.5],
    noiseBurst: [0.34, 0.30, 0.7],
    sparkle: [0.92, 0.12, 0.65]
  };

  function nowMs() {
    if (window.performance && window.performance.now) return window.performance.now();
    return Date.now();
  }
  function raf(cb) {
    if (window.requestAnimationFrame) return window.requestAnimationFrame(cb);
    return window.setTimeout(function () { cb(nowMs()); }, 33);
  }
  function caf(id) {
    if (window.cancelAnimationFrame) { window.cancelAnimationFrame(id); return; }
    window.clearTimeout(id);
  }
  function zeros(count) {
    var a = [];
    for (var i = 0; i < count; i++) a.push(0);
    return a;
  }

  /* ---------- состояние ---------- */
  var canvas = null;
  var g = null;
  var n = 20, W = 170, H = 64, dpr = 1;
  var segH = 3, segGap = 1, maxSegs = 15, padX = 2, padBottom = 2, padTop = 2;
  var stepX = 8, barW = 6;
  var env = [], tgtBuf = [], smBuf = [], rawBuf = [], base = [], synthBuf = [], edges = [];

  var analyser = null, freq = null, calib = 5, lastMax = 0;
  var sawAny = false, firstSoundAt = 0, hasFirst = false, holdUntil = 0, wasOn = true;
  var rafId = 0, running = false, lastFrame = 0;

  function audioOn() {
    var a = RZ.audio;
    if (!a) return false;
    try {
      if (typeof a.unavailable === 'function' && a.unavailable()) return false;
      if (typeof a.enabled === 'function' && !a.enabled()) return false;
    } catch (e) { return false; }
    return true;
  }

  /* ---------- стили и канвас ---------- */
  function injectStyle() {
    if (document.getElementById('rzf-eq-style')) return;
    var st = document.createElement('style');
    st.id = 'rzf-eq-style';
    st.textContent = '#rzf-eq{position:fixed;left:14px;bottom:14px;z-index:36;pointer-events:none;' +
      'width:170px;height:64px;display:block;image-rendering:-moz-crisp-edges;image-rendering:pixelated;}' +
      '@media (max-width:700px){#rzf-eq{left:14px;bottom:84px;width:124px;height:40px;}}';
    (document.head || document.documentElement).appendChild(st);
  }

  function layout() {
    if (!canvas || !g) return;
    var small = !!RZ.small;
    var d = Math.min(window.devicePixelRatio || 1, 1.35);
    if (!(d >= 1)) d = 1;
    n = small ? 12 : 20;
    W = small ? 124 : 170;
    H = small ? 40 : 64;
    dpr = d;
    segH = 3; segGap = 1;
    padX = 2; padBottom = 2; padTop = 2;
    maxSegs = Math.floor((H - padBottom - padTop + segGap) / (segH + segGap));
    stepX = (W - padX * 2) / n;
    barW = Math.max(2, Math.floor(stepX) - 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    try { g.setTransform(dpr, 0, 0, dpr, 0, 0); } catch (e) {}
    try { g.imageSmoothingEnabled = false; } catch (e2) {}
    env = zeros(n); tgtBuf = zeros(n); smBuf = zeros(n);
    rawBuf = zeros(n); base = zeros(n); synthBuf = zeros(n);
    freq = null; edges = [];
    calib = 5; lastMax = 0;
  }

  /* ---------- перехват компрессора: ставим AnalyserNode после него ---------- */
  function patchAC() {
    var ctors = [];
    if (window.AudioContext) ctors.push(window.AudioContext);
    if (window.webkitAudioContext && window.webkitAudioContext !== window.AudioContext) {
      ctors.push(window.webkitAudioContext);
    }
    for (var i = 0; i < ctors.length; i++) {
      var proto = ctors[i] && ctors[i].prototype;
      if (!proto || typeof proto.createDynamicsCompressor !== 'function') continue;
      if (proto.createDynamicsCompressor.__rzfEq) continue;
      (function (p) {
        var orig = p.createDynamicsCompressor;
        function wrapped() {
          var comp = orig.apply(this, arguments);
          try {
            if (comp && typeof this.createAnalyser === 'function') {
              var an = this.createAnalyser();
              an.fftSize = 256;
              try { an.smoothingTimeConstant = 0.75; } catch (e1) {}
              try { an.minDecibels = -90; an.maxDecibels = 0; } catch (e2) {}
              if (typeof comp.connect === 'function') comp.connect(an);
              analyser = an;
              freq = null;
              edges = [];
              calib = 5;
              lastMax = 0;
              holdUntil = nowMs() + 1000;
              kick();
            }
          } catch (e) { /* анализер необязателен */ }
          return comp;
        }
        wrapped.__rzfEq = true;
        p.createDynamicsCompressor = wrapped;
      })(proto);
    }
  }

  /* ---------- фолбэк: оборачиваем методы RZ.audio ---------- */
  function addSynth(name) {
    var p = PAT[name] || [0.4, 0.25, 0.7];
    var c = p[0], w = p[1], a = p[2];
    var inv = n > 1 ? 1 / (n - 1) : 1;
    for (var i = 0; i < n; i++) {
      var dd = (i * inv - c) / w;
      var v = Math.exp(-dd * dd) * a * (0.55 + Math.random() * 0.65);
      if (i === 0 || i === n - 1) v *= 0.8;
      var s = synthBuf[i] + v;
      synthBuf[i] = s > 1 ? 1 : s;
    }
  }

  function onSound(name) {
    if (!g || RZ.reduced) return;
    if (!audioOn()) return;
    var now = nowMs();
    sawAny = true;
    if (!hasFirst) { hasFirst = true; firstSoundAt = now; }
    holdUntil = now + 1000;
    addSynth(name);
    kick();
  }

  function wrapAudio() {
    var a = RZ.audio;
    if (!a) return;
    for (var i = 0; i < SOUND_NAMES.length; i++) {
      (function (name) {
        var orig = a[name];
        if (typeof orig !== 'function' || orig.__rzfEq) return;
        var wrapped = function () {
          var res = orig.apply(this, arguments);
          try { onSound(name); } catch (e) {}
          return res;
        };
        wrapped.__rzfEq = true;
        a[name] = wrapped;
      })(SOUND_NAMES[i]);
    }
  }

  /* ---------- честный спектр ---------- */
  function makeEdges(count, bins) {
    var out = [];
    for (var i = 0; i <= count; i++) {
      var idx = Math.floor(Math.pow(i / count, 0.8) * (bins - 1));
      out.push(idx);
    }
    out[count] = bins;
    return out;
  }

  /* 0 — нет данных, 1 — калибровка (показываем синтетику), 2 — реальный спектр */
  function stepAudio() {
    if (!analyser) return 0;
    var bins = 128;
    try {
      bins = analyser.frequencyBinCount || 128;
      if (!freq || freq.length !== bins) {
        freq = new Uint8Array(bins);
        edges = makeEdges(n, bins);
      }
      analyser.getByteFrequencyData(freq);
    } catch (e) { analyser = null; freq = null; return 0; }
    var i, b, v, mx = 0;
    for (i = 0; i < n; i++) {
      var b0 = edges[i] || 0;
      var b1 = edges[i + 1] || bins;
      if (b1 <= b0) b1 = b0 + 1;
      if (b1 > bins) b1 = bins;
      if (b0 >= bins) b0 = bins - 1;
      v = 0;
      for (b = b0; b < b1; b++) { if (freq[b] > v) v = freq[b]; }
      rawBuf[i] = v / 255;
      if (rawBuf[i] > mx) mx = rawBuf[i];
    }
    if (calib > 0) {
      calib--;
      for (i = 0; i < n; i++) { base[i] = rawBuf[i]; tgtBuf[i] = 0; }
      lastMax = mx;
      return 1;
    }
    /* резкий скачок из тишины (включили звук / стартовал фон) — перекалибровка */
    if (mx > 0.25 && lastMax < 0.05) {
      calib = 4;
      for (i = 0; i < n; i++) { base[i] = rawBuf[i]; tgtBuf[i] = 0; }
      lastMax = mx;
      return 1;
    }
    lastMax = mx;
    for (i = 0; i < n; i++) {
      var r = rawBuf[i];
      var gap = r - base[i];
      if (gap <= 0) base[i] = r + gap * 0.2;
      else base[i] += gap * (gap > 0.09 ? 0.012 : 0.06);
      var margin = 0.04 + 0.055 * base[i];
      var head = 1 - base[i] - margin;
      if (head < 0.07) head = 0.07;
      var t2 = (r - base[i] - margin) / head;
      if (t2 <= ZONE) { tgtBuf[i] = 0; continue; }
      var t = (t2 - ZONE) / (1 - ZONE);
      if (t > 1) t = 1;
      t = Math.pow(t, 0.65) * 1.25;
      tgtBuf[i] = t > 1 ? 1 : t;
    }
    for (i = 0; i < n; i++) {
      var l = i > 0 ? tgtBuf[i - 1] : 0;
      var rt = i < n - 1 ? tgtBuf[i + 1] : 0;
      var m = tgtBuf[i];
      if (l * 0.5 > m) m = l * 0.5;
      if (rt * 0.5 > m) m = rt * 0.5;
      smBuf[i] = m;
    }
    for (i = 0; i < n; i++) tgtBuf[i] = smBuf[i];
    return 2;
  }

  /* ---------- отрисовка ---------- */
  function draw() {
    if (!g) return;
    try { g.clearRect(0, 0, W, H); } catch (e) {}
    var i, s, x, y, f, col, lit, lastCol = '';
    for (i = 0; i < n; i++) {
      x = Math.round(padX + i * stepX + (stepX - barW) * 0.5);
      lit = Math.round(env[i] * maxSegs);
      if (lit > maxSegs) lit = maxSegs;
      if (lit < 0) lit = 0;
      for (s = 0; s < maxSegs; s++) {
        y = H - padBottom - segH - s * (segH + segGap);
        if (s < lit) {
          f = maxSegs > 1 ? s / (maxSegs - 1) : 0;
          col = f < 0.5 ? COL.lime : (f < 0.78 ? COL.pink : COL.flame);
        } else {
          col = OFF_COL;
        }
        if (col !== lastCol) { g.fillStyle = col; lastCol = col; }
        g.fillRect(x, y, barW, segH);
      }
    }
  }

  /* ---------- цикл ~30 fps, спит в покое ---------- */
  function kick() {
    if (!g) return;
    if (!running) {
      running = true;
      lastFrame = 0;
      if (!rafId) rafId = raf(frame);
    }
  }

  function frame() {
    rafId = 0;
    if (!g) { running = false; return; }
    if (document.hidden) { running = false; lastFrame = 0; return; }
    var now = nowMs();
    if (lastFrame && now - lastFrame < 30) {
      rafId = raf(frame);
      return;
    }
    lastFrame = now;

    var on = audioOn();
    if (on && !wasOn) { calib = 4; lastMax = 0; }
    wasOn = on;
    var st = 0;
    if (on && analyser) st = stepAudio();
    var fallback = false;
    if (on && !analyser && sawAny && now - firstSoundAt >= 1000) fallback = true;
    var synthOn = on && (fallback || (!!analyser && st === 1));

    var i, tg, e, alive = false;
    for (i = 0; i < n; i++) {
      tg = st === 2 ? tgtBuf[i] : (synthOn ? synthBuf[i] : 0);
      if (!on) tg = 0;
      e = env[i];
      if (tg > e) e = tg;
      else e = e * (on ? 0.88 : 0.72) + tg * (on ? 0.12 : 0.28);
      if (e < ENV_MIN) e = 0;
      env[i] = e;
      if (e > 0) alive = true;
      if (synthBuf[i] > 0) {
        synthBuf[i] *= 0.86;
        if (synthBuf[i] < 0.005) synthBuf[i] = 0;
        else if (synthOn) alive = true;
      }
    }

    draw();

    if (!on) { sawAny = false; holdUntil = 0; }
    if (on && analyser && now < holdUntil) alive = true;
    if (on && !analyser && sawAny && now < firstSoundAt + 1400) alive = true;

    if (alive) {
      rafId = raf(frame);
    } else {
      running = false;
      lastFrame = 0;
    }
  }

  /* ---------- пауза во фоне, ресайз ---------- */
  function onVis() {
    if (document.hidden) {
      if (rafId) caf(rafId);
      rafId = 0; running = false; lastFrame = 0;
      return;
    }
    if (!g) return;
    var now = nowMs();
    var pending = (analyser && now < holdUntil) || (sawAny && now < firstSoundAt + 1400);
    var hasEnv = false;
    for (var i = 0; i < n; i++) {
      if (env[i] > 0.004 || synthBuf[i] > 0.005) { hasEnv = true; break; }
    }
    if (pending || hasEnv) kick();
  }

  function onResize() {
    if (!canvas || !g) return;
    var small = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
    var d = Math.min(window.devicePixelRatio || 1, 1.35);
    if (!(d >= 1)) d = 1;
    if (small !== (n === 12) || d !== dpr) {
      layout();
      if (!running) draw();
    }
  }

  /* ---------- запуск ---------- */
  function boot() {
    if (RZ.reduced || canvas) return;
    if (!document.body) return;
    injectStyle();
    canvas = document.createElement('canvas');
    canvas.id = 'rzf-eq';
    canvas.className = 'rzf-eq';
    canvas.setAttribute('aria-hidden', 'true');
    try { g = canvas.getContext('2d'); } catch (e) { g = null; }
    if (!g) return;
    document.body.appendChild(canvas);
    layout();
    draw();
    patchAC();
    wrapAudio();
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVis);
  }

  if (document.readyState === 'loading' && !document.body) {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
