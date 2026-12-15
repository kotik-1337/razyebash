/* RZ feat #6: «БАС-ПУЛЬС» — лендинг «дышит» на басах.
   Оборачиваем RZ.audio.boom/explosion/thump/whoosh/noiseBurst (прокси: enabled → оригинал → импульс 0..1),
   импульс гаснет за ~700 мс; rAF ~30 fps двигает неоновую рамку по периметру (z-index 34, pointer-events:none)
   и мини-саб «BASS N%» из 12 столбиков в правом нижнем углу. На 390 саб скрыт (только рамка). RZ.reduced — выкл. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;
  var audio = RZ.audio;
  if (!audio) return;
  if (document.getElementById('rzf-bass-frame')) return;

  var BARS = 12;
  var DUR = 700;
  var MIN_STEP = 30;
  var COL = RZ.COLORS || {};
  var LIME = col(LIME_RGB(), COL.lime, '#c9ff36');
  var PINK = col(PINK_RGB(), COL.pink, '#ff3d9a');

  function LIME_RGB() { return [201, 255, 54]; }
  function PINK_RGB() { return [255, 61, 154]; }
  function col(rgb, hex, fallback) {
    if (typeof hex === 'string' && hex.charAt(0) === '#' && hex.length === 7) {
      var n = parseInt(hex.slice(1), 16);
      if (!isNaN(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    if (fallback) {
      var m = parseInt(fallback.slice(1), 16);
      if (!isNaN(m)) return [(m >> 16) & 255, (m >> 8) & 255, m & 255];
    }
    return rgb;
  }
  function rgba(c, a) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function clamp(v, lo, hi) {
    if (!(v === v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function nowMs() {
    if (window.performance && typeof window.performance.now === 'function') return window.performance.now();
    return Date.now();
  }

  /* ---------- стили ---------- */
  var css = [
    '#rzf-bass-frame{position:fixed;inset:0;pointer-events:none;z-index:34;opacity:0;box-shadow:none;will-change:opacity,box-shadow}',
    '#rzf-bass-sub{position:fixed;right:16px;bottom:16px;z-index:34;pointer-events:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px;opacity:0;will-change:opacity;font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;letter-spacing:.08em;color:' + (COL.lime || '#c9ff36') + ';text-shadow:0 0 8px rgba(201,255,54,.7),1px 1px 0 #0b0b0b;-webkit-user-select:none;user-select:none}',
    '.rzf-bass-bars{display:flex;align-items:flex-end;gap:3px;height:30px;padding:4px 6px;background:rgba(8,8,8,.55);border:1px solid rgba(201,255,54,.35);border-radius:3px;box-shadow:3px 3px 0 rgba(0,0,0,.45)}',
    '.rzf-bass-bar{display:block;width:4px;height:2px;background:linear-gradient(180deg,' + (COL.pink || '#ff3d9a') + ' 0%,' + (COL.lime || '#c9ff36') + ' 100%);border-radius:1px}',
    '.rzf-bass-label{display:block;white-space:nowrap}',
    '@media (max-width:700px){#rzf-bass-sub{display:none}}'
  ];
  var styleEl = document.createElement('style');
  styleEl.id = 'rzf-bass-style';
  styleEl.appendChild(document.createTextNode(css.join('\n')));
  (document.head || document.documentElement).appendChild(styleEl);

  /* ---------- DOM ---------- */
  var root = document.body || document.documentElement;
  var frameEl = document.createElement('div');
  frameEl.id = 'rzf-bass-frame';
  frameEl.setAttribute('aria-hidden', 'true');
  root.appendChild(frameEl);

  var subEl = document.createElement('div');
  subEl.id = 'rzf-bass-sub';
  subEl.setAttribute('aria-hidden', 'true');
  var barsEl = document.createElement('div');
  barsEl.className = 'rzf-bass-bars';
  var barEls = [];
  for (var bi = 0; bi < BARS; bi++) {
    var bar = document.createElement('i');
    bar.className = 'rzf-bass-bar';
    barsEl.appendChild(bar);
    barEls.push(bar);
  }
  var labelEl = document.createElement('span');
  labelEl.className = 'rzf-bass-label';
  labelEl.textContent = 'BASS 0%';
  subEl.appendChild(barsEl);
  subEl.appendChild(labelEl);
  root.appendChild(subEl);

  /* ---------- импульсы и отрисовка ---------- */
  var impulses = [];
  var rafId = 0;
  var lastDraw = 0;
  var lastPct = -1;

  function peakBass(ts) {
    var b = 0;
    for (var i = impulses.length - 1; i >= 0; i--) {
      var im = impulses[i];
      var e = (ts - im.t0) / DUR;
      if (e >= 1) { impulses.splice(i, 1); continue; }
      if (e < 0) e = 0;
      var r = 1 - e;
      var v = im.s * r * Math.sqrt(r);
      if (v > b) b = v;
    }
    return b > 1 ? 1 : b;
  }

  function draw(b) {
    if (b <= 0) {
      frameEl.style.opacity = '0';
      frameEl.style.boxShadow = 'none';
      subEl.style.opacity = '0';
      if (lastPct !== 0) {
        lastPct = 0;
        labelEl.textContent = 'BASS 0%';
      }
      for (var j = 0; j < BARS; j++) barEls[j].style.height = '2px';
      return;
    }
    var b2 = clamp(b, 0, 1);
    frameEl.style.opacity = (0.25 + 0.75 * b2).toFixed(3);
    var a1 = (0.9 * b2).toFixed(2);
    var a2 = (0.55 * b2).toFixed(2);
    var a3 = (0.7 * b2).toFixed(2);
    var w1 = (2 + 3 * b2).toFixed(1);
    var blur1 = (14 + 64 * b2).toFixed(0);
    var spread1 = (2 + 14 * b2).toFixed(0);
    var blur2 = (40 + 170 * b2).toFixed(0);
    var spread2 = (8 + 32 * b2).toFixed(0);
    frameEl.style.boxShadow =
      'inset 0 0 0 ' + w1 + 'px ' + rgba(LIME, a1) + ',' +
      'inset 0 0 ' + blur1 + 'px ' + spread1 + 'px ' + rgba(LIME, a2) + ',' +
      'inset 0 0 ' + blur2 + 'px ' + spread2 + 'px ' + rgba(PINK, a3);

    var pct = Math.round(b2 * 100);
    if (pct !== lastPct) {
      lastPct = pct;
      labelEl.textContent = 'BASS ' + pct + '%';
    }
    if (RZ.small) {
      subEl.style.opacity = '0';
      return;
    }
    subEl.style.opacity = Math.min(1, 0.3 + b2 * 1.1).toFixed(2);
    var phase = nowMs() * 0.012;
    for (var i = 0; i < BARS; i++) {
      var wave = 0.5 + 0.5 * Math.sin(i * 0.9 + phase * (1 + (i % 3) * 0.35));
      var h = 2 + Math.round(b2 * (7 + 21 * wave) * (0.7 + 0.3 * Math.sin((i + 1) * 1.57 + phase)));
      barEls[i].style.height = (h < 2 ? 2 : (h > 28 ? 28 : h)) + 'px';
    }
  }

  function frame(ts) {
    rafId = 0;
    if (RZ.reduced) {
      impulses.length = 0;
      draw(0);
      return;
    }
    if (typeof ts !== 'number') ts = nowMs();
    if (ts - lastDraw >= MIN_STEP) {
      lastDraw = ts;
      var b = peakBass(ts);
      draw(b);
      if (b <= 0.004) {
        if (impulses.length) impulses.length = 0;
        draw(0);
        return;
      }
    } else if (!impulses.length) {
      return;
    }
    rafId = window.requestAnimationFrame(frame);
  }

  function pulse(strength) {
    if (RZ.reduced) return;
    var s = clamp(strength, 0.12, 1);
    var t = nowMs();
    impulses.push({ s: s, t0: t });
    if (impulses.length > 6) impulses.splice(0, impulses.length - 6);
    if (!rafId) {
      lastDraw = 0;
      rafId = window.requestAnimationFrame(frame);
    }
  }

  /* ---------- прокси RZ.audio ---------- */
  function numArg(args, idx, def) {
    var v = args && args.length > idx ? Number(args[idx]) : NaN;
    return (v === v && isFinite(v)) ? v : def;
  }
  var WRAPS = {
    boom: 1,
    explosion: function (a) { return 0.55 + 0.35 * clamp(numArg(a, 0, 1), 0.3, 1.5) / 1.5; },
    thump: function (a) { return 0.6 + 0.3 * clamp(numArg(a, 0, 1), 0, 1.3); },
    whoosh: function (a) { return 0.45 + 0.25 * clamp(numArg(a, 0, 1), 0.4, 2) / 2; },
    noiseBurst: function (a) { return 0.35 + Math.min(0.5, clamp(numArg(a, 1, 0.15), 0, 0.5) * 1.4); }
  };

  function isEnabled() {
    try { return typeof audio.enabled === 'function' ? !!audio.enabled() : true; } catch (e) { return true; }
  }
  function wrap(name, spec) {
    var orig = audio[name];
    if (typeof orig !== 'function') return;
    audio[name] = function () {
      var on = isEnabled();
      var ret = orig.apply(this, arguments);
      if (on && !RZ.reduced) {
        var s = (typeof spec === 'function') ? spec(arguments) : spec;
        if (typeof s === 'number' && s === s) pulse(s);
      }
      return ret;
    };
  }
  for (var key in WRAPS) {
    if (Object.prototype.hasOwnProperty.call(WRAPS, key)) wrap(key, WRAPS[key]);
  }
})();
