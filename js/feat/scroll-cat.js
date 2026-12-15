/* RZ feat #12: ПРОГРЕСС-КОТ — полоса прогресса прокрутки под шапкой с котиком-бегунком */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.getElementById('rzf-prog')) return;

  var CSS = [
    '#rzf-prog{position:fixed;left:0;right:0;top:0;height:6px;z-index:31;pointer-events:none;-webkit-user-select:none;user-select:none;line-height:0}',
    '#rzf-prog .rzf-prog__fill{position:absolute;left:0;top:0;bottom:0;width:100%;-webkit-transform-origin:0 50%;transform-origin:0 50%;-webkit-transform:scaleX(0);transform:scaleX(0);background:linear-gradient(90deg,#ff00d4 0%,#ffe600 28%,#00ffd5 52%,#c9ff36 76%,#ff5b1a 100%);box-shadow:0 0 10px rgba(201,255,54,.65);will-change:transform}',
    '#rzf-prog .rzf-prog__cat{position:absolute;left:0;top:50%;width:32px;height:20px;margin-top:-10px;image-rendering:pixelated;image-rendering:crisp-edges;filter:drop-shadow(0 1px 1px rgba(0,0,0,.9))}',
    '#rzf-prog .rzf-prog__label{position:absolute;right:8px;bottom:100%;margin-bottom:1px;font:700 10px/1 var(--mono,Consolas,"Courier New",monospace);letter-spacing:.06em;color:#0d0b12;background:#c9ff36;padding:2px 6px 2px;border-radius:3px 3px 0 0;box-shadow:2px -2px 0 rgba(13,11,18,.85);white-space:nowrap}',
    '#rzf-prog .rzf-prog__flag{display:none;position:absolute;right:3px;top:-10px;width:3px;height:18px;background:#f5efe2;box-shadow:0 0 0 1px rgba(13,11,18,.75)}',
    '#rzf-prog .rzf-prog__flag::after{content:"";position:absolute;left:3px;top:0;width:0;height:0;border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:10px solid #c9ff36}',
    '#rzf-prog.is-done .rzf-prog__flag{display:block}',
    '#rzf-prog.is-done .rzf-prog__fill{animation:rzf-prog-flash .55s ease-out 1}',
    '#rzf-prog.is-done.is-jump .rzf-prog__cat{animation:rzf-prog-jump .42s cubic-bezier(.2,1.5,.4,1) 1 both}',
    '@keyframes rzf-prog-flash{0%{filter:brightness(2.8) saturate(1.7)}60%{filter:brightness(1.5)}100%{filter:brightness(1)}}',
    '@keyframes rzf-prog-jump{0%{transform:translateY(0) rotate(0)}50%{transform:translateY(-16px) rotate(-10deg)}100%{transform:translateY(-22px) rotate(0)}}',
    '#rzf-prog.is-reduced .rzf-prog__fill{animation:none}',
    '#rzf-prog.is-reduced .rzf-prog__cat{animation:none}',
    '#rzf-prog.is-small{height:4px}',
    '#rzf-prog.is-small .rzf-prog__label{display:none}',
    '@media (max-width:700px){#rzf-prog{height:4px}#rzf-prog .rzf-prog__label{display:none}}'
  ].join('\n');

  var styleEl = document.createElement('style');
  styleEl.id = 'rzf-prog-css';
  styleEl.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(styleEl);

  var root = document.createElement('div');
  root.id = 'rzf-prog';
  root.setAttribute('aria-hidden', 'true');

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

  var topEl = document.querySelector('.top');
  var ctx = null;
  try { ctx = cat.getContext ? cat.getContext('2d') : null; } catch (e) { ctx = null; }

  var DARK = '#0d0b12', BODY = '#f5efe2', TAIL = '#c9ff36', EYE = '#0d0b12';
  var rootW = 0, rafId = 0, done = false, lastPct = -1, lastFrame = -1;

  function px(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }

  function drawCat(frame) {
    if (!ctx || !ctx.clearRect) return;
    ctx.clearRect(0, 0, 32, 20);
    var up = frame === 1;
    var tx = up ? 1 : 1, ty = up ? 10 : 6;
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
  }

  function syncLayout() {
    var h = 0;
    try { if (topEl) h = topEl.getBoundingClientRect().height; } catch (e) { h = 0; }
    if (!(h > 0)) h = 0;
    root.style.top = Math.round(h) + 'px';
    rootW = root.clientWidth || window.innerWidth || 0;
    applyMode();
  }

  function placeCat(x) {
    cat.style.left = Math.round(x) + 'px';
  }

  function finish() {
    done = true;
    root.classList.add('is-done');
    if (!RZ.reduced) root.classList.add('is-jump');
    placeCat(Math.max(0, rootW - 42));
    lastFrame = 0;
    drawCat(0);
    try {
      if (RZ.audio && typeof RZ.audio.meow === 'function') RZ.audio.meow(0.9);
    } catch (e) { /* звук не критичен */ }
    try {
      if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(30);
    } catch (e) { /* конфетти не критично */ }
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

    fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    fill.style.webkitTransform = 'scaleX(' + p.toFixed(4) + ')';

    var pct = Math.round(p * 100);
    if (pct !== lastPct) {
      lastPct = pct;
      label.textContent = '\u041F\u0420\u041E\u0427\u0418\u0422\u0410\u041D\u041E ' + pct + '%';
    }

    if (!done) {
      if (!rootW) rootW = root.clientWidth || window.innerWidth || 0;
      var x = p * rootW - 14;
      if (x < 0) x = 0;
      if (rootW > 34 && x > rootW - 34) x = rootW - 34;
      placeCat(x);
      if (p >= 0.995) finish();
    }

    if (RZ.reduced) {
      if (lastFrame !== 0) { lastFrame = 0; drawCat(0); }
    } else if (!done) {
      var fr = Math.floor(y / 22) & 1;
      if (fr !== lastFrame) { lastFrame = fr; drawCat(fr); }
    }
  }

  function requestUpdate() {
    if (rafId) return;
    if (window.requestAnimationFrame) {
      rafId = window.requestAnimationFrame(function () { rafId = 0; update(); });
    } else {
      rafId = window.setTimeout(function () { rafId = 0; update(); }, 32);
    }
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', function () { syncLayout(); requestUpdate(); });
  if (window.addEventListener) window.addEventListener('orientationchange', function () { syncLayout(); requestUpdate(); });

  syncLayout();
  update();
  if (lastFrame === -1) { lastFrame = 0; drawCat(0); }
})();
