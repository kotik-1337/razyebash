/* RZ feat #15: «ТИКЕР-БУНТ» — клик по бегущей строке (.ticker) взбешивает её:
   скорость ×2, конфетти из центра строки, всплывает «БЕГИ, БЛЯТЬ!».
   5 кликов подряд — тикер кренится, дёргается и на 3 с едет назад, как обиженный.
   Префикс rztr-. RZ.reduced — выкл полностью. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;
  if (document.getElementById('rztr-style')) return;

  var CLICKS_FOR_REV = 5;
  var RESET_MS = 4000;
  var BOOST_MS = 2500;
  var REV_MS = 3000;
  var SOUND_THROTTLE = 100;
  var LABEL_LIFE = 1600;
  var LABEL_TEXT = 'БЕГИ, БЛЯТЬ!';

  function nowMs() {
    if (window.performance && typeof window.performance.now === 'function') {
      return window.performance.now();
    }
    return Date.now();
  }
  function listen(el, ev, fn, opts) {
    if (!el || !el.addEventListener) return;
    try { el.addEventListener(ev, fn, opts || false); }
    catch (err) { try { el.addEventListener(ev, fn, false); } catch (e2) {} }
  }
  function audio(name, arg) {
    if (!RZ.audio || typeof RZ.audio[name] !== 'function') return;
    try { RZ.audio[name](arg); } catch (err) {}
  }
  function burst(n, x, y) {
    if (typeof RZ.confettiBurst !== 'function') return;
    try { RZ.confettiBurst(n, x, y); } catch (err) {}
  }

  /* ---------- стили ---------- */
  var css = [
    '.ticker.rztr-boost{border-color:#ff3d9a;box-shadow:0 0 0 3px #ff3d9a,0 0 26px rgba(255,61,154,.75);animation:rztr-jitter .14s steps(2,end) infinite}',
    '.ticker.rztr-boost .ticker__track{animation-timing-function:linear}',
    '@keyframes rztr-jitter{0%{transform:rotate(-.7deg) scale(1.02) translate(0,0)}50%{transform:rotate(-.4deg) scale(1.02) translate(0,-2px)}100%{transform:rotate(-.9deg) scale(1.02) translate(0,1px)}}',
    '@keyframes rztr-revkf{0%{transform:rotate(-.7deg) scale(1.02) scaleX(1) skewX(0deg) translateX(0)}100%{transform:rotate(-1.9deg) scale(1.02) skewX(-12deg) translateX(20px)}}',
    '.ticker.rztr-rev{animation:rztr-revkf 1.5s linear 2 alternate-reverse both}',
    '.ticker.rztr-rev .ticker__track{animation-direction:reverse !important}',
    '.rztr-label{position:fixed;z-index:52;pointer-events:none;margin:0;padding:5px 14px;background:#c9ff36;color:#0d0b12;border:2px solid #0d0b12;border-radius:9px;box-shadow:3px 3px 0 #0d0b12;font-family:var(--display,"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif);font-weight:900;font-size:clamp(16px,4vw,26px);line-height:1;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;-webkit-user-select:none;user-select:none;opacity:0;transform:translate(-50%,-50%);animation:rztr-pop 1.3s cubic-bezier(.2,1.2,.3,1) forwards}',
    '.rztr-label.rztr-soon{background:#ff3d9a;color:#f5efe2;box-shadow:3px 3px 0 #0d0b12,0 0 20px rgba(255,61,154,.8)}',
    '@keyframes rztr-pop{0%{opacity:0;transform:translate(-50%,-50%) scale(.55) rotate(-9deg)}16%{opacity:1;transform:translate(-50%,-50%) scale(1.14) rotate(3deg)}28%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-1deg)}76%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-1deg)}100%{opacity:0;transform:translate(-50%,-64%) scale(.94) rotate(-1deg)}}'
  ];
  var styleEl = document.createElement('style');
  styleEl.id = 'rztr-style';
  styleEl.appendChild(document.createTextNode(css.join('\n')));
  (document.head || document.documentElement).appendChild(styleEl);

  /* ---------- плавающая табличка ---------- */
  function showLabel(cx, top, height, soon) {
    var w = (typeof RZ.W === 'number' && RZ.W > 0) ? RZ.W : (window.innerWidth || 360);
    var h = (typeof RZ.H === 'number' && RZ.H > 0) ? RZ.H : (window.innerHeight || 640);
    var el = document.createElement('span');
    el.className = 'rztr-label' + (soon ? ' rztr-soon' : '');
    el.setAttribute('aria-hidden', 'true');
    el.textContent = soon ? LABEL_TEXT + ' ОБИДЕЛСЯ' : LABEL_TEXT;
    el.style.left = '0px';
    el.style.top = '0px';
    (document.body || document.documentElement).appendChild(el);
    var lw = el.offsetWidth || 150;
    var lh = el.offsetHeight || 30;
    var x = Math.max(lw / 2 + 8, Math.min(w - lw / 2 - 8, cx));
    var y = top - lh / 2 - 6;
    if (y < lh / 2 + 8) y = Math.min(h - lh / 2 - 8, top + height + lh / 2 + 8);
    y = Math.max(lh / 2 + 8, Math.min(h - lh / 2 - 8, y));
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    var removed = false;
    function kill() {
      if (removed) return;
      removed = true;
      if (el.parentNode) el.parentNode.removeChild(el);
    }
    listen(el, 'animationend', kill, false);
    window.setTimeout(kill, LABEL_LIFE);
  }

  /* ---------- состояние тикера ---------- */
  function getState(ticker, track) {
    if (ticker._rztr) return ticker._rztr;
    var orig = 30;
    try {
      var dur = window.getComputedStyle(track).animationDuration;
      if (dur) {
        var first = String(dur).split(',')[0];
        var v = parseFloat(first);
        if (v === v && v > 0) orig = v;
      }
    } catch (err) { orig = 30; }
    ticker._rztr = {
      track: track,
      orig: orig,
      count: 0,
      resetTimer: 0,
      boostTimer: 0,
      revTimer: 0
    };
    return ticker._rztr;
  }

  function stopBoost(state, ticker) {
    window.clearTimeout(state.boostTimer);
    state.boostTimer = 0;
    ticker.classList.remove('rztr-boost');
    state.track.style.animationDuration = '';
  }

  function stopRev(state, ticker) {
    window.clearTimeout(state.revTimer);
    state.revTimer = 0;
    ticker.classList.remove('rztr-rev');
  }

  /* ---------- обработка клика ---------- */
  var lastSound = -1e9;
  function onDocClick(e) {
    if (RZ.reduced) return;
    var target = e.target;
    if (!target || !target.closest) return;
    var ticker = target.closest('.ticker');
    if (!ticker) return;
    var track = ticker.querySelector('.ticker__track');
    if (!track) return;
    var state = getState(ticker, track);

    var rect = ticker.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;

    state.count += 1;
    window.clearTimeout(state.resetTimer);
    state.resetTimer = window.setTimeout(function () { state.count = 0; }, RESET_MS);

    if (state.count >= CLICKS_FOR_REV) {
      state.count = 0;
      stopBoost(state, ticker);
      stopRev(state, ticker);
      ticker.classList.add('rztr-rev');
      state.revTimer = window.setTimeout(function () { stopRev(state, ticker); }, REV_MS);
      audio('growl', 0.7);
      showLabel(cx, rect.top, rect.height, true);
      burst(RZ.small ? 24 : 40, cx, cy);
      return;
    }

    state.track.style.animationDuration = (state.orig / 2) + 's';
    ticker.classList.add('rztr-boost');
    window.clearTimeout(state.boostTimer);
    state.boostTimer = window.setTimeout(function () { stopBoost(state, ticker); }, BOOST_MS);

    showLabel(cx, rect.top, rect.height, false);
    burst(RZ.small ? 14 : 22, cx, cy);

    var t = nowMs();
    if (t - lastSound >= SOUND_THROTTLE) {
      lastSound = t;
      if (RZ.audio && typeof RZ.audio.sparkle === 'function') audio('sparkle');
      else audio('pop');
    }
  }

  listen(document, 'click', onDocClick, { passive: true });
})();
