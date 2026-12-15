/* RZ feat #26 «ХАОС-ПЕРЕГРУЗ»: двойной клик по «Всё, блять, конец страницы.» (.foot__big)
   или Shift+X (вне полей ввода) запускает 8-секундный хаос: сверху ползёт полоса
   «ПЕРЕЗАГРУЗКА РЕАЛЬНОСТИ: N%», и каждые ~1.2 с по кругу без повторов включается
   одно из безумств — инверсия цветов, экранные разрывы, дождь пиксельных котов и букв,
   залпы конфетти, тряска с «БУМ», матерные тосты. Финал — салют, взрыв и
   «ХАОС ЗАВЕРШЁН. ТЫ ВЫЖИЛ, БЛЯТЬ.». Свой независимый «дирижёр» и свой канвас.
   RZ.small: 6 с, 12 спрайтов, без filter:invert (только hue-rotate 0.3 с), explosion(0.5)
   вместо boom, полоса на всю ширину шрифтом 10 px.
   RZ.reduced: без канваса, фильтров и тряски — цепочка тостов + ding/sparkle каждые 1.2 с, 4 с. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;
  if (document.getElementById('rz-ch-css')) return;

  var PASSIVE = { passive: true };
  var STEP_MS = 1200;
  var DUR_BIG = 8000;
  var DUR_SMALL = 6000;
  var DUR_REDUCED = 4000;
  var TEAR_MS = 250;
  var RAIN_MS = 1000;
  var TOASTS = ['ХАОС 67%', 'ВСЁ ПО ПЛАНУ, БЛЯТЬ', 'КАТАЕТСЯ КОЛЕСО САНСАРЫ', 'НЕ ССЫ, ПРОДОЛЖАЕМ'];
  var FINAL_MSG = 'ХАОС ЗАВЕРШЁН. ТЫ ВЫЖИЛ, БЛЯТЬ.';
  var LETTERS = ['Р', 'А', 'З', 'Ъ', 'Е', 'Б', 'А', 'Ш', 'Ь', 'Х', 'У', 'Я', 'К', 'П', 'О', 'Ж', '!', '?'];
  var BRIGHT = (RZ.BRIGHT && RZ.BRIGHT.length) ? RZ.BRIGHT : ['#ff00d4', '#ffe600', '#00ffd5', '#ff3d2a', '#c9ff36', '#7cff00', '#ff0055', '#00b3ff', '#8a2be2'];
  var CAT_COLORS = ['#ff5b1a', '#c9ff36', '#ff3d9a', '#00ffd5', '#ffe600', '#5668ff'];

  var rafFn = window.requestAnimationFrame ? function (fn) { return window.requestAnimationFrame(fn); } : function (fn) { return window.setTimeout(fn, 16); };
  var cafFn = window.cancelAnimationFrame ? function (id) { window.cancelAnimationFrame(id); } : function (id) { window.clearTimeout(id); };

  /* ---------- стили ---------- */
  var css = [
    '#rz-ch-bar{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:52;pointer-events:none;width:460px;max-width:88vw;height:26px;box-sizing:border-box;border:2px solid #0d0b12;border-radius:8px;background:#0d0b12;overflow:hidden;box-shadow:3px 3px 0 rgba(0,0,0,.45);font-family:var(--display,"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif);font-weight:900;font-size:14px;line-height:1;letter-spacing:.06em;text-transform:uppercase;color:#f5efe2;opacity:0;transition:opacity .12s;-webkit-user-select:none;user-select:none}',
    '#rz-ch-bar.rzch-bar--on{opacity:1}',
    '#rz-ch-bar .rzch-bar__fill{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#ff5b1a,#ff3d9a,#ffe600,#c9ff36,#00ffd5,#5668ff);background-size:200% 100%;animation:rzch-slide .7s linear infinite}',
    '#rz-ch-bar .rzch-bar__label{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;text-shadow:0 1px 0 #0d0b12,0 0 4px #0d0b12,0 0 2px #0d0b12}',
    '@keyframes rzch-slide{0%{background-position:0 0}100%{background-position:-200% 0}}',
    'html.rzch-invert #main{animation:rzch-inv .5s linear both}',
    '@keyframes rzch-inv{0%{filter:invert(0) hue-rotate(0deg)}12%{filter:invert(1) hue-rotate(90deg)}86%{filter:invert(1) hue-rotate(90deg)}100%{filter:invert(0) hue-rotate(0deg)}}',
    'html.rzch-hue #main{animation:rzch-hue .3s linear both}',
    '@keyframes rzch-hue{0%{filter:hue-rotate(0deg) saturate(1)}35%{filter:hue-rotate(160deg) saturate(1.6)}100%{filter:hue-rotate(0deg) saturate(1)}}',
    '#rz-ch-canvas{position:fixed;left:0;top:0;width:100%;height:100%;z-index:42;pointer-events:none;display:block}',
    '#rz-ch-canvas.rzch-diff{mix-blend-mode:difference}',
    '@media (max-width:700px){#rz-ch-bar{left:0;right:0;top:0;transform:none;width:100%;max-width:none;height:auto;border-radius:0;border-left:0;border-right:0;border-top:0;box-shadow:none;font-size:10px}#rz-ch-bar .rzch-bar__label{position:relative;display:block;text-align:center;padding:6px 4px}}'
  ];
  var styleEl = document.createElement('style');
  styleEl.id = 'rz-ch-css';
  styleEl.appendChild(document.createTextNode(css.join('\n')));
  (document.head || document.documentElement).appendChild(styleEl);

  function nowMs() {
    if (window.performance && typeof window.performance.now === 'function') return window.performance.now();
    return Date.now();
  }
  function viewW() {
    if (typeof RZ.W === 'number' && RZ.W > 0) return RZ.W;
    return window.innerWidth || 390;
  }
  function viewH() {
    if (typeof RZ.H === 'number' && RZ.H > 0) return RZ.H;
    return window.innerHeight || 700;
  }
  function sfx(name, arg) {
    var a = RZ.audio;
    if (!a || typeof a[name] !== 'function') return;
    try {
      if (typeof a.enabled === 'function' && !a.enabled()) return;
      a[name](arg);
    } catch (e) {}
  }
  function say(msg) {
    if (typeof RZ.toast === 'function') {
      try { RZ.toast(msg); } catch (e) {}
    }
  }

  /* ---------- состояние дирижёра ---------- */
  var state = {
    active: false,
    t0: 0,
    phase: -1,
    timer: 0,
    raf: 0,
    dur: DUR_BIG,
    finishT: 0,
    small: false,
    reduced: false,
    lastPct: -1,
    bag: [],
    lastIdx: -1,
    chaosN: 0,
    toastIdx: -1,
    redN: 0,
    mode: '',
    until: 0,
    lastFrame: 0,
    strips: [],
    sprites: []
  };
  var timeouts = [];

  function later(fn, ms) {
    timeouts.push(window.setTimeout(fn, ms));
  }
  function clearLater() {
    for (var i = 0; i < timeouts.length; i++) window.clearTimeout(timeouts[i]);
    timeouts.length = 0;
  }

  /* ---------- полоса прогресса ---------- */
  var bar = null, barFill = null, barLabel = null;
  function ensureBar() {
    if (bar) return;
    bar = document.createElement('div');
    bar.id = 'rz-ch-bar';
    bar.className = 'rzch-bar';
    bar.setAttribute('aria-hidden', 'true');
    barFill = document.createElement('span');
    barFill.className = 'rzch-bar__fill';
    barLabel = document.createElement('span');
    barLabel.className = 'rzch-bar__label';
    barLabel.textContent = 'ПЕРЕЗАГРУЗКА РЕАЛЬНОСТИ: 0%';
    bar.appendChild(barFill);
    bar.appendChild(barLabel);
    (document.body || document.documentElement).appendChild(bar);
    void bar.offsetWidth;
  }
  function updateBar(p) {
    if (!bar) return;
    var pct = Math.floor(p * 100);
    if (pct > 100) pct = 100;
    if (pct < 0) pct = 0;
    if (pct === state.lastPct) return;
    state.lastPct = pct;
    if (barFill) barFill.style.width = pct + '%';
    if (barLabel) barLabel.textContent = 'ПЕРЕЗАГРУЗКА РЕАЛЬНОСТИ: ' + pct + '%';
  }
  function showBar() {
    ensureBar();
    state.lastPct = -1;
    if (bar) bar.classList.add('rzch-bar--on');
    updateBar(0);
  }
  function hideBar() {
    if (bar) bar.classList.remove('rzch-bar--on');
  }

  /* ---------- свой канвас (DPR ≤ 1.35) ---------- */
  var cv = null, ctx = null, dpr = 1, cw = 0, ch = 0;

  function sizeCanvas() {
    if (!cv || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    if (dpr < 1) dpr = 1;
    cw = window.innerWidth || viewW();
    ch = window.innerHeight || viewH();
    cv.width = Math.max(1, Math.round(cw * dpr));
    cv.height = Math.max(1, Math.round(ch * dpr));
    cv.style.width = cw + 'px';
    cv.style.height = ch + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function ensureCanvas() {
    if (cv && ctx) {
      if (cw !== (window.innerWidth || viewW()) || ch !== (window.innerHeight || viewH())) sizeCanvas();
      return true;
    }
    if (cv) return false;
    cv = document.createElement('canvas');
    cv.id = 'rz-ch-canvas';
    cv.setAttribute('aria-hidden', 'true');
    try { ctx = cv.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) { cv = null; return false; }
    (document.body || document.documentElement).appendChild(cv);
    sizeCanvas();
    return true;
  }
  function clearCanvas() {
    if (!cv || !ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- пиксельный кот 10×8 (только fillRect) ---------- */
  var CAT_ART = [
    '.X......X.',
    'XXX....XXX',
    'XXXXXXXXXX',
    'XXoXXXXoXX',
    'XXXXXXXXXX',
    '.XXXooXXX.',
    '..XXXXXX..',
    '...XXXX...'
  ];
  var CAT_BODY = [];
  var CAT_DARK = [];
  (function () {
    for (var r = 0; r < CAT_ART.length; r++) {
      var row = CAT_ART[r];
      for (var c = 0; c < row.length; c++) {
        var sym = row.charAt(c);
        if (sym === 'X') CAT_BODY.push([c, r]);
        else if (sym === 'o') CAT_DARK.push([c, r]);
      }
    }
  })();

  function drawCat(x, y, s, color, flip) {
    var i, cell, col;
    ctx.fillStyle = color;
    for (i = 0; i < CAT_BODY.length; i++) {
      cell = CAT_BODY[i];
      col = flip ? (9 - cell[0]) : cell[0];
      ctx.fillRect(x + col * s, y + cell[1] * s, s + 0.5, s + 0.5);
    }
    ctx.fillStyle = '#0d0b12';
    for (i = 0; i < CAT_DARK.length; i++) {
      cell = CAT_DARK[i];
      col = flip ? (9 - cell[0]) : cell[0];
      ctx.fillRect(x + col * s, y + cell[1] * s, s + 0.5, s + 0.5);
    }
  }

  /* ---------- дождь: спрайты ---------- */
  function makeSprite(fromTop) {
    var isCat = Math.random() < 0.62;
    var sp = {
      cat: isCat,
      x: Math.random() * Math.max(1, cw),
      y: fromTop ? -(20 + Math.random() * 60) : Math.random() * Math.max(1, ch),
      vy: 180 + Math.random() * 420,
      vx: (Math.random() - 0.5) * 90,
      wob: Math.random() * 6.283,
      wobS: 1 + Math.random() * 3,
      size: isCat ? (state.small ? 2 : 2.5 + Math.random() * 2) : (state.small ? 22 : 28 + Math.random() * 26),
      rot: (Math.random() - 0.5) * 1.2,
      vr: (Math.random() - 0.5) * 4,
      char: '',
      color: isCat ? CAT_COLORS[(Math.random() * CAT_COLORS.length) | 0] : BRIGHT[(Math.random() * BRIGHT.length) | 0]
    };
    if (!isCat) sp.char = LETTERS[(Math.random() * LETTERS.length) | 0];
    return sp;
  }

  /* ---------- эффекты ---------- */
  function fxInvert() {
    var el = document.documentElement;
    var cls = state.small ? 'rzch-hue' : 'rzch-invert';
    el.classList.remove('rzch-invert');
    el.classList.remove('rzch-hue');
    void el.offsetWidth;
    el.classList.add(cls);
    later(function () { el.classList.remove(cls); }, state.small ? 320 : 520);
  }

  function fxTears() {
    if (!ensureCanvas()) return;
    if (cv) cv.classList.remove('rzch-diff');
    clearCanvas();
    state.strips = [];
    var n = state.small ? 6 : 8;
    for (var i = 0; i < n; i++) {
      var h = 2 + Math.random() * (state.small ? 8 : 14);
      state.strips.push({
        y: Math.random() * Math.max(1, ch - h),
        h: h,
        w: Math.random() < 0.35 ? cw : 80 + Math.random() * cw * 0.6,
        x: Math.random() * cw - cw * 0.5,
        vx: (Math.random() < 0.5 ? -1 : 1) * (300 + Math.random() * 1400),
        color: (i % 3 === 0) ? '#ffffff' : BRIGHT[(Math.random() * BRIGHT.length) | 0]
      });
    }
    state.mode = 'tears';
    state.until = nowMs() + TEAR_MS;
    if (cv) cv.classList.add('rzch-diff');
    kickRaf();
  }

  function fxRain() {
    if (!ensureCanvas()) return;
    if (cv) cv.classList.remove('rzch-diff');
    clearCanvas();
    var n = state.small ? 12 : 18;
    state.sprites = [];
    for (var i = 0; i < n; i++) state.sprites.push(makeSprite(false));
    state.mode = 'rain';
    state.until = nowMs() + RAIN_MS;
    kickRaf();
  }

  function fxConfetti() {
    if (typeof RZ.confettiBurst !== 'function') return;
    var w = viewW();
    var h = viewH();
    try {
      RZ.confettiBurst(state.small ? 40 : 60, w * (0.15 + Math.random() * 0.7), h * (0.12 + Math.random() * 0.5));
    } catch (e) {}
  }

  function fxBoom() {
    if (typeof RZ.shakeScreen === 'function') {
      try { RZ.shakeScreen(); } catch (e) {}
    }
    var n = state.chaosN % 3;
    state.chaosN += 1;
    if (state.small) {
      if (n === 1) sfx('thump', 0.8);
      else sfx('explosion', 0.5);
    } else if (n === 0) {
      sfx('boom');
    } else if (n === 1) {
      sfx('thump', 0.8);
    } else {
      sfx('explosion', 0.6);
    }
  }

  function fxToast() {
    var i = (Math.random() * TOASTS.length) | 0;
    if (TOASTS.length > 1 && i === state.toastIdx) i = (i + 1) % TOASTS.length;
    state.toastIdx = i;
    say(TOASTS[i]);
  }

  function auxSound() {
    var names = ['whoosh', 'sparkle', 'growl', 'noiseBurst'];
    var name = names[(Math.random() * names.length) | 0];
    if (name === 'growl') sfx('growl', 0.5 + Math.random() * 0.4);
    else if (name === 'noiseBurst') sfx('noiseBurst', 0.1 + Math.random() * 0.1, 0.05);
    else if (name === 'whoosh') sfx('whoosh', 0.8 + Math.random() * 1.0);
    else sfx('sparkle');
  }

  /* ---------- мешок эффектов без повторов подряд ---------- */
  function refillBag() {
    var b = [0, 1, 2, 3, 4, 5];
    for (var i = b.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0;
      var tmp = b[i];
      b[i] = b[j];
      b[j] = tmp;
    }
    if (b.length > 1 && b[0] === state.lastIdx) {
      var t = b[0];
      b[0] = b[1];
      b[1] = t;
    }
    state.bag = b;
  }
  function nextEffectIndex() {
    if (!state.bag.length) refillBag();
    var idx = state.bag.shift();
    state.lastIdx = idx;
    return idx;
  }

  function runEffect() {
    if (!state.active) return;
    var idx = nextEffectIndex();
    state.phase = idx;
    if (idx === 0) fxInvert();
    else if (idx === 1) fxTears();
    else if (idx === 2) fxRain();
    else if (idx === 3) fxConfetti();
    else if (idx === 4) fxBoom();
    else fxToast();
    auxSound();
  }

  /* ---------- тихий режим reduced ---------- */
  function runReduced() {
    if (!state.active) return;
    fxToast();
    if (state.redN % 2 === 0) sfx('ding');
    else sfx('sparkle');
    state.redN += 1;
  }

  /* ---------- отрисовка на канвасе ---------- */
  function drawTears(dt) {
    clearCanvas();
    for (var i = 0; i < state.strips.length; i++) {
      var s = state.strips[i];
      s.x += s.vx * dt;
      if (s.x > cw) s.x = -s.w;
      if (s.x + s.w < 0) s.x = cw;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, s.w, s.h);
    }
  }

  function drawRain(dt, t) {
    clearCanvas();
    var i, s;
    for (i = 0; i < state.sprites.length; i++) {
      s = state.sprites[i];
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(t * 0.006 * s.wobS + s.wob) * 60) * dt;
      if (s.y > ch + 80) {
        state.sprites[i] = makeSprite(true);
        continue;
      }
      if (s.cat) {
        drawCat(s.x, s.y, s.size, s.color, s.vx < 0);
      } else {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot + t * 0.004 * s.vr);
        ctx.fillStyle = s.color;
        ctx.font = '900 ' + Math.round(s.size) + 'px "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.char, 0, 0);
        ctx.restore();
      }
    }
  }

  function drawFrame(t) {
    if (!state.mode) {
      state.lastFrame = t;
      return;
    }
    var dt = state.lastFrame ? (t - state.lastFrame) / 1000 : 0.016;
    state.lastFrame = t;
    if (dt > 0.05) dt = 0.05;
    if (t >= state.until) {
      state.mode = '';
      state.strips.length = 0;
      state.sprites.length = 0;
      if (cv) cv.classList.remove('rzch-diff');
      clearCanvas();
      return;
    }
    if (!ctx) {
      state.mode = '';
      return;
    }
    if (state.mode === 'tears') drawTears(dt);
    else if (state.mode === 'rain') drawRain(dt, t);
  }

  function tick() {
    state.raf = 0;
    if (!state.active) return;
    if (state.reduced) return;
    var t = nowMs();
    var p = (t - state.t0) / state.dur;
    if (p < 0) p = 0;
    if (p > 1) p = 1;
    updateBar(p);
    drawFrame(t);
    if (p >= 1) {
      finish();
      return;
    }
    state.raf = rafFn(tick);
  }

  function kickRaf() {
    if (!state.active || state.reduced) return;
    if (!state.raf) state.raf = rafFn(tick);
  }

  /* ---------- старт / финиш ---------- */
  function start() {
    if (state.active) return;
    state.active = true;
    state.small = !!RZ.small;
    state.reduced = !!RZ.reduced;
    state.t0 = nowMs();
    state.lastFrame = 0;
    state.lastPct = -1;
    state.phase = -1;
    state.bag = [];
    state.lastIdx = -1;
    state.chaosN = 0;
    state.toastIdx = -1;
    state.redN = 0;
    state.mode = '';
    state.until = 0;
    state.strips = [];
    state.sprites = [];
    state.dur = state.reduced ? DUR_REDUCED : (state.small ? DUR_SMALL : DUR_BIG);

    if (state.reduced) {
      runReduced();
      state.timer = window.setInterval(runReduced, STEP_MS);
      state.finishT = window.setTimeout(finish, state.dur);
      return;
    }

    showBar();
    state.timer = window.setInterval(runEffect, STEP_MS);
    state.finishT = window.setTimeout(finish, state.dur);
    state.raf = rafFn(tick);
    runEffect();
  }

  function finish() {
    if (!state.active) return;
    state.active = false;
    if (state.timer) { window.clearInterval(state.timer); state.timer = 0; }
    if (state.finishT) { window.clearTimeout(state.finishT); state.finishT = 0; }
    if (state.raf) { cafFn(state.raf); state.raf = 0; }
    clearLater();

    var el = document.documentElement;
    el.classList.remove('rzch-invert');
    el.classList.remove('rzch-hue');
    hideBar();
    state.mode = '';
    state.strips.length = 0;
    state.sprites.length = 0;
    if (cv) cv.classList.remove('rzch-diff');
    clearCanvas();

    if (state.reduced) {
      say(FINAL_MSG);
      return;
    }

    var w = viewW();
    var h = viewH();
    if (typeof RZ.confettiBurst === 'function') {
      try { RZ.confettiBurst(state.small ? 90 : 160, w / 2, h * 0.35); } catch (e) {}
    }
    sfx('explosion', state.small ? 0.5 : 1);
    say(FINAL_MSG);
  }

  /* ---------- триггеры: dblclick по .foot__big и Shift+X ---------- */
  function inField(target) {
    if (!target || !target.closest) return false;
    try { return !!target.closest('input,textarea,select,[contenteditable]'); } catch (e) { return false; }
  }
  function onDbl(e) {
    var t = e && e.target;
    if (!t || !t.closest) return;
    try {
      if (t.closest('.foot__big')) start();
    } catch (err) {}
  }
  function onKey(e) {
    if (!e || e.repeat) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!e.shiftKey) return;
    var isX = (e.code === 'KeyX') || e.key === 'x' || e.key === 'X' || e.key === 'ч' || e.key === 'Ч';
    if (!isX) return;
    if (inField(e.target)) return;
    start();
  }

  document.addEventListener('dblclick', onDbl, PASSIVE);
  document.addEventListener('keydown', onKey, PASSIVE);
})();
