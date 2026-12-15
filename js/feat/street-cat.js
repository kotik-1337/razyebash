/* RZ feat #9: «КОТ-ХУЛИГАН» — 8-битный кот 48×36 в правом нижнем углу: сидит/умывается/зевает,
   бежит за курсором вдоль нижней кромки (≤300 px, ≤260 px/с), клик — мяу, кувырок, сердечки.
   На 390 (RZ.small) — бежит за скроллом; у подвала уступает кнопкам (fade). Стили и узлы — свои. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;
  if (document.getElementById('rzf-scat-cat')) return;

  var STYLE_ID = 'rzf-scat-style', CANVAS_ID = 'rzf-scat-cat';
  var CW = 48, CH = 36, PX = 3;
  var HOME_GAP = 14, MAX_DIST = 300, SPEED = 260, HOME_SPEED = 130;
  var ROLL_MS = 720, IDLE_EVERY = 400, IDLE_RETURN_MS = 4200;

  var PAL = { o: '#0b0910', B: '#ff8c2e', b: '#d96a12', w: '#ffe9c9', e: '#17131f', p: '#ff4f93' };

  var SPR = {
    sit: ['.....o....o.....', '....oBo..oBo....', '....oBbbbBBo....', '....oBeBBeBo....', '....oBBppBBo....', '..oooBBBBBBo....', '.oBBBBBBBBBbo...', 'oBoBBwwBBBBbo...', 'oBoBBwwBBBBo....', '.oBBBBBBBBo.....', '..oBo.oBo.oBo...', '..oo..oo..oo....'],
    blink: ['.....o....o.....', '....oBo..oBo....', '....oBbbbBBo....', '....oBoBBoBo....', '....oBBppBBo....', '..oooBBBBBBo....', '.oBBBBBBBBBbo...', 'oBoBBwwBBBBbo...', 'oBoBBwwBBBBo....', '.oBBBBBBBBo.....', '..oBo.oBo.oBo...', '..oo..oo..oo....'],
    yawn: ['.....o....o.....', '....oBo..oBo....', '....oBbbbBBo....', '....oBoBBoBo....', '....oBppppBo....', '..oooBBBBBBo....', '.oBBBBBBBBBbo...', 'oBoBBwwBBBBbo...', 'oBoBBwwBBBBo....', '.oBBBBBBBBo.....', '..oBo.oBo.oBo...', '..oo..oo..oo....'],
    groom1: ['.....o....o.....', '....oBo..oBo....', '....oBbbbBBo....', '....oBeBBeBo....', '...owBBppBBo....', '..oooBBBBBBo....', '.oBBBBBBBBBbo...', 'oBoBBwwBBBBbo...', 'oBoBBwwBBBBo....', '.oBBBBBBBBo.....', '..oBo.oBo.oBo...', '..oo..oo..oo....'],
    groom2: ['.....o....o.....', '....oBo..oBo....', '....oBbbbBBo....', '....oBoBBoBo....', '...owBBppBBo....', '..oooBBBBBBo....', '.oBBBBBBBBBbo...', 'oBoBBwwBBBBbo...', 'oBoBBwwBBBBo....', '.oBBBBBBBBo.....', '..oBo.oBo.oBo...', '..oo..oo..oo....'],
    run1: ['................', '.....o....o.....', '....oBbbbBBo....', '....oBeBBeBo....', '....oBBppBBo....', '..oooBBBBBBo....', '.oBBBBBBBBBbo...', 'oBoBBwwBBBBbo...', '.oBBBBBBBBBo....', '..oBBBBBBBo.....', '..oBo.oBo.oBo...', '..oo..oo..oo....'],
    run2: ['................', '.....o....o.....', '....oBbbbBBo....', '....oBeBBeBo....', '....oBBppBBo....', '..oooBBBBBBo....', '.oBBBBBBBBBbo...', 'oBoBBwwBBBBbo...', '.oBBBBBBBBBo....', '.oBoBBBBBBo.....', 'oBo..oBBo..oBo..', 'oo....oo....oo..'],
    flip: ['................', '.....oooooo.....', '...ooBBBBBBoo...', '..oBBBeBBBeBBo..', '..oBBBBppBBBBo..', '..oBBBBBBBBbBo..', '.oBBbBBBBBBbBBo.', '.oBBBBwwBBBBBBo.', '..oBBBBBBBBBBo..', '...oBBBBBBBBo...', '....oBBooBBo....', '.....oo..oo.....']
  };
  var IDLE_SEQ = ['sit', 'blink', 'sit', 'groom1', 'groom2', 'groom1', 'groom2', 'sit', 'yawn', 'sit', 'blink', 'sit'];

  function nowMs() {
    if (window.performance && typeof window.performance.now === 'function') return window.performance.now();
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
  function listen(target, type, fn) {
    if (!target || typeof target.addEventListener !== 'function') return;
    try { target.addEventListener(type, fn, { passive: true }); }
    catch (e) { target.addEventListener(type, fn, false); }
  }

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.appendChild(document.createTextNode(
      '#' + CANVAS_ID + '{position:fixed;right:14px;bottom:14px;width:48px;height:36px;display:block;margin:0;padding:0;border:0;background:transparent;z-index:36;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;image-rendering:crisp-edges;image-rendering:pixelated;-webkit-user-select:none;user-select:none;transition:opacity .16s linear}' +
      '#' + CANVAS_ID + '.rzf-scat--away{opacity:0;pointer-events:none}' +
      '@media (prefers-reduced-motion:reduce){#' + CANVAS_ID + '{display:none !important}}'
    ));
    (document.head || document.documentElement).appendChild(st);
  }

  var el = null, ctx = null, cell = 3, backW = 48, backH = 36;
  var initialized = false;
  var homeX = 0, minX = 0, x = 0, tx = 0, walk = 0;
  var dir = -1, phase = 'idle';
  var curFrame = 'run1', idleFrame = 'sit', idleStep = 0;
  var animT = 0, rollT = 0, jumpPx = 0, rollHeart = false;
  var lastSig = '', lastTf = '';
  var rafId = 0, lastT = 0, idleTimer = 0;
  var lastPointerAt = 0, lastScrollAt = 0;
  var scrollYPrev = 0, hasScrollY = false;
  var footEl = null, away = false, lastFootX = -999;

  function viewW() {
    var w = window.innerWidth || 0;
    if (!w && typeof RZ.W === 'number') w = RZ.W;
    return w > 0 ? w : 320;
  }
  function viewH() { return window.innerHeight || RZ.H || 600; }

  function measure() {
    homeX = viewW() - HOME_GAP - CW;
    if (homeX < 0) homeX = 0;
    minX = homeX - MAX_DIST;
    if (minX < 0) minX = 0;
    if (!initialized) {
      initialized = true;
      x = homeX; tx = homeX; walk = homeX;
    } else {
      if (x < minX) x = minX;
      if (x > homeX) x = homeX;
      if (tx < minX) tx = minX;
      if (tx > homeX) tx = homeX;
      if (walk < minX) walk = minX;
      if (walk > homeX) walk = homeX;
    }
    place();
  }

  function place() {
    if (!el) return;
    var off = homeX - x;
    if (off < 0.5) off = 0;
    var jy = jumpPx > 0 ? Math.round(jumpPx) : 0;
    var tf = 'translate(' + (-Math.round(off)) + 'px,' + (-jy) + 'px)';
    if (tf !== lastTf) { lastTf = tf; el.style.transform = tf; }
    if (Math.abs(x - lastFootX) > 2) checkFooter();
  }

  function drawSprite(name, flipH, flipV) {
    if (!ctx) return;
    var rowsS = SPR[name] || SPR.sit;
    ctx.clearRect(0, 0, backW, backH);
    for (var y = 0; y < 12; y++) {
      var sy = flipV ? (11 - y) : y;
      var row = rowsS[sy];
      if (!row) continue;
      var py0 = Math.round(y * cell), py1 = Math.round((y + 1) * cell);
      var h = py1 - py0;
      if (h < 1) h = 1;
      var x0 = 0;
      while (x0 < 16) {
        var ch = row.charAt(flipH ? (15 - x0) : x0);
        var col = PAL[ch];
        if (!col) { x0++; continue; }
        var run = 1;
        while (x0 + run < 16 && row.charAt(flipH ? (15 - x0 - run) : (x0 + run)) === ch) run++;
        var rx = flipH ? (16 - x0 - run) : x0;
        var px0 = Math.round(rx * cell), px1 = Math.round((rx + run) * cell);
        var w = px1 - px0;
        if (w < 1) w = 1;
        ctx.fillStyle = col;
        ctx.fillRect(px0, py0, w, h);
        x0 += run;
      }
    }
  }

  function drawCurrent() {
    var frame, fh, fv = false, baseFh = dir < 0;
    if (phase === 'roll') {
      var p = rollT / ROLL_MS;
      if (p < 0.18 || p >= 0.86) {
        frame = 'sit'; fh = baseFh;
      } else {
        frame = 'flip';
        var q = Math.floor(((p - 0.18) / 0.68) * 4);
        if (q < 0) q = 0;
        if (q > 3) q = 3;
        fh = baseFh;
        if (q === 1) { fh = !baseFh; fv = true; }
        else if (q === 2) { fv = true; }
        else if (q === 3) { fh = !baseFh; }
      }
    } else if (phase === 'move' || phase === 'return') {
      frame = curFrame || 'run1'; fh = dir < 0;
    } else {
      frame = idleFrame || 'sit'; fh = dir < 0;
    }
    var sig = frame + '|' + (fh ? 1 : 0) + '|' + (fv ? 1 : 0);
    if (sig === lastSig) return;
    lastSig = sig;
    drawSprite(frame, fh, fv);
  }

  function catCenter() {
    return { x: x + CW / 2, y: viewH() - HOME_GAP - CH / 2 - (jumpPx > 0 ? jumpPx : 0) };
  }

  function meow() {
    try {
      var a = RZ.audio;
      if (!a || typeof a.meow !== 'function') return;
      if (typeof a.unavailable === 'function' && a.unavailable()) return;
      if (typeof a.enabled === 'function' && !a.enabled()) return;
      a.meow(1.2);
    } catch (e) { /* звук не критичен */ }
  }

  function spawnHearts(cx, cy, n) {
    try {
      var fx = RZ.fx;
      if (!fx || typeof fx.addParticle !== 'function') return;
      var count = n || 8;
      for (var i = 0; i < count; i++) {
        var col = (i % 3 === 0) ? '#ff4f93' : ((i % 3 === 1) ? '#ff3d9a' : '#ff8cc6');
        fx.addParticle(
          cx + (Math.random() - 0.5) * 30, cy + (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 120, -70 - Math.random() * 120,
          -40, 0.992, 0.7 + Math.random() * 0.5, 3 + Math.random() * 3, col
        );
      }
      if (typeof fx.kick === 'function') fx.kick();
    } catch (e2) { /* частицы не критичны */ }
  }

  function setAway(v) {
    v = !!v;
    if (v === away) return;
    away = v;
    if (!el) return;
    if (v) el.classList.add('rzf-scat--away');
    else el.classList.remove('rzf-scat--away');
  }

  function checkFooter() {
    if (!el) return;
    lastFootX = x;
    if (!footEl) {
      try { footEl = document.querySelector('.foot__actions'); } catch (e) { footEl = null; }
    }
    if (!footEl || typeof footEl.getBoundingClientRect !== 'function') return;
    var r = footEl.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0) { setAway(false); return; }
    var ih = viewH(), pad = 6;
    var hit = r.left < x + CW + pad && r.right > x - pad &&
      r.top < ih - HOME_GAP + pad && r.bottom > ih - HOME_GAP - CH - pad;
    setAway(hit);
  }

  function clearIdle() {
    if (idleTimer) { window.clearTimeout(idleTimer); idleTimer = 0; }
  }
  function stopAnim() {
    if (rafId) { caf(rafId); rafId = 0; }
    lastT = 0;
  }
  function active() {
    return phase === 'move' || phase === 'return' || phase === 'roll';
  }
  function wake() {
    clearIdle();
    if (rafId || document.hidden) return;
    lastT = 0;
    rafId = raf(tick);
  }
  function scheduleIdle() {
    if (idleTimer || rafId || document.hidden) return;
    idleTimer = window.setTimeout(idlePulse, IDLE_EVERY);
  }
  function enterIdle() {
    phase = 'idle';
    jumpPx = 0;
    rollT = 0;
    idleStep = 0;
    idleFrame = IDLE_SEQ[0];
    place();
    drawCurrent();
    checkFooter();
    scheduleIdle();
  }
  function idlePulse() {
    idleTimer = 0;
    if (document.hidden || active()) return;
    idleStep = (idleStep + 1) % IDLE_SEQ.length;
    idleFrame = IDLE_SEQ[idleStep];
    drawCurrent();
    var lastAct = RZ.small ? lastScrollAt : lastPointerAt;
    if (nowMs() - lastAct > IDLE_RETURN_MS && Math.abs(x - homeX) > 1) {
      phase = 'return';
      tx = homeX;
      wake();
      return;
    }
    scheduleIdle();
  }

  function stepMove(dt, isReturn) {
    var target = isReturn ? homeX : tx;
    if (target < minX) target = minX;
    if (target > homeX) target = homeX;
    var dx = target - x, ad = Math.abs(dx);
    if (ad <= 0.5) {
      x = target;
      if (isReturn) walk = homeX;
      phase = 'idle';
      return;
    }
    dir = dx > 0 ? 1 : -1;
    var maxSp = isReturn ? HOME_SPEED : SPEED;
    var sp = 90 + ad * 4.5;
    if (sp > maxSp) sp = maxSp;
    if (sp < 60) sp = 60;
    if (sp > maxSp) sp = maxSp;
    var st = sp * dt;
    if (st >= ad) {
      x = target;
      if (isReturn) walk = homeX;
      phase = 'idle';
    } else {
      x += dx > 0 ? st : -st;
    }
    animT += dt;
    curFrame = (animT % 0.24) < 0.12 ? 'run1' : 'run2';
    place();
    drawCurrent();
  }

  function stepRoll(dt) {
    rollT += dt * 1000;
    if (rollT >= ROLL_MS) {
      rollT = 0;
      jumpPx = 0;
      phase = 'idle';
      return;
    }
    var rp = (rollT / ROLL_MS - 0.18) / 0.68;
    if (rp > 0 && rp < 1) {
      jumpPx = Math.round(Math.sin(Math.PI * rp) * 9);
      if (!rollHeart && rp > 0.45) {
        rollHeart = true;
        var c = catCenter();
        spawnHearts(c.x, c.y, 5);
      }
    } else {
      jumpPx = 0;
    }
    place();
    drawCurrent();
  }

  function step(dt) {
    if (phase === 'roll') { stepRoll(dt); return; }
    if (phase === 'move' || phase === 'return') stepMove(dt, phase === 'return');
  }

  function tick(t) {
    rafId = 0;
    if (document.hidden) { lastT = 0; return; }
    if (lastT && t - lastT < 32) { rafId = raf(tick); return; }
    var dt = lastT ? (t - lastT) / 1000 : 1 / 30;
    if (dt > 0.07) dt = 0.07;
    if (dt < 0.001) dt = 1 / 30;
    lastT = t;
    step(dt);
    if (active()) {
      rafId = raf(tick);
    } else {
      lastT = 0;
      enterIdle();
    }
  }

  function targetFrom(px) {
    var W = viewW();
    var t = (typeof px === 'number' && isFinite(px)) ? px : x;
    if (t < 0) t = 0;
    var lim = W - 60;
    if (lim < 0) lim = 0;
    if (t > lim) t = lim;
    if (t < minX) t = minX;
    if (t > homeX) t = homeX;
    return t;
  }

  function onPointerMove(e) {
    if (!e || RZ.small) return;
    if (e.pointerType && e.pointerType === 'touch') return;
    var px = e.clientX;
    if (typeof px !== 'number' || !isFinite(px)) return;
    lastPointerAt = nowMs();
    if (phase === 'roll') return;
    var t = targetFrom(px);
    tx = t;
    if (Math.abs(tx - x) > 0.7) {
      phase = 'move';
      wake();
    } else if (phase === 'move') {
      tx = x;
    }
  }

  function onScroll() {
    var y = window.pageYOffset;
    if (typeof y !== 'number') y = (document.documentElement && document.documentElement.scrollTop) || 0;
    if (!hasScrollY) { hasScrollY = true; scrollYPrev = y; }
    var dy = y - scrollYPrev;
    scrollYPrev = y;
    if (RZ.small && (dy > 1 || dy < -1)) {
      lastScrollAt = nowMs();
      if (phase !== 'roll') {
        if (dy > 0) walk -= Math.min(26, 4 + dy * 0.45);
        else walk += Math.min(26, 4 - dy * 0.45);
        if (walk < minX) walk = minX;
        if (walk > homeX) walk = homeX;
        tx = walk;
        if (Math.abs(tx - x) > 0.7) {
          phase = 'move';
          wake();
        }
      }
    }
    checkFooter();
  }

  function onResize() {
    measure();
    checkFooter();
  }

  function onCatClick() {
    var c = catCenter();
    meow();
    try { if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(10, c.x, c.y); } catch (e) { /* ок */ }
    spawnHearts(c.x, c.y, 8);
    phase = 'roll';
    rollT = 0;
    rollHeart = false;
    jumpPx = 0;
    wake();
  }

  function onVisibility() {
    if (document.hidden) {
      stopAnim();
      clearIdle();
      return;
    }
    if (active()) wake();
    else enterIdle();
  }

  function init() {
    try {
      injectStyle();
      el = document.createElement('canvas');
      el.id = CANVAS_ID;
      el.className = 'rzf-scat-cat';
      var dpr = window.devicePixelRatio || 1;
      if (!(dpr > 1)) dpr = 1;
      if (dpr > 1.35) dpr = 1.35;
      cell = PX * dpr;
      backW = Math.round(16 * cell) || 16;
      backH = Math.round(12 * cell) || 12;
      if (backW < 16) backW = 16;
      if (backH < 12) backH = 12;
      el.width = backW;
      el.height = backH;
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', 'Кот-хулиган: клик — мяу');
      el.setAttribute('title', 'Мяу! Кликни кота');
      (document.body || document.documentElement).appendChild(el);
      ctx = el.getContext ? el.getContext('2d') : null;
      if (!ctx) return;
    } catch (e) {
      return;
    }
    measure();
    scrollYPrev = (typeof window.pageYOffset === 'number') ? window.pageYOffset : 0;
    hasScrollY = true;
    dir = -1;
    phase = 'idle';
    idleFrame = IDLE_SEQ[0];
    idleStep = 0;
    lastSig = '';
    drawCurrent();
    scheduleIdle();
    listen(window, 'pointermove', onPointerMove);
    listen(window, 'scroll', onScroll);
    listen(window, 'resize', onResize);
    listen(el, 'click', onCatClick);
    listen(document, 'visibilitychange', onVisibility);
    listen(window, 'pagehide', stopAnim);
  }

  init();
})();
