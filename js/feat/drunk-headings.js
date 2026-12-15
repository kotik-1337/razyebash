/* RZ feat 6: ПЬЯНЫЕ ЗАГОЛОВКИ — буквы h2 пьяно шатаются под курсором и с бодуна выравниваются обратно */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;
  if (RZ.reduced) return;

  var RADIUS = 150;
  var TY_AMP = 12;
  var ROT_AMP = 18;
  var LERP = 0.25;
  var FRAME_STEP = 30;
  var EPS_Y = 0.3;
  var EPS_R = 0.3;
  var SETTLE = 0.05;
  var WAVE_MS = 350;
  var DEBOUNCE = 150;
  var SKIP_SEL = '#orderDone, form, .letter';

  var entries = [];
  var active = [];
  var epoch = 0;
  var debTimer = 0;
  var rafId = 0;
  var lastFrame = 0;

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
    if (document.getElementById('rzdh-css')) return;
    var st = document.createElement('style');
    st.id = 'rzdh-css';
    st.textContent = '.rzdh-l{display:inline-block;transform-origin:50% 80%;backface-visibility:hidden;-webkit-backface-visibility:hidden}';
    (document.head || document.documentElement).appendChild(st);
  }

  function wrapHeading(h2) {
    var walker;
    try { walker = document.createTreeWalker(h2, 4, null, false); } catch (e) { return null; }
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) nodes.push(n);
    for (var i = 0; i < nodes.length; i++) {
      var tn = nodes[i];
      var par = tn.parentNode;
      if (!par) continue;
      var txt = tn.nodeValue || '';
      if (!/\S/.test(txt)) continue;
      var frag = document.createDocumentFragment();
      var k = 0;
      while (k < txt.length) {
        var code = txt.charCodeAt(k);
        var step = (code >= 0xD800 && code <= 0xDBFF && k + 1 < txt.length) ? 2 : 1;
        var ch = txt.substr(k, step);
        k += step;
        if (/\s/.test(ch)) {
          frag.appendChild(document.createTextNode(ch));
        } else {
          var sp = document.createElement('span');
          sp.className = 'rzdh-l';
          sp.textContent = ch;
          frag.appendChild(sp);
        }
      }
      try { par.replaceChild(frag, tn); } catch (e2) { /* узел уже заменён */ }
    }
    var spans;
    try { spans = h2.querySelectorAll('.rzdh-l'); } catch (e3) { spans = []; }
    if (!spans.length) return null;
    var letters = [];
    for (var j = 0; j < spans.length; j++) {
      letters.push({ el: spans[j], cx: 0, cy: 0, hh: 0, curY: 0, curR: 0, tgtY: 0, tgtR: 0, on: false });
    }
    return { h2: h2, letters: letters, measuredEpoch: -1, wave: null };
  }

  function applyTransform(l) {
    if (l.curY === 0 && l.curR === 0) {
      if (l.on) {
        l.el.style.transform = '';
        l.on = false;
      }
      return;
    }
    l.el.style.transform = 'translateY(' + l.curY.toFixed(2) + 'px) rotate(' + l.curR.toFixed(2) + 'deg)';
    l.on = true;
  }

  function measure(entry) {
    var ls = entry.letters;
    var i, l, r;
    for (i = 0; i < ls.length; i++) {
      l = ls[i];
      if (l.on) l.el.style.transform = '';
    }
    for (i = 0; i < ls.length; i++) {
      l = ls[i];
      r = l.el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        l.cx = r.left + r.width * 0.5;
        l.cy = r.top + r.height * 0.5;
        l.hh = r.height * 0.5;
      } else {
        l.cx = -99999;
        l.cy = -99999;
        l.hh = 0;
      }
    }
    for (i = 0; i < ls.length; i++) applyTransform(ls[i]);
    entry.measuredEpoch = epoch;
  }

  function stepEntry(entry, t) {
    var ls = entry.letters;
    var i, l;
    if (entry.wave) {
      var w = entry.wave;
      var el = t - w.start;
      if (el >= WAVE_MS) {
        entry.wave = null;
        for (i = 0; i < ls.length; i++) { ls[i].tgtY = 0; ls[i].tgtR = 0; }
      } else {
        var p = el / WAVE_MS;
        var env = Math.sin(Math.PI * p);
        for (i = 0; i < ls.length; i++) {
          l = ls[i];
          if (l.hh > 0 && Math.abs(l.cy - w.midY) <= w.band) {
            var dx = l.cx - w.x0;
            var v = Math.sin(dx * 0.085 - el * 0.022) * env;
            l.tgtY = -11 * v;
            l.tgtR = 15 * v * (dx < 0 ? -1 : 1) + 5 * v;
          } else {
            l.tgtY = 0;
            l.tgtR = 0;
          }
        }
      }
    }
    var settled = true;
    for (i = 0; i < ls.length; i++) {
      l = ls[i];
      l.curY += (l.tgtY - l.curY) * LERP;
      l.curR += (l.tgtR - l.curR) * LERP;
      if (l.tgtY === 0 && Math.abs(l.curY) < EPS_Y) l.curY = 0;
      if (l.tgtR === 0 && Math.abs(l.curR) < EPS_R) l.curR = 0;
      applyTransform(l);
      if (Math.abs(l.tgtY - l.curY) > SETTLE || Math.abs(l.tgtR - l.curR) > SETTLE) settled = false;
    }
    if (entry.wave) settled = false;
    return !settled;
  }

  function kick(entry) {
    if (active.indexOf(entry) < 0) active.push(entry);
    if (!rafId && !document.hidden) {
      lastFrame = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function tick(t) {
    rafId = 0;
    if (document.hidden) return;
    if (lastFrame && t - lastFrame < FRAME_STEP) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    lastFrame = t;
    for (var i = active.length - 1; i >= 0; i--) {
      if (!stepEntry(active[i], t)) active.splice(i, 1);
    }
    if (active.length) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      lastFrame = 0;
    }
  }

  function resetAll() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastFrame = 0;
    active.length = 0;
    for (var e = 0; e < entries.length; e++) {
      var entry = entries[e];
      entry.wave = null;
      var ls = entry.letters;
      for (var i = 0; i < ls.length; i++) {
        var l = ls[i];
        l.tgtY = 0; l.tgtR = 0;
        l.curY = 0; l.curR = 0;
        applyTransform(l);
      }
    }
  }

  function onMove(entry, e) {
    if (e.pointerType === 'touch') return;
    if (entry.measuredEpoch !== epoch) measure(entry);
    entry.wave = null;
    var x = e.clientX, y = e.clientY;
    var ls = entry.letters;
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i];
      if (l.hh <= 0) continue;
      var dx = x - l.cx, dy = y - l.cy;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < RADIUS) {
        var f = 1 - d / RADIUS;
        l.tgtY = -TY_AMP * f * (0.35 + Math.random() * 0.65);
        l.tgtR = ROT_AMP * f * (Math.random() * 2 - 1);
      } else {
        l.tgtY = 0;
        l.tgtR = 0;
      }
    }
    kick(entry);
  }

  function onLeave(entry) {
    entry.wave = null;
    var ls = entry.letters;
    var any = false;
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i];
      if (l.tgtY !== 0 || l.tgtR !== 0 || l.curY !== 0 || l.curR !== 0) any = true;
      l.tgtY = 0;
      l.tgtR = 0;
    }
    if (any) kick(entry);
  }

  function onDown(entry, e) {
    if (!RZ.small && e.pointerType !== 'touch') return;
    if (entry.measuredEpoch !== epoch) measure(entry);
    var x = e.clientX, y = e.clientY;
    var ls = entry.letters;
    var best = null, bestD = Infinity;
    var i, l, dx, dy, d;
    for (i = 0; i < ls.length; i++) {
      l = ls[i];
      if (l.hh <= 0) continue;
      dx = x - l.cx;
      dy = y - l.cy;
      d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = l; }
    }
    if (!best) return;
    entry.wave = {
      start: now(),
      x0: best.cx,
      midY: best.cy,
      band: Math.max(8, best.hh + 4)
    };
    kick(entry);
  }

  function bindHeading(entry) {
    var h2 = entry.h2;
    h2.addEventListener('pointermove', function (e) { onMove(entry, e); }, { passive: true });
    h2.addEventListener('pointerleave', function (e) {
      if (e && e.pointerType === 'touch') return;
      onLeave(entry);
    }, { passive: true });
    h2.addEventListener('pointerdown', function (e) { onDown(entry, e); }, { passive: true });
  }

  function markDirty() {
    if (debTimer) window.clearTimeout(debTimer);
    debTimer = window.setTimeout(function () {
      debTimer = 0;
      epoch++;
    }, DEBOUNCE);
  }

  function init() {
    injectStyle();
    var list;
    try { list = document.querySelectorAll('h2'); } catch (e) { list = []; }
    for (var i = 0; i < list.length; i++) {
      var h2 = list[i];
      if (h2.__rzdhEntry) continue;
      if (closestEl(h2, SKIP_SEL)) continue;
      if (!/\S/.test(h2.textContent || '')) continue;
      var entry = wrapHeading(h2);
      if (!entry) continue;
      h2.__rzdhEntry = entry;
      entries.push(entry);
      bindHeading(entry);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.addEventListener('scroll', markDirty, { passive: true });
  window.addEventListener('resize', markDirty, { passive: true });
  window.addEventListener('load', function () { epoch++; }, { passive: true });
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(function () { epoch++; });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      resetAll();
    } else if (active.length) {
      lastFrame = 0;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    }
  });
})();
