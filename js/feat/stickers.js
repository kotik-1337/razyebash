/* RZ feat #3: ЛИПКИЕ НАКЛЕЙКИ — клик по h2/тикеру отклеивает стикер,
   его можно таскать мышью/пальцем, а клик/тап по нему разъёбывает на пиксели;
   лимит перед «ПЕРЕПОЛНЕНИЕМ» уменьшен вдвое — 6 стикеров, на 7-м переполнение. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.getElementById('rz-stickers')) return;

  var PHRASES = ['РАЗЪЕБАНО', 'ХУЯК', 'ЭТО ФИЧА', '+1 В КАРМУ', 'ЗДЕСЬ БЫЛ КОТ', 'ПИЗДЕЦ', 'ПЕТРОВИЧ ОДОБРИЛ', 'ОРУ', 'НЕ ТРОГАЙ, УКУСИТ', 'КОТ В ШОКЕ', 'СОРЯН, СЛУЧАЙНО'];
  var OVERFLOW_TEXT = 'ПЕРЕПОЛНЕНИЕ, БЛЯТЬ!';
  var LIMIT = 7;
  var COLORS = (RZ.BRIGHT && RZ.BRIGHT.length) ? RZ.BRIGHT : ['#ff00d4', '#ffe600', '#00ffd5', '#ff3d2a', '#c9ff36'];

  var CSS = [
    '#rz-stickers{position:fixed;left:0;top:0;right:0;bottom:0;z-index:45;pointer-events:none;overflow:hidden;contain:layout style}',
    '#rz-stickers .rzf-stick-el{position:absolute;left:0;top:0;pointer-events:auto;touch-action:none;cursor:grab;will-change:transform;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}',
    '#rz-stickers .rzf-stick-el.rzf-stick--drag{cursor:grabbing}',
    '#rz-stickers .rzf-stick-in{display:inline-flex;align-items:center;justify-content:center;padding:.5em .74em .44em;border:3px solid #0d0b12;border-radius:5px;box-shadow:3px 3px 0 #0d0b12;font-family:"Sofia Sans Extra Condensed","Sofia Sans",Impact,"Arial Narrow",sans-serif;font-weight:900;font-size:20px;line-height:1;letter-spacing:.02em;text-transform:uppercase;text-align:center;white-space:nowrap;color:#0d0b12;transform-origin:50% 50%;pointer-events:none}',
    '#rz-stickers .rzf-stick-el.rzf-stick--big .rzf-stick-in{font-size:30px;padding:.48em .84em .42em}',
    '#rz-stickers .rzf-stick-el.rzf-stick--slap .rzf-stick-in{animation:rzf-stick-slap .34s cubic-bezier(.2,1.5,.35,1) both}',
    '#rz-stickers .rzf-stick-el.rzf-stick--drop .rzf-stick-in{animation:rzf-stick-drop .95s cubic-bezier(.45,0,.9,.5) var(--rzf-drop-delay,0ms) forwards}',
    '#rz-stickers .rzf-stick-el.rzf-stick--quiet .rzf-stick-in{opacity:0;transition:opacity .18s linear}',
    '@keyframes rzf-stick-slap{0%{transform:scale(2.35) rotate(-6deg);opacity:0}55%{transform:scale(.92) rotate(1.5deg);opacity:1}78%{transform:scale(1.07) rotate(-.5deg)}100%{transform:scale(1) rotate(0);opacity:1}}',
    '@keyframes rzf-stick-drop{0%{transform:translate3d(0,0,0) rotate(0);opacity:1}100%{transform:translate3d(var(--rzf-drop-x,0px),115vh,0) rotate(var(--rzf-drop-r,60deg));opacity:.05}}',
    '@media (max-width:700px){#rz-stickers .rzf-stick-in{font-size:16px;padding:.46em .62em .4em}#rz-stickers .rzf-stick-el.rzf-stick--big .rzf-stick-in{font-size:22px}}',
    '@media (prefers-reduced-motion:reduce){#rz-stickers .rzf-stick-el.rzf-stick--slap .rzf-stick-in{animation:none}#rz-stickers .rzf-stick-el.rzf-stick--drop .rzf-stick-in{animation:none;opacity:0;transition:opacity .18s linear}}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'rz-stickers-style';
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  var root = document.createElement('div');
  root.id = 'rz-stickers';
  root.setAttribute('aria-hidden', 'true');
  (document.body || document.documentElement).appendChild(root);

  var list = [];

  function vw() {
    return window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 390;
  }
  function vh() {
    return window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 600;
  }

  function textColor(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    if (h.length < 6) return '#0d0b12';
    var r = parseInt(h.substr(0, 2), 16);
    var g = parseInt(h.substr(2, 2), 16);
    var b = parseInt(h.substr(4, 2), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return '#0d0b12';
    var l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return l > 0.58 ? '#0d0b12' : '#fff8ee';
  }

  function clickSound() {
    try {
      if (RZ.audio && typeof RZ.audio.click === 'function') RZ.audio.click();
    } catch (err) { /* звук необязателен */ }
  }

  function bbox(st) {
    var rad = (st.rot || 0) * Math.PI / 180;
    var c = Math.abs(Math.cos(rad));
    var s = Math.abs(Math.sin(rad));
    return { w: st.w * c + st.h * s, h: st.w * s + st.h * c };
  }

  function clampSt(st, x, y) {
    var b = bbox(st);
    var ox = Math.max(0, (b.w - st.w) / 2);
    var oy = Math.max(0, (b.h - st.h) / 2);
    var W = vw(), H = vh();
    var minX = ox, maxX = W - st.w - ox;
    var minY = oy, maxY = H - st.h - oy;
    if (maxX < minX) {
      x = Math.max(0, (W - st.w) / 2);
    } else {
      if (!(x > minX)) x = minX;
      if (x > maxX) x = maxX;
    }
    if (maxY < minY) {
      y = Math.max(0, (H - st.h) / 2);
    } else {
      if (!(y > minY)) y = minY;
      if (y > maxY) y = maxY;
    }
    return { x: x, y: y };
  }

  function apply(st) {
    if (!st || !st.el) return;
    st.el.style.transform = 'translate3d(' + st.x.toFixed(1) + 'px,' + st.y.toFixed(1) + 'px,0) rotate(' + st.rot.toFixed(2) + 'deg)';
  }

  function build(text, color, rot, big) {
    var el = document.createElement('div');
    el.className = 'rzf-stick-el' + (big ? ' rzf-stick--big' : '');
    var inner = document.createElement('div');
    inner.className = 'rzf-stick-in';
    inner.style.background = color;
    inner.style.color = textColor(color);
    inner.textContent = text;
    el.appendChild(inner);
    root.appendChild(el);
    var st = {
      el: el,
      inner: inner,
      w: el.offsetWidth || 120,
      h: el.offsetHeight || 40,
      x: 0,
      y: 0,
      rot: rot,
      drag: null,
      dropped: false,
      color: color,
      textColor: textColor(color),
      shatter: false
    };
    return st;
  }

  function slap(st) {
    if (RZ.reduced || !st || !st.el) return;
    st.el.classList.add('rzf-stick--slap');
    var done = function () {
      if (st.el) st.el.classList.remove('rzf-stick--slap');
    };
    if (st.inner) st.inner.addEventListener('animationend', done);
    window.setTimeout(done, 650);
  }

  function attach(st) {
    var el = st.el;
    el.addEventListener('pointerdown', function (e) {
      if (st.dropped || st.shatter) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      st.drag = { id: e.pointerId, ox: e.clientX - st.x, oy: e.clientY - st.y,
                  sx: e.clientX, sy: e.clientY, moved: false };
      try { if (el.setPointerCapture) el.setPointerCapture(e.pointerId); } catch (err) { /* ок */ }
      el.classList.add('rzf-stick--drag');
      if (e.preventDefault) e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!st.drag || e.pointerId !== st.drag.id) return;
      if (!st.drag.moved) {
        var dx = e.clientX - st.drag.sx, dy = e.clientY - st.drag.sy;
        if (dx * dx + dy * dy > 25) st.drag.moved = true;
      }
      var p = clampSt(st, e.clientX - st.drag.ox, e.clientY - st.drag.oy);
      st.x = p.x;
      st.y = p.y;
      apply(st);
    }, { passive: true });
    function end(e) {
      if (!st.drag) return;
      if (e && e.pointerId !== undefined && e.pointerId !== st.drag.id) return;
      var id = st.drag.id;
      var wasClick = !st.drag.moved && (!e || e.type !== 'pointercancel');
      st.drag = null;
      if (st.el) st.el.classList.remove('rzf-stick--drag');
      try {
        if (el.releasePointerCapture && el.hasPointerCapture && el.hasPointerCapture(id)) el.releasePointerCapture(id);
      } catch (err) { /* ок */ }
      if (wasClick && !st.dropped && !st.shatter) shatterSticker(st);
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', function () {
      if (st.drag) {
        st.drag = null;
        if (st.el) st.el.classList.remove('rzf-stick--drag');
      }
    });
  }

  function removeSticker(st) {
    if (!st || !st.el) return;
    if (st.el.parentNode) st.el.parentNode.removeChild(st.el);
    st.el = null;
    st.inner = null;
  }

  function removeFromList(st) {
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i] === st) list.splice(i, 1);
    }
  }

  function shatterSticker(st, opts) {
    if (!st || !st.el || st.shatter) return;
    st.shatter = true;
    st.dropped = true;
    st.drag = null;
    removeFromList(st);
    var o = opts || {};
    var el = st.el;
    var r = null;
    try { r = el.getBoundingClientRect(); } catch (err) { r = null; }
    if (r && r.width > 0 && r.height > 0 && RZ.fx && typeof RZ.fx.addParticle === 'function' && !RZ.reduced) {
      var base = st.color || '#ff5b1a';
      var ink = st.textColor || '#0d0b12';
      var step = 6;
      var cols = Math.max(1, Math.ceil(r.width / step));
      var rows = Math.max(1, Math.ceil(r.height / step));
      var total = cols * rows;
      var stride = Math.max(1, Math.ceil(total / 70));
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      for (var n = 0; n < total; n += stride) {
        if (typeof RZ.fx.canAdd === 'function' && !RZ.fx.canAdd()) break;
        var gx = n % cols;
        var gy = (n / cols) | 0;
        var x = r.left + (gx + 0.5) * r.width / cols;
        var y = r.top + (gy + 0.5) * r.height / rows;
        var dx = x - cx;
        var dy = y - cy;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var sp = 70 + Math.random() * 230;
        var vx = (dx / len) * sp + (Math.random() - 0.5) * 160;
        var vy = (dy / len) * sp - 130 - Math.random() * 150;
        var col = Math.random() < 0.18 ? ink : base;
        RZ.fx.addParticle(x, y, vx, vy, 520, 0.985, 0.45 + Math.random() * 0.35, 3 + Math.round(Math.random() * 5), col);
      }
      if (typeof RZ.fx.kick === 'function') RZ.fx.kick();
    }
    if (!o.silent) {
      try {
        if (RZ.audio && typeof RZ.audio.noiseBurst === 'function') RZ.audio.noiseBurst(0.14, 0.16);
        if (RZ.audio && typeof RZ.audio.click === 'function') RZ.audio.click();
      } catch (err) { /* звук необязателен */ }
    }
    if (o.delay) window.setTimeout(function () { removeSticker(st); }, o.delay);
    else removeSticker(st);
  }

  function dropSticker(st, delay) {
    if (!st || st.dropped || !st.el) return;
    st.dropped = true;
    st.drag = null;
    st.el.classList.remove('rzf-stick--drag', 'rzf-stick--slap');
    var d = Math.max(0, delay || 0);
    if (RZ.reduced) {
      window.setTimeout(function () { removeSticker(st); }, d + 120);
    } else {
      window.setTimeout(function () { shatterSticker(st, { silent: true }); }, d);
    }
  }

  function overflow() {
    var all = list.slice();
    list.length = 0;
    var i;
    for (i = 0; i < all.length; i++) {
      dropSticker(all[i], i * 55 + Math.random() * 140);
    }
    var color = COLORS[(Math.random() * COLORS.length) | 0];
    var big = build(OVERFLOW_TEXT, color, Math.random() * 8 - 4, true);
    var p = clampSt(big, (vw() - big.w) / 2, (vh() - big.h) / 2);
    big.x = p.x;
    big.y = p.y;
    apply(big);
    attach(big);
    slap(big);
    clickSound();
    dropSticker(big, 560 + Math.random() * 120);
  }

  function spawnSticker(e, src) {
    if (list.length >= LIMIT - 1) {
      overflow();
      return;
    }
    var text = PHRASES[(Math.random() * PHRASES.length) | 0];
    var color = COLORS[(Math.random() * COLORS.length) | 0];
    var rot = Math.random() * 16 - 8;
    var st = build(text, color, rot, false);

    var px = 0, py = 0;
    if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number' && (e.clientX !== 0 || e.clientY !== 0)) {
      px = e.clientX + 16;
      py = e.clientY;
    } else {
      /* клавиатурный клик без координат — цепляем к центру заголовка/тикера */
      var r = src && src.getBoundingClientRect ? src.getBoundingClientRect() : null;
      if (r) {
        px = r.left + r.width / 2 - st.w / 2;
        py = r.top + r.height / 2 - st.h / 2;
      } else {
        px = (vw() - st.w) / 2;
        py = (vh() - st.h) / 2;
      }
    }

    var p = clampSt(st, px, py);
    st.x = p.x;
    st.y = p.y;
    apply(st);
    attach(st);
    slap(st);
    list.push(st);
    clickSound();
  }

  function tagOf(el) {
    return el && el.tagName ? String(el.tagName).toLowerCase() : '';
  }

  function inBlocked(el) {
    var cur = el;
    while (cur && cur !== document) {
      if (cur.nodeType === 1) {
        var tag = tagOf(cur);
        if (tag === 'form' || tag === 'button' || tag === 'a' || tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'label') return true;
      }
      cur = cur.parentNode;
    }
    return false;
  }

  function findTrigger(el) {
    var cur = el;
    while (cur && cur !== document) {
      if (cur.nodeType === 1) {
        if (tagOf(cur) === 'h2') return cur;
        var cn = cur.className;
        if (typeof cn === 'string' && (' ' + cn + ' ').indexOf(' ticker ') > -1) return cur;
      }
      cur = cur.parentNode;
    }
    return null;
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.nodeType !== 1) t = t.parentNode;
    if (!t || t.nodeType !== 1) return;
    if (t.id === 'rz-stickers') return;
    var cur = t;
    while (cur && cur !== document) {
      if (cur.id === 'rz-stickers') return;
      cur = cur.parentNode;
    }
    if (inBlocked(t)) return;
    var src = findTrigger(t);
    if (!src) return;
    spawnSticker(e, src);
  }, { passive: true });

  window.addEventListener('resize', function () {
    for (var i = 0; i < list.length; i++) {
      var st = list[i];
      if (!st || st.dropped || st.drag || !st.el) continue;
      var p = clampSt(st, st.x, st.y);
      st.x = p.x;
      st.y = p.y;
      apply(st);
    }
  }, { passive: true });
})();
