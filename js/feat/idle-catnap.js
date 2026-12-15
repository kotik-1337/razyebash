/* RZ feat #12: ЗАСЫПАЮЩИЙ САЙТ (ХРАП-ТАЙМЕР) — 28 с без активности, и сайт засыпает */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.getElementById('rzic-veil')) return;

  var IDLE_MS = 28000;
  var SLEEP_TITLE = 'Сайт спит. Не буди, блять.';
  var WAKE_MSG = 'ПРОСНУЛСЯ, БЛЯТЬ?';
  var MOVE_THROTTLE = 500;
  var FRAME_MS = 700;
  var REDUCED = !!RZ.reduced;
  var OPTS = { passive: true };

  var CSS = [
    '.rzic-veil{position:fixed;left:0;top:0;right:0;bottom:0;z-index:33;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(ellipse at 70% 85%, rgba(201,255,54,.06), rgba(13,11,18,.78) 70%);transition:opacity .55s ease, visibility .55s linear}',
    'html.rzic-on .rzic-veil{opacity:1;visibility:visible}',
    'html.rzic-rm .rzic-veil,html.rzic-rm .rzic-cat{transition:none}',
    '.rzic-cat{position:fixed;right:16px;bottom:12px;z-index:34;display:block;width:64px;height:40px;pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity .45s ease, transform .45s ease;image-rendering:pixelated;image-rendering:crisp-edges}',
    'html.rzic-on .rzic-cat{opacity:1;transform:translateY(0)}',
    '.rzic-cat--sm{width:48px;height:30px;right:10px;bottom:10px}',
    '.rzic-zs{position:fixed;left:0;top:0;right:0;bottom:0;z-index:34;pointer-events:none;overflow:hidden}',
    '.rzic-z{position:absolute;font-family:var(--mono,Consolas,"Courier New",monospace);font-weight:900;font-size:20px;line-height:1;color:#c9ff36;text-shadow:0 0 8px rgba(201,255,54,.65),1px 1px 0 #0d0b12;pointer-events:none;animation:rzic-float 2.3s ease-out forwards;will-change:transform,opacity}',
    '@keyframes rzic-float{0%{opacity:0;transform:translate(0,0) rotate(-8deg) scale(.55)}14%{opacity:.95;transform:translate(4px,-10px) rotate(6deg) scale(1)}60%{opacity:.8}100%{opacity:0;transform:translate(22px,-58px) rotate(-10deg) scale(1.18)}}',
    '@media (max-width:700px){.rzic-z{font-size:14px}}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'rz-rzic-css';
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  if (REDUCED) document.documentElement.classList.add('rzic-rm');

  var host = document.body || document.documentElement;

  var veil = document.createElement('div');
  veil.id = 'rzic-veil';
  veil.className = 'rzic-veil';
  veil.setAttribute('aria-hidden', 'true');
  host.appendChild(veil);

  var cat = document.createElement('canvas');
  cat.id = 'rzic-cat';
  cat.className = 'rzic-cat';
  cat.setAttribute('aria-hidden', 'true');
  host.appendChild(cat);

  var zs = document.createElement('div');
  zs.id = 'rzic-zs';
  zs.className = 'rzic-zs';
  zs.setAttribute('aria-hidden', 'true');
  host.appendChild(zs);

  /* ---------- пиксельный сонный кот (сетка 32×20) ---------- */
  var cctx = (cat.getContext ? cat.getContext('2d') : null);
  var FUR = '#ff5b1a';
  var FUR2 = '#ff8a4c';
  var STRIPE = '#c93d0a';
  var DARK = '#0d0b12';
  var PAPER = '#f5efe2';
  var PINK = '#ff3d9a';
  var frame = 0;
  var unit = 2;

  function px(x, y, w, h, color) {
    cctx.fillStyle = color;
    cctx.fillRect(
      Math.round(x * unit), Math.round(y * unit),
      Math.max(1, Math.round(w * unit)), Math.max(1, Math.round(h * unit))
    );
  }

  function ell(cx, cy, rx, ry, color) {
    var y0 = Math.floor(cy - ry);
    var y1 = Math.ceil(cy + ry);
    for (var y = y0; y < y1; y++) {
      var dy = (y + 0.5 - cy) / ry;
      if (dy <= -1 || dy >= 1) continue;
      var dx = rx * Math.sqrt(1 - dy * dy);
      var xa = Math.round(cx - dx);
      var xb = Math.round(cx + dx);
      if (xb > xa) px(xa, y, xb - xa, 1, color);
    }
  }

  function drawCat(f) {
    if (!cctx) return;
    cctx.clearRect(0, 0, cat.width, cat.height);
    unit = cat.width / 32;
    var br = f ? 1 : 0; /* вдох/выдох */

    /* тушка */
    ell(12, 13 - br * 0.5, 9.2, 4.8 + br * 0.6, FUR);
    ell(10.5, 10.4 - br * 0.5, 5.2, 1.2, FUR2);
    /* полоски на спине */
    px(7, 10 - br, 1, 2, STRIPE);
    px(10, 9 - br, 1, 2, STRIPE);
    px(13, 9 - br, 1, 2, STRIPE);
    /* хвост обнимает тушку */
    px(3, 13, 2, 3, FUR);
    px(2, 15, 3, 3, FUR);
    px(4, 18, 6, 2, FUR);
    px(9, 18, 6, 2, FUR2);
    px(15, 17 + (br ? 0 : 1), 3, 2, FUR);
    /* уши */
    px(19, 5, 1, 1, FUR);
    px(18, 6, 3, 1, FUR);
    px(18, 7, 4, 1, FUR);
    px(18, 8, 4, 1, FUR);
    px(26, 5, 1, 1, FUR);
    px(25, 6, 3, 1, FUR);
    px(25, 7, 4, 1, FUR);
    px(25, 8, 4, 1, FUR);
    px(19, 7, 1, 2, PINK);
    px(26, 7, 1, 2, PINK);
    /* голова */
    ell(23, 12.6, 4.8, 4.5, FUR);
    /* мордочка */
    ell(23.6, 15.2, 2.6, 1.6, PAPER);
    /* закрытые глаза */
    px(20, 11, 3, 1, DARK);
    px(25, 11, 3, 1, DARK);
    px(20, 12, 1, 1, DARK);
    px(27, 12, 1, 1, DARK);
    /* носик */
    px(23, 14, 1, 1, PINK);
    /* передние лапки */
    px(20, 17, 3, 2, PAPER);
    px(24, 17, 3, 2, PAPER);
    px(23, 17, 1, 2, DARK);
  }

  function sizeCat() {
    var small = !!RZ.small;
    var w = small ? 48 : 64;
    var h = small ? 30 : 40;
    cat.width = w;
    cat.height = h;
    if (small) cat.classList.add('rzic-cat--sm');
    else cat.classList.remove('rzic-cat--sm');
    drawCat(frame);
  }
  sizeCat();
  window.addEventListener('resize', function () {
    var want = (RZ.small ? 48 : 64);
    if (cat.width !== want) sizeCat();
  }, OPTS);

  /* ---------- таймер сна и пробуждение ---------- */
  var sleeping = false;
  var savedTitle = null;
  var idleTimer = 0;
  var catTimer = 0;
  var zTimer = 0;
  var zNodes = 0;
  var lastMoveAt = 0;

  function isVisible() {
    return !(document.visibilityState && document.visibilityState !== 'visible');
  }

  function arm(ms) {
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(onIdle, ms || IDLE_MS);
  }

  function onIdle() {
    idleTimer = 0;
    if (!isVisible()) {
      arm(1200);
      return;
    }
    sleep();
  }

  function spawnZ() {
    if (zNodes >= 4) return;
    var z = document.createElement('span');
    z.className = 'rzic-z';
    z.textContent = 'Z';
    z.setAttribute('aria-hidden', 'true');
    var small = !!RZ.small;
    z.style.right = ((small ? 44 : 62) + Math.random() * 30).toFixed(0) + 'px';
    z.style.bottom = ((small ? 30 : 38) + Math.random() * 26).toFixed(0) + 'px';
    z.style.fontSize = (small ? 13 : 16 + Math.random() * 9).toFixed(0) + 'px';
    z.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
    zs.appendChild(z);
    zNodes++;
    var removed = false;
    function drop() {
      if (removed) return;
      removed = true;
      zNodes = Math.max(0, zNodes - 1);
      if (z.parentNode) z.parentNode.removeChild(z);
    }
    z.addEventListener('animationend', drop);
    window.setTimeout(drop, 3200);
  }

  function sleep() {
    if (sleeping) return;
    sleeping = true;
    document.documentElement.classList.add('rzic-on');
    savedTitle = document.title;
    try { document.title = SLEEP_TITLE; } catch (e) { savedTitle = null; }
    frame = 0;
    if (cctx) {
      drawCat(frame);
      catTimer = window.setInterval(function () {
        frame = frame ? 0 : 1;
        if (!isVisible()) return;
        drawCat(frame);
      }, FRAME_MS);
    }
    if (!REDUCED) {
      spawnZ();
      zTimer = window.setInterval(function () { if (isVisible()) spawnZ(); }, 850);
    }
    var a = RZ.audio;
    if (a && typeof a.purr === 'function') {
      try {
        if (typeof a.enabled !== 'function' || a.enabled()) a.purr(2.6);
      } catch (e) { /* звук не критичен */ }
    }
  }

  function wake() {
    if (!sleeping) return;
    sleeping = false;
    document.documentElement.classList.remove('rzic-on');
    if (catTimer) { window.clearInterval(catTimer); catTimer = 0; }
    if (zTimer) { window.clearInterval(zTimer); zTimer = 0; }
    while (zs.firstChild) zs.removeChild(zs.firstChild);
    zNodes = 0;
    frame = 0;
    drawCat(0);
    if (savedTitle !== null) {
      try { document.title = savedTitle; } catch (e) { /* ок */ }
      savedTitle = null;
    }
    var a = RZ.audio;
    if (a && typeof a.meow === 'function') {
      try {
        if (typeof a.enabled !== 'function' || a.enabled()) a.meow(1.1);
      } catch (e) { /* звук не критичен */ }
    }
    if (typeof RZ.toast === 'function') {
      try { RZ.toast(WAKE_MSG); } catch (e) { /* ок */ }
    }
  }

  function onActivity() {
    if (sleeping) wake();
    arm(IDLE_MS);
  }

  function onMove() {
    var now = Date.now();
    if (sleeping) {
      lastMoveAt = now;
      wake();
      arm(IDLE_MS);
      return;
    }
    if (now - lastMoveAt < MOVE_THROTTLE) return;
    lastMoveAt = now;
    arm(IDLE_MS);
  }

  document.addEventListener('pointerdown', onActivity, OPTS);
  document.addEventListener('pointermove', onMove, OPTS);
  document.addEventListener('keydown', onActivity, OPTS);
  document.addEventListener('wheel', onActivity, OPTS);
  document.addEventListener('touchstart', onActivity, OPTS);
  window.addEventListener('scroll', onActivity, OPTS);

  document.addEventListener('visibilitychange', function () {
    if (isVisible() && !sleeping && !idleTimer) arm(IDLE_MS);
  }, false);

  arm(IDLE_MS);
})();
