/* RZ feat 7: ПЕРЕВОДЧИК С МАТОМ — выделил текст в статье, рядом всплывает матерный «перевод» и сам тает */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var MIN_LEN = 3;
  var MAX_LEN = 120;
  var DEBOUNCE = 60;
  var LIFE = 2000;
  var OUT_MS = 380;
  var SOUND_THROTTLE = 200;
  var TEMPLATES = [
    '{w} — хуйня, а не {w}',
    'опять {w}, блять',
    '{w}? Хуяк — и нет {w}',
    'серьёзно, {w}? Пиздец',
    'ну {w}, допустим… хуй знает',
    '{w} — это, блять, хуйня какая-то',
    'это, блять, {w} какая-то'
  ];
  var SPECIAL = {
    'синергия': '{w}? Серьёзно? Хуяк — и нет синергии'
  };
  var SKIP_SEL = 'input, textarea, select, .letter';

  var plate = null;
  var pendingTimer = 0;
  var showTimer = 0;
  var outTimer = 0;
  var lastSound = 0;
  var touchX = null;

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
    if (document.getElementById('rzsw-css')) return;
    var st = document.createElement('style');
    st.id = 'rzsw-css';
    st.textContent =
      '.rzsw-pop{position:fixed;left:0;top:0;z-index:52;pointer-events:none;box-sizing:border-box;' +
      'max-width:280px;padding:8px 12px;background:#0d0b12;color:#f5efe2;border:2px solid #c9ff36;' +
      'border-radius:2px;box-shadow:4px 4px 0 rgba(201,255,54,.35),0 0 0 2px rgba(13,11,18,.65);' +
      'font:700 14px/1.35 "Segoe UI",Arial,sans-serif;letter-spacing:.01em;white-space:normal;' +
      'text-align:left;user-select:none;-webkit-user-select:none;opacity:0;transform:translateY(6px) scale(.96);' +
      'animation:rzsw-in .18s ease-out forwards}' +
      '@keyframes rzsw-in{to{opacity:1;transform:translateY(0) scale(1)}}' +
      '.rzsw-pop.rzsw-instant{animation:none;opacity:1;transform:none}' +
      '.rzsw-pop.rzsw-out{animation:rzsw-out .34s ease-in forwards}' +
      '@keyframes rzsw-out{to{opacity:0;transform:translateY(-5px) scale(.97)}}' +
      '@media (max-width:700px){.rzsw-pop{max-width:220px;font-size:13px;padding:7px 10px}}';
    (document.head || document.documentElement).appendChild(st);
  }

  function hash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function makeText(raw) {
    var txt = raw.replace(/\s+/g, ' ').trim();
    var m = txt.match(/[A-Za-zА-Яа-яЁё0-9]+/);
    var word = m ? m[0] : txt.split(' ')[0];
    if (word.length > 24) word = word.substr(0, 24) + '…';
    var key = word.toLowerCase();
    var tpl = SPECIAL[key] || TEMPLATES[hash(key) % TEMPLATES.length];
    return tpl.replace(/\{w\}/g, '«' + word + '»');
  }

  function removePlate() {
    if (showTimer) { window.clearTimeout(showTimer); showTimer = 0; }
    if (outTimer) { window.clearTimeout(outTimer); outTimer = 0; }
    if (plate && plate.parentNode) plate.parentNode.removeChild(plate);
    plate = null;
  }

  function fadeOut() {
    if (!plate) return;
    if (showTimer) { window.clearTimeout(showTimer); showTimer = 0; }
    if (RZ.reduced) { removePlate(); return; }
    plate.className = 'rzsw-pop rzsw-out';
    if (outTimer) window.clearTimeout(outTimer);
    outTimer = window.setTimeout(function () {
      outTimer = 0;
      removePlate();
    }, OUT_MS);
  }

  function show(text, rect) {
    removePlate();
    var el = document.createElement('span');
    el.className = 'rzsw-pop' + (RZ.reduced ? ' rzsw-instant' : '');
    el.setAttribute('aria-hidden', 'true');
    el.textContent = text;
    el.style.left = '0px';
    el.style.top = '0px';
    el.style.visibility = 'hidden';
    if (!document.body) return;
    document.body.appendChild(el);
    plate = el;
    var pw = el.offsetWidth;
    var ph = el.offsetHeight;
    var vw = window.innerWidth || document.documentElement.clientWidth || 320;
    var vh = window.innerHeight || document.documentElement.clientHeight || 480;
    var gap = 10;
    var margin = 6;
    var centerX = (RZ.small && typeof touchX === 'number')
      ? touchX
      : rect.left + rect.width * 0.5;
    var left = centerX - pw * 0.5;
    if (left > vw - margin - pw) left = vw - margin - pw;
    if (left < margin) left = margin;
    var top = rect.top - gap - ph;
    if (top < margin) top = rect.bottom + gap;
    if (top + ph > vh - margin) top = vh - margin - ph;
    if (top < margin) top = margin;
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    el.style.visibility = '';
    if (showTimer) window.clearTimeout(showTimer);
    showTimer = window.setTimeout(function () {
      showTimer = 0;
      fadeOut();
    }, LIFE);
  }

  function playPop() {
    var t = now();
    if (t - lastSound < SOUND_THROTTLE) return;
    lastSound = t;
    var a = RZ.audio;
    if (!a || typeof a.pop !== 'function') return;
    if (typeof a.enabled === 'function' && !a.enabled()) return;
    try { a.pop(); } catch (e) { /* звук не критичен */ }
  }

  function examine() {
    pendingTimer = 0;
    var sel;
    try { sel = window.getSelection(); } catch (e) { sel = null; }
    if (!sel || sel.rangeCount === 0) { fadeOut(); return; }
    var raw = '';
    try { raw = sel.toString(); } catch (e2) { raw = ''; }
    var txt = raw.replace(/\s+/g, ' ').trim();
    if (sel.isCollapsed || txt.length < MIN_LEN || txt.length > MAX_LEN) { fadeOut(); return; }
    var anchor = sel.anchorNode;
    if (!anchor) { fadeOut(); return; }
    var el = anchor.nodeType === 1 ? anchor : anchor.parentNode;
    if (!el || el.nodeType !== 1) { fadeOut(); return; }
    if (!closestEl(el, '#main')) { fadeOut(); return; }
    if (closestEl(el, SKIP_SEL)) { fadeOut(); return; }
    var range = null;
    var rect = null;
    try {
      range = sel.getRangeAt(0);
      rect = range.getBoundingClientRect();
    } catch (e3) { rect = null; }
    if (!rect || (rect.width <= 0 && rect.height <= 0)) {
      var rects = null;
      try { if (range) rects = range.getClientRects(); } catch (e4) { rects = null; }
      if (rects && rects.length) rect = rects[rects.length - 1];
    }
    if (!rect || (rect.width <= 0 && rect.height <= 0)) {
      rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    }
    if (!rect) { fadeOut(); return; }
    show(makeText(txt), rect);
    playPop();
    touchX = null;
  }

  function schedule() {
    if (pendingTimer) window.clearTimeout(pendingTimer);
    pendingTimer = window.setTimeout(examine, DEBOUNCE);
  }

  function onUp() {
    schedule();
  }

  function onTouchEnd(e) {
    if (e && e.changedTouches && e.changedTouches.length) {
      touchX = e.changedTouches[0].clientX;
    }
    schedule();
  }

  function onSelectionChange() {
    if (!plate) return;
    var sel;
    try { sel = window.getSelection(); } catch (e) { return; }
    if (!sel || sel.isCollapsed) { fadeOut(); return; }
    var s = '';
    try { s = sel.toString(); } catch (e2) { s = ''; }
    if (!s.replace(/\s+/g, ' ').trim()) fadeOut();
  }

  injectStyle();
  document.addEventListener('mouseup', onUp, { passive: true });
  document.addEventListener('touchend', onTouchEnd, { passive: true });
  document.addEventListener('selectionchange', onSelectionChange, { passive: true });
  document.addEventListener('pointerdown', function () { fadeOut(); }, { passive: true });
  window.addEventListener('scroll', function () { fadeOut(); }, { passive: true });
})();
