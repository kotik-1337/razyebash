/* RZ feat #12: ПРОГРЕСС-КОТ — вертикальный скроллбар-радуга у правого края (на месте нативного)
   с крупным котиком, который всегда сидит ровно на конце радуги (и при прокрутке вниз, и вверх). */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.getElementById('rzf-prog')) return;

  var BAR_W = 32, BAR_W_SMALL = 22;
  var CAT_W = 46, CAT_H = 29;
  var CAT_W_SMALL = 36, CAT_H_SMALL = 23;

  var CSS = [
    'html.rzf-vscroll,html.rzf-vscroll body{scrollbar-width:none;-ms-overflow-style:none}',
    'html.rzf-vscroll::-webkit-scrollbar,html.rzf-vscroll body::-webkit-scrollbar{width:0!important;height:0!important;display:none!important}',
    '#rzf-prog{position:fixed;right:0;top:0;bottom:0;width:32px;z-index:2147483000;pointer-events:auto;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;line-height:0;background:rgba(13,11,18,.78);border-left:2px solid rgba(201,255,54,.6);box-shadow:-4px 0 14px rgba(0,0,0,.55),inset 2px 0 0 rgba(255,0,212,.35);overflow:visible}',
    '#rzf-prog .rzf-prog__track{position:absolute;left:3px;right:3px;top:0;bottom:0;background:repeating-linear-gradient(180deg,rgba(255,255,255,.07) 0 2px,transparent 2px 8px);pointer-events:none}',
    '#rzf-prog .rzf-prog__fill{position:absolute;left:3px;right:3px;top:0;height:100%;-webkit-transform-origin:50% 0;transform-origin:50% 0;-webkit-transform:scaleY(0);transform:scaleY(0);background:linear-gradient(180deg,#ff00d4 0%,#ffe600 28%,#00ffd5 52%,#c9ff36 76%,#ff5b1a 100%);box-shadow:0 0 12px rgba(201,255,54,.75),inset 0 0 6px rgba(255,255,255,.35);will-change:transform}',
    '#rzf-prog .rzf-prog__cat{position:absolute;right:6px;left:auto;top:0;width:46px;height:29px;margin-left:0;image-rendering:pixelated;image-rendering:crisp-edges;filter:drop-shadow(0 0 4px rgba(255,0,212,.85)) drop-shadow(0 2px 1px rgba(0,0,0,.95));will-change:top;pointer-events:none}',
    '#rzf-prog .rzf-prog__label{position:absolute;left:50%;bottom:14px;margin-left:-9px;writing-mode:vertical-rl;text-orientation:mixed;font:700 11px/1 var(--mono,Consolas,"Courier New",monospace);letter-spacing:.08em;color:#0d0b12;background:#c9ff36;padding:7px 4px;border-radius:3px;box-shadow:2px 2px 0 rgba(13,11,18,.9),0 0 10px rgba(201,255,54,.5);white-space:nowrap}',
    '#rzf-prog .rzf-prog__flag{display:none;position:absolute;left:2px;right:2px;bottom:0;height:10px;background:#c9ff36;box-shadow:0 -2px 0 #f5efe2,-3px -3px 0 #ff00d4}',
    '#rzf-prog.is-done .rzf-prog__flag{display:block}',
    '#rzf-prog.is-done .rzf-prog__fill{animation:rzf-prog-flash .55s ease-out 1}',
    '#rzf-prog.is-done.is-jump .rzf-prog__cat{animation:rzf-prog-jump .46s cubic-bezier(.2,1.5,.4,1) 1}',
    '@keyframes rzf-prog-flash{0%{filter:brightness(2.8) saturate(1.7)}60%{filter:brightness(1.5)}100%{filter:brightness(1)}}',
    '@keyframes rzf-prog-jump{0%{transform:translate(0,0) rotate(0)}45%{transform:translate(-16px,-6px) rotate(-14deg)}100%{transform:translate(0,0) rotate(0)}}',
    '#rzf-prog.is-reduced .rzf-prog__fill{animation:none}',
    '#rzf-prog.is-reduced .rzf-prog__cat{animation:none}',
    '#rzf-prog.is-small{width:22px}',
    '#rzf-prog.is-small .rzf-prog__label{display:none}',
    '#rzf-prog.is-small .rzf-prog__cat{width:36px;height:23px;right:4px;margin-left:0}',
    '@media (max-width:700px){#rzf-prog{width:22px}#rzf-prog .rzf-prog__label{display:none}#rzf-prog .rzf-prog__cat{width:36px;height:23px;right:4px;margin-left:0}}'
  ].join('\n');

  var styleEl = document.createElement('style');
  styleEl.id = 'rzf-prog-css';
  styleEl.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(styleEl);
  if (document.documentElement) document.documentElement.classList.add('rzf-vscroll');

  var root = document.createElement('div');
  root.id = 'rzf-prog';
  root.setAttribute('role', 'scrollbar');
  root.setAttribute('aria-orientation', 'vertical');
  root.setAttribute('aria-label', 'Радужный скроллбар: клик или тач для перехода по странице');
  root.setAttribute('aria-valuemin', '0');
  root.setAttribute('aria-valuemax', '100');
  root.setAttribute('aria-valuenow', '0');

  var track = document.createElement('div');
  track.className = 'rzf-prog__track';
  root.appendChild(track);

  var fill = document.createElement('div');
  fill.className = 'rzf-prog__fill';
  root.appendChild(fill);

  var label = document.createElement('div');
  label.className = 'rzf-prog__label';
  label.appendChild(document.createTextNode(''));
  root.appendChild(label);

  var cat = document.createElement('canvas');
  cat.className = 'rzf-prog__cat';
  cat.width = 32;
  cat.height = 20;
  root.appendChild(cat);

  var flag = document.createElement('div');
  flag.className = 'rzf-prog__flag';
  root.appendChild(flag);

  (document.body || document.documentElement).appendChild(root);

  var ctx = null;
  try { ctx = cat.getContext ? cat.getContext('2d') : null; } catch (e) { ctx = null; }

  var DARK = '#0d0b12', BODY = '#f5efe2', TAIL = '#c9ff36', EYE = '#0d0b12';
  var trackH = 0, catH = CAT_H, rafId = 0, done = false, lastPct = -1, lastFrame = -1;

  function px(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(32 - x - w, y, w, h); // зеркалим: кот развёрнут мордой влево, к центру экрана
  }

  function drawCat(frame) {
    if (!ctx || !ctx.clearRect) return;
    ctx.clearRect(0, 0, 32, 20);
    var up = frame === 1;
    var ty = up ? 10 : 6;
    px(1, ty + 2, 2, 2, DARK); px(2, ty + (up ? 0 : 2), 2, 2, DARK); px(4, ty + (up ? -2 : 4), 2, 2, DARK);
    px(1, ty + 2, 2, 1, TAIL); px(2, ty + (up ? 0 : 2), 2, 1, TAIL); px(4, ty + (up ? -2 : 4), 2, 1, TAIL);
    px(5, 7, 18, 8, DARK);
    px(6, 8, 16, 6, BODY);
    px(6, 13, 16, 1, '#c9b9a0');
    px(20, 4, 9, 9, DARK);
    px(21, 5, 7, 7, BODY);
    px(21, 2, 2, 3, DARK); px(27, 2, 2, 3, DARK);
    px(25, 7, 2, 2, EYE);
    px(28, 9, 1, 1, DARK);
    var l1y = up ? 14 : 13, l2y = up ? 14 : 14, l3y = up ? 13 : 14, l4y = up ? 14 : 13;
    px(7, l1y, 2, 19 - l1y, DARK); px(12, l2y, 2, 19 - l2y, DARK);
    px(18, l3y, 2, 19 - l3y, DARK); px(23, l4y, 2, 19 - l4y, DARK);
  }

  function applyMode() {
    if (RZ.small) root.classList.add('is-small'); else root.classList.remove('is-small');
    if (RZ.reduced) root.classList.add('is-reduced'); else root.classList.remove('is-reduced');
    if (RZ.small) { catH = CAT_H_SMALL; } else { catH = CAT_H; }
  }

  function syncLayout() {
    applyMode();
    trackH = root.clientHeight || window.innerHeight || 0;
    try {
      var ch = cat.offsetHeight;
      if (ch > 0) catH = ch;
    } catch (e) { /* ок */ }
  }

  /* кот всегда на конце радуги: fill растёт сверху вниз, его конец — на доле p высоты трека */
  function placeCat(p) {
    if (!(trackH > 0)) trackH = root.clientHeight || window.innerHeight || 0;
    var y = p * trackH - catH / 2;
    var maxY = trackH - catH;
    if (maxY < 0) maxY = 0;
    if (y < 0) y = 0;
    if (y > maxY) y = maxY;
    cat.style.top = Math.round(y) + 'px';
  }

  function finish() {
    done = true;
    root.classList.add('is-done');
    if (!RZ.reduced) root.classList.add('is-jump');
    try {
      if (RZ.audio && typeof RZ.audio.meow === 'function') RZ.audio.meow(0.9);
    } catch (e) { /* звук не критичен */ }
    try {
      if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(30);
    } catch (e) { /* конфетти не критично */ }
  }

  function unfinish() {
    done = false;
    root.classList.remove('is-done');
    root.classList.remove('is-jump');
  }

  function update() {
    var doc = document.documentElement;
    var body = document.body;
    var sh = Math.max(doc.scrollHeight || 0, body ? (body.scrollHeight || 0) : 0);
    var vh = window.innerHeight || doc.clientHeight || 1;
    var max = sh - vh;
    var y = window.pageYOffset || doc.scrollTop || (body ? body.scrollTop : 0) || 0;
    var p = max > 0 ? y / max : (y > 0 ? 1 : 0);
    if (!(p >= 0)) p = 0;
    if (p > 1) p = 1;

    fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
    fill.style.webkitTransform = 'scaleY(' + p.toFixed(4) + ')';

    placeCat(p);

    var pct = Math.round(p * 100);
    root.setAttribute('aria-valuenow', String(pct));
    if (pct !== lastPct) {
      lastPct = pct;
      label.textContent = '\u041F\u0420\u041E\u0427\u0418\u0422\u0410\u041D\u041E ' + pct + '%' + (pct >= 99 ? ' \u2014 \u0422\u042B \u0413\u0415\u0420\u041E\u0419, \u0411\u041B\u042F\u0422\u042C' : '');
    }

    if (p >= 0.995) {
      if (!done) finish();
    } else if (done && p < 0.9) {
      unfinish();
    }

    if (RZ.reduced) {
      if (lastFrame !== 0) { lastFrame = 0; drawCat(0); }
    } else {
      var fr = Math.floor(y / 22) & 1;
      if (fr !== lastFrame) { lastFrame = fr; drawCat(fr); }
    }
  }

  function requestUpdate() {
    if (rafId) return;
    if (document.hidden) { update(); return; }
    if (window.requestAnimationFrame) {
      rafId = window.requestAnimationFrame(function () { rafId = 0; update(); });
    } else {
      rafId = window.setTimeout(function () { rafId = 0; update(); }, 32);
    }
  }

  /* клик/тач по радужному скроллбару — переход в нужное место страницы (и перетаскивание) */
  var barDown = false, barId = null;

  function scrollToClientY(clientY, smooth) {
    var r = root.getBoundingClientRect();
    var h = r.height || window.innerHeight || 1;
    var p = (clientY - r.top) / h;
    if (!(p >= 0)) p = 0;
    if (p > 1) p = 1;
    var doc = document.documentElement;
    var body = document.body;
    var sh = Math.max(doc.scrollHeight || 0, body ? (body.scrollHeight || 0) : 0);
    var vh = window.innerHeight || doc.clientHeight || 1;
    var top = Math.round(p * Math.max(0, sh - vh));
    var startY = window.pageYOffset || doc.scrollTop || (body ? body.scrollTop : 0) || 0;
    var wantSmooth = smooth && !RZ.reduced;
    try {
      window.scrollTo({ top: top, left: window.pageXOffset || 0, behavior: wantSmooth ? 'smooth' : 'instant' });
    } catch (err) {
      try { window.scrollTo(window.pageXOffset || 0, top); } catch (err2) { /* ок */ }
    }
    if (wantSmooth && Math.abs(top - startY) > 2) {
      window.setTimeout(function () {
        var ny = window.pageYOffset || doc.scrollTop || (body ? body.scrollTop : 0) || 0;
        if (Math.abs(ny - startY) < 2) {
          try { window.scrollTo({ top: top, left: window.pageXOffset || 0, behavior: 'instant' }); }
          catch (e2) { try { window.scrollTo(window.pageXOffset || 0, top); } catch (e3) { /* ок */ } }
        }
      }, 120);
    }
  }

  root.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    barDown = true;
    barId = e.pointerId;
    try { if (root.setPointerCapture) root.setPointerCapture(e.pointerId); } catch (err) { /* ок */ }
    scrollToClientY(e.clientY, true);
    if (e.preventDefault) e.preventDefault();
  });
  root.addEventListener('pointermove', function (e) {
    if (!barDown || e.pointerId !== barId) return;
    scrollToClientY(e.clientY, false);
  }, { passive: true });
  function endBar(e) {
    if (!barDown) return;
    if (e && e.pointerId !== undefined && e.pointerId !== barId) return;
    var id = barId;
    barDown = false;
    barId = null;
    try {
      if (root.releasePointerCapture && root.hasPointerCapture && root.hasPointerCapture(id)) root.releasePointerCapture(id);
    } catch (err) { /* ок */ }
  }
  root.addEventListener('pointerup', endBar);
  root.addEventListener('pointercancel', endBar);
  root.addEventListener('lostpointercapture', function () { barDown = false; barId = null; });

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', function () { syncLayout(); requestUpdate(); });
  if (window.addEventListener) window.addEventListener('orientationchange', function () { syncLayout(); requestUpdate(); });

  syncLayout();
  update();
  if (lastFrame === -1) { lastFrame = 0; drawCat(0); }
})();

