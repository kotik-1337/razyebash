/* RZ feat #8: ТАБЛО РАЗЪЁБА — электронное табло из счётчика разъебанных букв */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.getElementById('rzf-board-style')) return;

  var counterEl = document.getElementById('destroyedCount');
  if (!counterEl || !counterEl.classList) return;

  var boardEl = null;
  try {
    boardEl = counterEl.closest ? counterEl.closest('.hero__stats') : null;
  } catch (e) { boardEl = null; }
  if (!boardEl) boardEl = counterEl.parentElement || counterEl;

  /* ---------- стили: только инжект, классы с префиксом rzf-board- ---------- */
  var CSS = [
    '.rzf-board-num{display:inline-block;transform-origin:50% 88%;position:relative;will-change:transform}',
    '.rzf-board-num.rzf-board-bump{animation:rzf-board-jump .4s cubic-bezier(.2,.9,.25,1.25),rzf-board-flash .4s ease-out}',
    '.rzf-board-num.rzf-board-glow{animation:rzf-board-glow .55s ease-out}',
    '.hero__stats.rzf-board-jackpot{animation:rzf-board-shake .54s cubic-bezier(.36,.07,.19,.97) both}',
    '.rzf-board-jackpot .rzf-board-num,.rzf-board-num.rzf-board-jackpot{animation:rzf-board-jump .48s cubic-bezier(.2,.9,.25,1.25),rzf-board-rainbow .16s steps(1,end) 3}',
    '@keyframes rzf-board-jump{0%{transform:translateY(0) scale(1)}25%{transform:translateY(-9px) scale(1.3)}55%{transform:translateY(2px) scale(.95)}100%{transform:translateY(0) scale(1)}}',
    '@keyframes rzf-board-flash{0%{color:#c9ff36;text-shadow:none}25%{color:#fff;text-shadow:0 0 10px #c9ff36,0 0 26px rgba(201,255,54,.85)}100%{color:#c9ff36;text-shadow:none}}',
    '@keyframes rzf-board-rainbow{0%{color:#ff3d9a;text-shadow:0 0 12px #ff3d9a}20%{color:#ffe600;text-shadow:0 0 12px #ffe600}40%{color:#00ffd5;text-shadow:0 0 12px #00ffd5}60%{color:#5668ff;text-shadow:0 0 12px #5668ff}80%{color:#ff5b1a;text-shadow:0 0 12px #ff5b1a}100%{color:#c9ff36;text-shadow:0 0 12px #c9ff36}}',
    '@keyframes rzf-board-glow{0%{background:rgba(201,255,54,.38);color:#fff}100%{background:rgba(201,255,54,0);color:#c9ff36}}',
    '@keyframes rzf-board-shake{10%,90%{transform:translate(-2px,1px) rotate(-.4deg)}20%,80%{transform:translate(4px,-1px) rotate(.5deg)}30%,50%,70%{transform:translate(-6px,1px) rotate(-.7deg)}40%,60%{transform:translate(6px,-1px) rotate(.7deg)}}',
    '.rzf-board-plus{position:fixed;z-index:46;pointer-events:none;font-family:var(--mono,Consolas,"Courier New",monospace);font-weight:700;font-size:1rem;line-height:1;color:#c9ff36;text-shadow:0 0 8px rgba(201,255,54,.7),0 1px 2px #0d0b12;white-space:nowrap;-webkit-user-select:none;user-select:none;animation:rzf-board-float .85s cubic-bezier(.2,.7,.3,1) forwards}',
    '.rzf-board-plus.is-hot{color:#ffe600;text-shadow:0 0 10px #ffe600,0 1px 2px #0d0b12;font-size:1.2rem}',
    '.rzf-board-plus .rzf-board-ember{position:absolute;left:100%;top:50%;width:6px;height:6px;margin:-3px 0 0 3px;background:#ff5b1a;box-shadow:0 0 8px #ff5b1a,0 0 14px rgba(255,230,0,.8);animation:rzf-board-ember .7s ease-out forwards}',
    '@keyframes rzf-board-float{0%{opacity:0;transform:translate(-50%,0) scale(.7)}15%{opacity:1;transform:translate(-50%,-10px) scale(1.15)}60%{opacity:1;transform:translate(-50%,-34px) scale(1)}100%{opacity:0;transform:translate(-50%,-58px) scale(.9)}}',
    '@keyframes rzf-board-ember{0%{opacity:1;transform:translate(0,0) scale(1.2);background:#ffe600}40%{opacity:1;background:#ff5b1a}100%{opacity:0;transform:translate(28px,-32px) scale(.3);background:#ff2a2a}}',
    '#rzf-board-jackpot{position:fixed;z-index:58;left:0;top:0;opacity:0;pointer-events:none;box-sizing:border-box;max-width:calc(100vw - 16px);padding:8px 14px;background:#c9ff36;color:#0d0b12;border:3px solid #0d0b12;box-shadow:5px 5px 0 #ff5b1a;font-family:var(--display,Impact,sans-serif);font-size:clamp(1rem,4.2vw,1.5rem);font-weight:900;line-height:1.05;letter-spacing:.02em;text-transform:uppercase;white-space:nowrap;transform:translate(-50%,0) rotate(-2deg);-webkit-user-select:none;user-select:none}',
    '#rzf-board-jackpot.is-on{animation:rzf-board-pop 1.5s ease-out forwards}',
    '@keyframes rzf-board-pop{0%{opacity:0;transform:translate(-50%,10px) rotate(-2deg) scale(.6)}12%{opacity:1;transform:translate(-50%,-6px) rotate(-3deg) scale(1.12)}22%{transform:translate(-50%,-4px) rotate(-2deg) scale(1)}80%{opacity:1;transform:translate(-50%,-8px) rotate(-2deg) scale(1)}100%{opacity:0;transform:translate(-50%,-26px) rotate(-2deg) scale(.94)}}',
    '@media (max-width:700px){.rzf-board-plus{font-size:.85rem}.rzf-board-plus.is-hot{font-size:1rem}#rzf-board-jackpot{padding:6px 10px;box-shadow:3px 3px 0 #ff5b1a}}',
    '@media (prefers-reduced-motion:reduce){.rzf-board-num.rzf-board-bump,.rzf-board-jackpot .rzf-board-num,.rzf-board-num.rzf-board-jackpot,.hero__stats.rzf-board-jackpot{animation:none!important}}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'rzf-board-style';
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  counterEl.classList.add('rzf-board-num');

  /* ---------- утилиты ---------- */
  var bumpTimer = 0;
  var glowTimer = 0;
  var jpTimer = 0;
  var lastPop = 0;
  var capEl = null;
  var capTimer = 0;

  function hasAudio(name) {
    return !!(RZ.audio && typeof RZ.audio[name] === 'function');
  }
  function audioOn() {
    if (!RZ.audio) return false;
    if (typeof RZ.audio.enabled === 'function') {
      try { return !!RZ.audio.enabled(); } catch (e) { return false; }
    }
    return true;
  }
  function popThrottled() {
    var now = Date.now();
    if (now - lastPop < 40) return;
    if (!hasAudio('pop') || !audioOn()) return;
    lastPop = now;
    try { RZ.audio.pop(); } catch (e) { /* звук не критичен */ }
  }
  function ding() {
    if (!hasAudio('ding') || !audioOn()) return;
    try { RZ.audio.ding(); } catch (e) { /* звук не критичен */ }
  }
  function clamp(v, a, b) {
    if (b < a) return (a + b) / 2;
    return v < a ? a : (v > b ? b : v);
  }

  function bump() {
    window.clearTimeout(bumpTimer);
    counterEl.classList.remove('rzf-board-bump');
    void counterEl.offsetWidth;
    counterEl.classList.add('rzf-board-bump');
    bumpTimer = window.setTimeout(function () {
      counterEl.classList.remove('rzf-board-bump');
    }, 440);
  }

  function glow() {
    window.clearTimeout(glowTimer);
    counterEl.classList.remove('rzf-board-glow');
    void counterEl.offsetWidth;
    counterEl.classList.add('rzf-board-glow');
    glowTimer = window.setTimeout(function () {
      counterEl.classList.remove('rzf-board-glow');
    }, 600);
  }

  function jackpotShake() {
    window.clearTimeout(bumpTimer);
    counterEl.classList.remove('rzf-board-bump');
    window.clearTimeout(jpTimer);
    if (boardEl !== counterEl) counterEl.classList.remove('rzf-board-jackpot');
    boardEl.classList.remove('rzf-board-jackpot');
    void boardEl.offsetWidth;
    boardEl.classList.add('rzf-board-jackpot');
    jpTimer = window.setTimeout(function () {
      boardEl.classList.remove('rzf-board-jackpot');
      counterEl.classList.remove('rzf-board-jackpot');
    }, 640);
  }

  /* ---------- плавающий +1 с огоньком ---------- */
  function spawnPlus(delta, hot) {
    if (RZ.reduced) return;
    var r;
    try { r = counterEl.getBoundingClientRect(); } catch (e) { return; }
    if (!r) return;
    var vw = window.innerWidth || (RZ.W || 0) || 360;
    var vh = window.innerHeight || (RZ.H || 0) || 640;
    if (r.bottom < -20 || r.top > vh + 20) return;

    var span = document.createElement('span');
    span.className = 'rzf-board-plus' + (hot ? ' is-hot' : '');
    span.setAttribute('aria-hidden', 'true');
    var amount = delta > 1 ? delta : 1;
    span.appendChild(document.createTextNode('+' + amount));
    var ember = document.createElement('i');
    ember.className = 'rzf-board-ember';
    span.appendChild(ember);

    var x = r.right + 8;
    if (x > vw - 26) x = r.left + r.width / 2;
    x = clamp(x, 26, vw - 26);
    var y = clamp(r.top + r.height * 0.15, 26, vh - 40);
    span.style.left = x + 'px';
    span.style.top = y + 'px';

    var dead = false;
    function kill() {
      if (dead) return;
      dead = true;
      if (span.parentNode) span.parentNode.removeChild(span);
    }
    function onEnd(e) {
      if (e && e.target !== span) return;
      kill();
    }
    span.addEventListener('animationend', onEnd);
    span.addEventListener('webkitAnimationEnd', onEnd);
    document.body.appendChild(span);
    window.setTimeout(kill, 1200);
  }

  /* ---------- всплывающая подпись юбилея ---------- */
  function ensureCaption() {
    if (capEl && capEl.parentNode) return capEl;
    capEl = document.createElement('div');
    capEl.id = 'rzf-board-jackpot';
    capEl.setAttribute('aria-hidden', 'true');
    capEl.addEventListener('animationend', function (e) {
      if (e && e.target === capEl) capEl.classList.remove('is-on');
    });
    document.body.appendChild(capEl);
    return capEl;
  }

  function showCaption(n) {
    if (RZ.reduced) return;
    var el = ensureCaption();
    el.classList.remove('is-on');
    el.textContent = n + ' БУКВ \u2014 ЕБАТЬ!';
    el.style.visibility = 'hidden';
    el.style.left = '0px';
    el.style.top = '0px';
    void el.offsetWidth;
    var w = el.offsetWidth || 220;
    var vw = window.innerWidth || (RZ.W || 0) || 360;
    var vh = window.innerHeight || (RZ.H || 0) || 640;
    var r;
    try { r = boardEl.getBoundingClientRect(); } catch (e) { r = { left: 0, right: w, top: 20, bottom: 40, width: w, height: 20 }; }
    var cx = r.left + r.width / 2;
    var half = w / 2 + 8;
    if (vw - half < half) cx = vw / 2;
    else cx = clamp(cx, half, vw - half);
    var top = r.top - 56;
    if (top < 66) top = clamp(r.bottom + 12, 8, vh - 64);
    el.style.left = Math.round(cx) + 'px';
    el.style.top = Math.round(top) + 'px';
    el.style.visibility = '';
    void el.offsetWidth;
    el.classList.add('is-on');
    window.clearTimeout(capTimer);
    capTimer = window.setTimeout(function () {
      if (capEl) capEl.classList.remove('is-on');
    }, 1600);
  }

  /* ---------- реакция на рост счётчика ---------- */
  function celebrate(n, delta) {
    var isJp = n > 0 && n % 50 === 0;
    popThrottled();

    if (RZ.reduced) {
      glow();
      return;
    }

    if (isJp) {
      jackpotShake();
      var cx = 40, cy = 30;
      try {
        var r = counterEl.getBoundingClientRect();
        var vw = window.innerWidth || (RZ.W || 0) || 360;
        var vh = window.innerHeight || (RZ.H || 0) || 640;
        cx = clamp(r.left + r.width / 2, 20, vw - 20);
        cy = clamp(r.top + r.height / 2, 20, vh - 20);
      } catch (e) { /* координаты по умолчанию */ }
      if (typeof RZ.confettiBurst === 'function') {
        try { RZ.confettiBurst(40, cx, cy); } catch (e) { /* не критично */ }
      }
      ding();
      showCaption(n);
    } else {
      bump();
    }

    spawnPlus(delta, isJp);
  }

  /* ---------- наблюдение за счётчиком (только чтение) ---------- */
  function parseCount() {
    var raw = (counterEl.textContent || '').replace(/[^0-9]/g, '');
    if (!raw) return NaN;
    return parseInt(raw, 10);
  }
  var last = parseCount();
  if (!isFinite(last)) last = 0;

  if (typeof MutationObserver !== 'function') return;
  var mo = new MutationObserver(function () {
    var n = parseCount();
    if (!isFinite(n)) return;
    if (n > last) {
      var delta = n - last;
      last = n;
      celebrate(n, delta);
    } else if (n !== last) {
      last = n;
    }
  });
  mo.observe(counterEl, { childList: true, characterData: true, subtree: true });

  /* ---------- демо-хинт: Shift+клик по табло добавляет +1 (для проверки) ---------- */
  counterEl.addEventListener('click', function (e) {
    if (!e.shiftKey) return;
    var cur = parseCount();
    if (!isFinite(cur)) cur = 0;
    counterEl.textContent = String(cur + 1);
  }, { passive: true });
})();
