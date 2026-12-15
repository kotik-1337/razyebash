/* Фича №16: «СИСТЕМА ПАЛА» — секрет красной кнопки.
   5 быстрых кликов по #redBtn (2,5 с; на 390 — 3 с) запускают аварию:
   красная виньетка-пульсация, плашка «⚠ СИСТЕМА ПАЛА ⚠» с отсчётом 3…2…1,
   сирена (свой AudioContext), тряска. На нуле — чёрная шторка 120 мс,
   затем RZ.confettiBurst(60) и RZ.toast. Кулдаун 15 с. Состояния ui.js не трогаем. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;
  var redBtn = document.getElementById('redBtn');
  if (!redBtn) return;

  var STYLE_ID = 'rzf-proto-style';
  var COOLDOWN_MS = 15000;
  var NEED_CLICKS = 5;
  var busy = false;
  var cooldownUntil = 0;
  var stamps = [];
  var timers = [];
  var sirenCtx = null;
  var overlay = null;
  var vignette = null;
  var titleEl = null;
  var subEl = null;
  var shutter = null;
  var TOAST_MSG = 'Работает! Шутка. Не нажимай так больше, блять.';

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var css = ''
      + '#rzf-proto-overlay{position:fixed;left:0;top:0;right:0;bottom:0;z-index:48;'
      + 'pointer-events:none;display:flex;align-items:center;justify-content:center;'
      + 'box-sizing:border-box;padding:5vw 4vw;opacity:0;visibility:hidden;'
      + 'transition:opacity .2s linear,visibility 0s linear .2s;}'
      + '#rzf-proto-overlay.rzf-proto-on{opacity:1;visibility:visible;'
      + 'transition:opacity .12s linear,visibility 0s linear 0s;}'
      + '#rzf-proto-overlay .rzf-proto-vignette{position:absolute;left:0;top:0;right:0;bottom:0;'
      + 'background:radial-gradient(ellipse at center,rgba(255,40,40,.16) 0%,rgba(220,0,0,.42) 48%,rgba(120,0,0,.82) 82%,rgba(60,0,0,.94) 100%);}'
      + '#rzf-proto-overlay.rzf-proto-pulse .rzf-proto-vignette{animation:rzf-proto-pulse .5s ease-in-out infinite;}'
      + '#rzf-proto-overlay .rzf-proto-plate{position:relative;z-index:1;max-width:100%;text-align:center;pointer-events:none;}'
      + '#rzf-proto-overlay .rzf-proto-title{font-family:"Sofia Sans Extra Condensed",Impact,"Arial Narrow",sans-serif;'
      + 'font-weight:900;text-transform:uppercase;line-height:.95;letter-spacing:.04em;'
      + 'font-size:clamp(1.2rem,6vw,3rem);color:#fff;overflow-wrap:anywhere;word-break:break-word;'
      + 'text-shadow:0 0 16px #ff1a1a,0 0 40px rgba(255,0,0,.75),0 2px 0 #5a0000;}'
      + '#rzf-proto-overlay .rzf-proto-sub{font-family:"Sofia Sans Extra Condensed",Impact,"Arial Narrow",sans-serif;'
      + 'font-weight:900;text-transform:uppercase;letter-spacing:.06em;margin-top:10px;'
      + 'font-size:clamp(1.05rem,4.6vw,2.2rem);color:#ffdada;overflow-wrap:anywhere;'
      + 'text-shadow:0 0 14px rgba(255,0,0,.9),0 1px 0 #4d0000;}'
      + '#rzf-proto-overlay.rzf-proto-pulse .rzf-proto-title,'
      + '#rzf-proto-overlay.rzf-proto-pulse .rzf-proto-sub{animation:rzf-proto-blink .6s steps(2,end) infinite;}'
      + '#rzf-proto-overlay.rzf-proto-static .rzf-proto-sub{display:none;}'
      + '#rzf-proto-shutter{position:fixed;left:0;top:0;right:0;bottom:0;z-index:49;background:#000;'
      + 'pointer-events:none;opacity:0;visibility:hidden;}'
      + '#rzf-proto-shutter.rzf-proto-on{opacity:1;visibility:visible;}'
      + '@keyframes rzf-proto-pulse{0%,100%{opacity:.55;}50%{opacity:1;}}'
      + '@keyframes rzf-proto-blink{0%,100%{opacity:1;}50%{opacity:.18;}}';
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureNodes() {
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'rzf-proto-overlay';
      overlay.className = 'rzf-proto-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      vignette = document.createElement('div');
      vignette.className = 'rzf-proto-vignette';
      var plate = document.createElement('div');
      plate.className = 'rzf-proto-plate';
      titleEl = document.createElement('div');
      titleEl.className = 'rzf-proto-title';
      subEl = document.createElement('div');
      subEl.className = 'rzf-proto-sub';
      plate.appendChild(titleEl);
      plate.appendChild(subEl);
      overlay.appendChild(vignette);
      overlay.appendChild(plate);
      document.body.appendChild(overlay);
    }
    if (!shutter) {
      shutter = document.createElement('div');
      shutter.id = 'rzf-proto-shutter';
      shutter.className = 'rzf-proto-shutter';
      shutter.setAttribute('aria-hidden', 'true');
      document.body.appendChild(shutter);
    }
  }

  function later(fn, ms) {
    var id = window.setTimeout(function () {
      for (var i = 0; i < timers.length; i++) {
        if (timers[i] === id) { timers.splice(i, 1); break; }
      }
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    for (var i = 0; i < timers.length; i++) window.clearTimeout(timers[i]);
    timers = [];
  }

  function hideAll() {
    if (overlay) {
      overlay.className = 'rzf-proto-overlay';
    }
    if (shutter) shutter.className = 'rzf-proto-shutter';
  }

  function playSiren() {
    try {
      if (!RZ.audio || typeof RZ.audio.enabled !== 'function' || !RZ.audio.enabled()) return;
      if (typeof RZ.audio.unavailable === 'function' && RZ.audio.unavailable()) return;
      if (typeof RZ.audio.ensure === 'function' && RZ.audio.ensure() === false) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sirenCtx) sirenCtx = new AC();
      if (sirenCtx.state === 'suspended' && sirenCtx.resume) {
        try { sirenCtx.resume(); } catch (e1) { /* ок */ }
      }
      var t = sirenCtx.currentTime + 0.02;
      var dur = 2.0;
      var osc = sirenCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600, t);
      var step = 0.25;
      for (var i = 0; i < 8; i++) {
        osc.frequency.linearRampToValueAtTime((i % 2 === 0) ? 900 : 600, t + step * (i + 1));
      }
      var lp = sirenCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      lp.Q.value = 0.8;
      var g = sirenCtx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.06);
      g.gain.setValueAtTime(0.08, t + dur - 0.25);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(sirenCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    } catch (e) {
      /* сирена необязательна — тихо обходимся */
    }
  }

  function sayShake() {
    if (typeof RZ.shakeScreen === 'function') RZ.shakeScreen();
  }

  function toastEnd() {
    if (typeof RZ.toast === 'function') RZ.toast(TOAST_MSG);
  }

  function finish() {
    clearTimers();
    hideAll();
    busy = false;
  }

  function runReduced() {
    ensureNodes();
    overlay.className = 'rzf-proto-overlay rzf-proto-on rzf-proto-static';
    titleEl.textContent = 'СИСТЕМА ПАЛА';
    subEl.textContent = '';
    later(function () {
      hideAll();
      toastEnd();
      busy = false;
    }, 1500);
  }

  function runFull() {
    var W = (typeof RZ.W === 'number' && RZ.W > 0) ? RZ.W : (window.innerWidth || 0);
    var H = (typeof RZ.H === 'number' && RZ.H > 0) ? RZ.H : (window.innerHeight || 0);
    ensureNodes();
    overlay.className = 'rzf-proto-overlay rzf-proto-on rzf-proto-pulse';
    titleEl.textContent = '⚠ СИСТЕМА ПАЛА ⚠';
    subEl.textContent = 'ПЕРЕЗАГРУЗКА ЧЕРЕЗ 3…';
    playSiren();
    sayShake();

    later(function () {
      subEl.textContent = 'ПЕРЕЗАГРУЗКА ЧЕРЕЗ 2…';
      sayShake();
    }, 1200);

    later(function () {
      subEl.textContent = 'ПЕРЕЗАГРУЗКА ЧЕРЕЗ 1…';
      sayShake();
    }, 2400);

    later(function () {
      subEl.textContent = 'ПЕРЕЗАГРУЗКА…';
      shutter.className = 'rzf-proto-shutter rzf-proto-on';
    }, 3600);

    later(function () {
      hideAll();
      if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(60, W * 0.5, H * 0.4);
      toastEnd();
      busy = false;
    }, 3720);
  }

  function start() {
    busy = true;
    cooldownUntil = Date.now() + COOLDOWN_MS;
    stamps = [];
    clearTimers();
    if (RZ.reduced) {
      runReduced();
    } else {
      runFull();
    }
  }

  function onClick() {
    var now = Date.now();
    if (busy || now < cooldownUntil) {
      stamps = [];
      return;
    }
    var win = RZ.small ? 3000 : 2500;
    var fresh = [];
    for (var i = 0; i < stamps.length; i++) {
      if (now - stamps[i] <= win) fresh.push(stamps[i]);
    }
    fresh.push(now);
    stamps = fresh;
    if (stamps.length >= NEED_CLICKS) {
      start();
    }
  }

  injectStyle();
  redBtn.addEventListener('click', onClick, { passive: true });
})();
