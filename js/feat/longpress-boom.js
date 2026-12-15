/* RZ feat 17: ЗАРЯДИ И ЕБАНИ — зажми нейтральное место на 0,7 с, отпустишь раньше — «передумал» */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var CHARGE_MS = 700;
  var COOLDOWN_MS = 1000;
  var MOVE_TOL = 10;
  var MOVE_TOL2 = MOVE_TOL * MOVE_TOL;
  var SEGS = 12;
  var FRAME_MS = 33;
  var IGNORE_SEL = 'a,button,input,label,textarea,select,.letter,.cat,canvas,.top';
  var TAU = Math.PI * 2;

  /* ---------- стили: только инжект, префикс rzf-charge- ---------- */
  var style = document.createElement('style');
  style.id = 'rzf-charge-style';
  style.textContent = [
    '#rzf-charge-canvas.rzf-charge-canvas{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:45;display:block;image-rendering:pixelated}',
    '.rzf-charge-boom{position:fixed;left:0;top:0;z-index:70;pointer-events:none;white-space:nowrap;font-family:var(--display,"Sofia Sans Extra Condensed",Impact,"Arial Black",sans-serif);font-weight:900;font-size:clamp(56px,13vw,170px);line-height:1;letter-spacing:.02em;color:#ffe600;text-shadow:5px 5px 0 #ff5b1a,-3px -3px 0 #0d0b12,3px -3px 0 #0d0b12,-3px 3px 0 #0d0b12;transform:translate(-50%,-50%);opacity:0;animation:rzf-charge-boom-kf .5s cubic-bezier(.15,.9,.25,1) both;will-change:transform,opacity}',
    '@keyframes rzf-charge-boom-kf{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-10deg)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.28) rotate(4deg)}52%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-3deg)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.7) rotate(5deg)}}',
    '.rzf-charge-boom--reduced{font-size:clamp(26px,7vw,44px);color:#0d0b12;background:#c9ff36;border:3px solid #0d0b12;box-shadow:4px 4px 0 #0d0b12;border-radius:10px;padding:6px 16px 4px;text-shadow:none;letter-spacing:.06em;animation:rzf-charge-plate-kf .5s ease both}',
    '@keyframes rzf-charge-plate-kf{0%{opacity:0}15%{opacity:1}72%{opacity:1}100%{opacity:0}}',
    '.rzf-charge-cancel{position:fixed;left:0;top:0;z-index:70;pointer-events:none;white-space:nowrap;font:800 14px/1 "Segoe UI",Arial,sans-serif;letter-spacing:.02em;padding:7px 11px;border-radius:6px;background:#0d0b12;color:#f5efe2;border:2px solid #f5efe2;box-shadow:3px 3px 0 #ff5b1a;transform:translate(-50%,0);opacity:0;animation:rzf-charge-cancel-kf .62s ease both}',
    '@keyframes rzf-charge-cancel-kf{0%{opacity:0;transform:translate(-50%,0) scale(.9)}14%{opacity:1;transform:translate(-50%,0) scale(1)}68%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,8px) scale(1)}}',
    '@media (prefers-reduced-motion:reduce){.rzf-charge-cancel{animation:rzf-charge-plate-kf .6s ease both}}'
  ].join('\n');
  if (!document.getElementById('rzf-charge-style')) {
    (document.head || document.documentElement).appendChild(style);
  }

  var canvas = null;
  var ctx = null;
  var dpr = 1;
  var cw = 0;
  var ch = 0;
  var charging = null;
  var rafId = 0;
  var cooldownUntil = 0;

  function now() {
    if (window.performance && typeof window.performance.now === 'function') {
      return window.performance.now();
    }
    return Date.now();
  }

  function sound(name, arg) {
    try {
      var a = RZ.audio;
      if (a && typeof a[name] === 'function') a[name](arg);
    } catch (err) { /* звук не обязателен */ }
  }

  function ensureCanvas() {
    if (canvas && ctx) return true;
    canvas = document.getElementById('rzf-charge-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'rzf-charge-canvas';
      canvas.className = 'rzf-charge-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      (document.body || document.documentElement).appendChild(canvas);
    }
    ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (err) { ctx = null; }
    return !!ctx;
  }

  function sizeCanvas() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth || document.documentElement.clientWidth || 0;
    ch = window.innerHeight || document.documentElement.clientHeight || 0;
    var w = Math.max(1, Math.round(cw * dpr));
    var h = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    try { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); } catch (err) { /* ок */ }
  }

  function clearCanvas() {
    if (!ctx) return;
    try { ctx.clearRect(0, 0, cw, ch); } catch (err) { /* ок */ }
  }

  function matchesSel(el, sel) {
    var fn = el.matches || el.msMatchesSelector || el.webkitMatchesSelector;
    if (!fn) return false;
    try { return !!fn.call(el, sel); } catch (err) { return false; }
  }

  function isIgnored(node) {
    var el = node;
    if (el && el.nodeType !== 1) el = el.parentNode;
    if (el && el.closest) {
      try { return !!el.closest(IGNORE_SEL); } catch (err) { /* идём вручную */ }
    }
    while (el && el.nodeType === 1) {
      if (matchesSel(el, IGNORE_SEL)) return true;
      el = el.parentNode;
    }
    return false;
  }

  function clamp(v, lo, hi) {
    if (hi < lo) return lo;
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  }

  function render(p) {
    var c = charging;
    if (!c || !ctx) return;
    if (p < 0) p = 0;
    if (p > 1) p = 1;
    ctx.clearRect(0, 0, cw, ch);

    var small = !!RZ.small;
    var R = small ? 26 : 34;
    var seg = small ? 7 : 9;
    var x = c.x;
    var y = c.y;
    var filled = Math.floor(p * SEGS);
    if (filled > SEGS) filled = SEGS;
    var last = filled - 1;
    var i, a, sx, sy;

    for (i = 0; i < SEGS; i++) {
      a = -Math.PI / 2 + i * (TAU / SEGS);
      sx = Math.round(x + Math.cos(a) * R - seg / 2);
      sy = Math.round(y + Math.sin(a) * R - seg / 2);
      if (i < filled) {
        if (i === last && p < 1) {
          ctx.fillStyle = (Math.floor(p * 24) % 2 === 0) ? '#ffe600' : '#ff5b1a';
        } else {
          ctx.fillStyle = '#c9ff36';
        }
      } else {
        ctx.fillStyle = 'rgba(245,239,226,0.22)';
      }
      ctx.fillRect(sx, sy, seg, seg);
    }

    /* центр: пиксельный прицел */
    ctx.fillStyle = '#0d0b12';
    ctx.fillRect(Math.round(x) - 5, Math.round(y) - 5, 10, 10);
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
    ctx.fillStyle = '#ff5b1a';
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);

    /* подпись рядом с кругом */
    var pct = Math.floor(p * 100);
    if (pct > 99) pct = 99;
    if (pct < 0) pct = 0;
    var text = 'ЗАРЯД ' + pct + '%…';
    var fs = small ? 15 : 17;
    ctx.font = '900 ' + fs + 'px "Sofia Sans Extra Condensed", Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var tw = text.length * fs * 0.58;
    try {
      if (typeof ctx.measureText === 'function') {
        var m = ctx.measureText(text);
        if (m && typeof m.width === 'number' && m.width > 0) tw = m.width;
      }
    } catch (err) { /* ок */ }
    var half = tw / 2 + 10;
    var lx = clamp(x, half, cw - half);
    var ly = y + R + seg + fs + 8;
    if (ly > ch - fs) ly = y - R - seg - fs - 4;
    ly = clamp(ly, fs + 4, ch - fs - 4);
    if (!RZ.reduced) {
      lx += Math.round(Math.random() * 3 - 1.5);
      ly += Math.round(Math.random() * 3 - 1.5);
    }
    var bx = Math.round(lx - half);
    var bh = Math.round(fs * 1.5);
    var by = Math.round(ly - bh / 2);
    ctx.fillStyle = 'rgba(13,11,18,0.84)';
    ctx.fillRect(bx, by, Math.round(half * 2), bh);
    ctx.fillStyle = '#c9ff36';
    ctx.fillRect(bx, by, Math.round(half * 2), 2);
    ctx.fillStyle = '#f5efe2';
    ctx.fillText(text, lx, ly + 1);
  }

  function loop(t) {
    rafId = 0;
    var c = charging;
    if (!c) return;
    var tn = (typeof t === 'number') ? t : now();
    var p = (tn - c.start) / CHARGE_MS;
    if (p >= 1) { explode(); return; }
    if (!c.lastDraw || tn - c.lastDraw >= FRAME_MS) {
      c.lastDraw = tn;
      render(p);
    }
    rafId = window.requestAnimationFrame(loop);
  }

  function showBoom(x, y) {
    var el = document.createElement('div');
    el.className = 'rzf-charge-boom' + (RZ.reduced ? ' rzf-charge-boom--reduced' : '');
    el.setAttribute('aria-hidden', 'true');
    el.textContent = RZ.reduced ? 'БАХ' : 'БАХ!';
    el.style.left = Math.round(clamp(x, 90, Math.max(90, cw - 90))) + 'px';
    el.style.top = Math.round(clamp(y, 60, Math.max(60, ch - 60))) + 'px';
    (document.body || document.documentElement).appendChild(el);
    window.setTimeout(function () {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 580);
  }

  function showCancel(x, y) {
    var el = document.createElement('div');
    el.className = 'rzf-charge-cancel';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = 'передумал';
    el.style.left = Math.round(clamp(x, 60, Math.max(60, cw - 60))) + 'px';
    el.style.top = Math.round(clamp(y + 34, 30, Math.max(30, ch - 30))) + 'px';
    (document.body || document.documentElement).appendChild(el);
    window.setTimeout(function () {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 700);
  }

  function stopRaf() {
    if (rafId) {
      try { window.cancelAnimationFrame(rafId); } catch (err) { /* ок */ }
      rafId = 0;
    }
  }

  function cancel(silent) {
    var c = charging;
    if (!c) return;
    charging = null;
    stopRaf();
    clearCanvas();
    if (!silent) {
      sound('pop');
      showCancel(c.x, c.y);
    }
  }

  function explode() {
    var c = charging;
    if (!c) return;
    charging = null;
    stopRaf();
    clearCanvas();
    cooldownUntil = now() + COOLDOWN_MS;
    sound('boom');
    sound('explosion', 1.2);
    try {
      if (typeof RZ.shakeScreen === 'function') RZ.shakeScreen();
    } catch (err) { /* ок */ }
    try {
      if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(60, c.x, c.y);
    } catch (err) { /* ок */ }
    showBoom(c.x, c.y);
  }

  function onDown(e) {
    if (!e) return;
    if (charging) return;
    if (now() < cooldownUntil) return;
    if (e.pointerType === 'mouse' && typeof e.button === 'number' && e.button !== 0) return;
    if (isIgnored(e.target)) return;
    if (!ensureCanvas()) return;
    sizeCanvas();
    var x = (typeof e.clientX === 'number') ? e.clientX : cw / 2;
    var y = (typeof e.clientY === 'number') ? e.clientY : ch / 2;
    charging = {
      id: e.pointerId,
      x: x,
      y: y,
      sx: x,
      sy: y,
      start: now(),
      lastDraw: 0
    };
    render(0);
    rafId = window.requestAnimationFrame(loop);
  }

  function onMove(e) {
    var c = charging;
    if (!c || !e) return;
    if (e.pointerId !== undefined && e.pointerId !== c.id) return;
    var dx = e.clientX - c.sx;
    var dy = e.clientY - c.sy;
    if (dx * dx + dy * dy > MOVE_TOL2) cancel(false);
  }

  function onUp(e) {
    var c = charging;
    if (!c) return;
    if (e && e.pointerId !== undefined && e.pointerId !== c.id) return;
    cancel(false);
  }

  document.addEventListener('pointerdown', onDown, false);
  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('pointerup', onUp, true);
  window.addEventListener('pointercancel', onUp, true);
  window.addEventListener('blur', function () { cancel(true); }, false);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) cancel(true);
  }, false);
  window.addEventListener('resize', function () {
    if (charging) sizeCanvas();
  }, false);
})();
