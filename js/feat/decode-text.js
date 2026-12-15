/* RZ feat 7: ПИКСЕЛЬНЫЙ ДЕКОДЕР — буквы под курсором на миг расшифровываются из мусора */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;
  if (RZ.reduced) return;

  var TARGET_SEL = 'p, li, .section__lead, .hero__hint, .price__note, .price__val, .foot__small, .excuses__quote p';
  var SKIP_SEL = '.letter, h1, h2, h3, h4, canvas, svg, script, style, a, button, input, textarea, select, label, option, #catsStage, .cats__stage, .sticker, .ticker, .top, .toast, .rzd-ch';
  var BLOCK_SEL = '.letter, h1, h2, h3, h4, canvas, #catsStage, .cats__stage, .sticker, .ticker, .top, .toast, button, input, textarea, select, label';
  var GLYPHS = '█▓▒░#@%ЖЫ01';
  var MAX_ACTIVE = 30;
  var MOVE_THROTTLE = 40;
  var FRAME_STEP = 45;
  var TAP_WAVE = 400;

  var active = [];
  var rafId = 0;
  var lastFrame = 0;
  var epoch = 0;
  var lockUntil = 0;
  var invTimer = 0;
  var lastMove = 0;
  var streak = 0;
  var curHost = null;
  var lastStreakAt = 0;

  var now = (window.performance && typeof window.performance.now === 'function')
    ? function () { return window.performance.now(); }
    : function () { return new Date().getTime(); };

  function closestEl(node, sel) {
    while (node && node.nodeType === 1) {
      if (node.matches) {
        if (node.matches(sel)) return node;
      } else if (node.msMatchesSelector) {
        if (node.msMatchesSelector(sel)) return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  function injectStyle() {
    if (document.getElementById('rzd-style')) return;
    var st = document.createElement('style');
    st.id = 'rzd-style';
    st.textContent = '.rzd-ch{display:inline}.rzd-on{color:#ff3d9a;text-shadow:0 0 10px rgba(255,61,154,.45)}';
    (document.head || document.documentElement).appendChild(st);
  }

  function isSkipped(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.__rzdSpan) return true;
    return !!closestEl(node, SKIP_SEL);
  }

  function isSpace(ch) {
    return /\s/.test(ch);
  }

  function wrapEl(el) {
    var nodes = [];
    try {
      var walker = document.createTreeWalker(el, 4, null, false);
      var n;
      while ((n = walker.nextNode())) nodes.push(n);
    } catch (e) {
      return;
    }
    for (var i = 0; i < nodes.length; i++) {
      var tn = nodes[i];
      var par = tn.parentNode;
      if (!par) continue;
      if (isSkipped(par)) continue;
      var txt = tn.nodeValue || '';
      if (!/\S/.test(txt)) continue;
      var frag = document.createDocumentFragment();
      var buf = '';
      var k = 0;
      while (k < txt.length) {
        var code = txt.charCodeAt(k);
        var step = (code >= 0xD800 && code <= 0xDBFF && k + 1 < txt.length) ? 2 : 1;
        var ch = txt.substr(k, step);
        k += step;
        if (isSpace(ch)) {
          buf += ch;
          continue;
        }
        if (buf) { frag.appendChild(document.createTextNode(buf)); buf = ''; }
        var sp = document.createElement('span');
        sp.className = 'rzd-ch';
        sp.textContent = ch;
        sp.__rzdOrig = ch;
        sp.__rzdSpan = true;
        frag.appendChild(sp);
      }
      if (buf) frag.appendChild(document.createTextNode(buf));
      try { par.replaceChild(frag, tn); } catch (e2) { /* узел уже заменили */ }
    }
  }

  function hasBareText(el) {
    var kids = el.childNodes;
    for (var i = 0; i < kids.length; i++) {
      var k = kids[i];
      if (k.nodeType === 3) {
        if (/\S/.test(k.nodeValue || '')) return true;
      } else if (k.nodeType === 1) {
        if (k.__rzdSpan) continue;
        if (isSkipped(k)) continue;
        if (hasBareText(k)) return true;
      }
    }
    return false;
  }

  function recalc(el, cache) {
    var er = el.getBoundingClientRect();
    var chars = cache.chars;
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      if (!c.s || !c.s.parentNode) {
        c.l = 0; c.r = 0; c.t = 0; c.b = 0; c.dead = true;
        continue;
      }
      var r = c.s.getBoundingClientRect();
      c.l = r.left; c.r = r.right; c.t = r.top; c.b = r.bottom;
      c.dead = (r.right <= r.left && r.bottom <= r.top);
    }
    cache.epoch = epoch;
    cache.valid = er.width > 0 && er.height > 0;
  }

  function ensureCache(el) {
    var cache = el.__rzdCache;
    if (!cache || hasBareText(el)) {
      wrapEl(el);
      var spans = [];
      try { spans = el.querySelectorAll('.rzd-ch'); } catch (e) { spans = []; }
      var chars = [];
      for (var i = 0; i < spans.length; i++) {
        var sp = spans[i];
        if (sp.__rzdOrig === undefined) continue;
        chars.push({ s: sp, o: sp.__rzdOrig, l: 0, r: 0, t: 0, b: 0, dead: false });
      }
      cache = el.__rzdCache = { chars: chars, epoch: -1, valid: false };
    }
    if (cache.epoch !== epoch || !cache.valid) recalc(el, cache);
    return cache;
  }

  function randGlyph(avoid) {
    var g = GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
    if (g === avoid) g = GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
    return g;
  }

  function restore(s) {
    if (!s) return;
    s.__rzdOn = false;
    s.__rzdUntil = 0;
    if (s.parentNode) {
      if (s.__rzdOrig !== undefined) s.textContent = s.__rzdOrig;
      if (s.classList) s.classList.remove('rzd-on');
    }
  }

  function restoreAll() {
    for (var i = active.length - 1; i >= 0; i--) restore(active[i]);
    active.length = 0;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrame = 0;
  }

  function kick() {
    if (rafId || !active.length) return;
    lastFrame = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function tick() {
    rafId = 0;
    if (!active.length) return;
    var t = now();
    if (lastFrame && t - lastFrame < FRAME_STEP) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    lastFrame = t;
    for (var i = active.length - 1; i >= 0; i--) {
      var s = active[i];
      if (!s || !s.parentNode) {
        if (s) { s.__rzdOn = false; s.__rzdUntil = 0; }
        active.splice(i, 1);
        continue;
      }
      if (t >= s.__rzdUntil) {
        restore(s);
        active.splice(i, 1);
      } else {
        s.textContent = randGlyph(s.__rzdOrig);
      }
    }
    if (active.length) rafId = window.requestAnimationFrame(tick);
  }

  function activate(s, t, life) {
    if (!s) return;
    if (s.__rzdOn) {
      if (t + life > s.__rzdUntil) s.__rzdUntil = t + life;
      if (s.parentNode) s.textContent = randGlyph(s.__rzdOrig);
      return;
    }
    if (active.length >= MAX_ACTIVE) return;
    s.__rzdOn = true;
    s.__rzdUntil = t + life;
    s.textContent = randGlyph(s.__rzdOrig);
    if (s.classList) s.classList.add('rzd-on');
    active.push(s);
    kick();
  }

  function onMove(e) {
    if (!e) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    var t = now();
    if (t < lockUntil) return;
    if (t - lastMove < MOVE_THROTTLE) return;
    var x = e.clientX, y = e.clientY;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    lastMove = t;
    var under = null;
    if (document.elementFromPoint) {
      try { under = document.elementFromPoint(x, y); } catch (err) { under = null; }
    }
    if (!under) under = e.target;
    if (!under || under.nodeType !== 1) { curHost = null; streak = 0; return; }
    var host = closestEl(under, TARGET_SEL);
    if (!host || closestEl(host, BLOCK_SEL)) { curHost = null; streak = 0; return; }
    if (host !== curHost) { curHost = host; streak = 0; }
    if (t - lastStreakAt > 260) streak = 0;
    lastStreakAt = t;
    streak = Math.min(streak + 1, 30);
    var radius = 8 + Math.min(streak * 1.2, 26);
    var cache = ensureCache(host);
    var chars = cache.chars;
    if (!chars.length) return;
    var r2 = radius * radius;
    var cands = [];
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      if (c.dead) continue;
      var dx = x < c.l ? c.l - x : (x > c.r ? x - c.r : 0);
      var dy = y < c.t ? c.t - y : (y > c.b ? y - c.b : 0);
      var d2 = dx * dx + dy * dy;
      if (d2 <= r2) cands.push({ c: c, d: d2 });
    }
    if (!cands.length) return;
    cands.sort(function (a, b) { return a.d - b.d; });
    var lim = Math.min(cands.length, 30);
    for (var j = 0; j < lim; j++) {
      if (active.length >= MAX_ACTIVE && !cands[j].c.s.__rzdOn) break;
      activate(cands[j].c.s, t, 300 + Math.random() * 200);
    }
  }

  function tapWave(host, x, y, t) {
    var cache = ensureCache(host);
    var chars = cache.chars;
    if (!chars.length) return;
    var i, c, dx, dy, d2;
    var nearest = null, nearD = Infinity;
    for (i = 0; i < chars.length; i++) {
      c = chars[i];
      if (c.dead) continue;
      dx = x < c.l ? c.l - x : (x > c.r ? x - c.r : 0);
      dy = y < c.t ? c.t - y : (y > c.b ? y - c.b : 0);
      d2 = dx * dx + dy * dy;
      if (d2 < nearD) { nearD = d2; nearest = c; }
    }
    if (!nearest) return;
    var mid = (nearest.t + nearest.b) / 2;
    var half = Math.max(6, (nearest.b - nearest.t) / 2 + 3);
    var line = [];
    for (i = 0; i < chars.length; i++) {
      c = chars[i];
      if (c.dead) continue;
      if (Math.abs((c.t + c.b) / 2 - mid) > half) continue;
      line.push({ c: c, d: Math.abs((c.l + c.r) / 2 - x) });
    }
    line.sort(function (a, b) { return a.d - b.d; });
    var lim = Math.min(line.length, 30);
    for (var j = 0; j < lim; j++) {
      var dist = line[j].d;
      var life = Math.min(TAP_WAVE, 320 + dist * 0.45);
      activate(line[j].c.s, t, life);
    }
  }

  function onDown(e) {
    if (!e) return;
    if (!e.pointerType || e.pointerType === 'mouse') return;
    var t = now();
    if (t < lockUntil) return;
    var x = e.clientX, y = e.clientY;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    var under = (e.target && e.target.nodeType === 1) ? e.target : null;
    if (!under && document.elementFromPoint) {
      try { under = document.elementFromPoint(x, y); } catch (err) { under = null; }
    }
    if (!under) return;
    if (closestEl(under, 'a, button, input, textarea, select, label')) return;
    var host = closestEl(under, TARGET_SEL);
    if (!host || closestEl(host, BLOCK_SEL)) return;
    tapWave(host, x, y, t);
  }

  function lockCache() {
    lockUntil = now() + 150;
    if (invTimer) window.clearTimeout(invTimer);
    invTimer = window.setTimeout(function () {
      invTimer = 0;
      epoch++;
    }, 150);
  }

  function initWrap() {
    var list;
    try { list = document.querySelectorAll(TARGET_SEL); } catch (e) { return; }
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (isSkipped(el)) continue;
      if (!/\S/.test(el.textContent || '')) continue;
      wrapEl(el);
    }
  }

  injectStyle();
  initWrap();

  window.addEventListener('scroll', lockCache, { passive: true });
  window.addEventListener('resize', lockCache, { passive: true });
  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) restoreAll();
  });
  window.addEventListener('pagehide', restoreAll);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(function () { epoch++; });
  }
})();
