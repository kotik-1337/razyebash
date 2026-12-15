/* RZ feat 17: СЛОВО-ПАРОЛЬ «РАЗЪЕБАШЬ» — набрал кодовое слово вне поля ввода, и всё разъебалось */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var WORDS = ['разъебашь', 'razyebash'];
  var KEEP = 16;
  var RESET_MS = 2000;
  var COOLDOWN = 5000;

  var buf = '';
  var resetTimer = 0;
  var lastFire = -1e9;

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

  function inField(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    return !!closestEl(el, 'input, textarea, select, [contenteditable]');
  }

  function fire() {
    var t = now();
    buf = '';
    if (resetTimer) { window.clearTimeout(resetTimer); resetTimer = 0; }
    if (t - lastFire < COOLDOWN) return;
    lastFire = t;
    var btn = document.getElementById('boomAll');
    if (btn && typeof btn.click === 'function') {
      try { btn.click(); } catch (e) { /* кнопка уже разъебалась */ }
    }
    var a = RZ.audio;
    if (a && typeof a.boom === 'function') {
      try { a.boom(); } catch (e2) { /* звук не критичен */ }
    }
    if (!RZ.reduced && typeof RZ.confettiBurst === 'function') {
      var w = typeof RZ.W === 'number' ? RZ.W : (window.innerWidth || 0);
      var h = typeof RZ.H === 'number' ? RZ.H : (window.innerHeight || 0);
      try { RZ.confettiBurst(80, w / 2, h * 0.3); } catch (e3) { /* ок */ }
    }
    if (typeof RZ.toast === 'function') {
      try { RZ.toast('СЛОВО СКАЗАНО — РАЗЪЕБАНО!'); } catch (e4) { /* ок */ }
    }
  }

  function onKey(e) {
    if (!e || e.defaultPrevented || e.isComposing) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tgt = e.target;
    if (inField(tgt) || inField(document.activeElement)) return;
    var k = e.key;
    if (typeof k !== 'string') return;
    k = k.toLowerCase();
    if (k.length !== 1) return;
    buf = (buf + k).slice(-KEEP);
    if (resetTimer) window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(function () {
      resetTimer = 0;
      buf = '';
    }, RESET_MS);
    for (var i = 0; i < WORDS.length; i++) {
      var w = WORDS[i];
      if (buf.length >= w.length && buf.slice(buf.length - w.length) === w) {
        fire();
        return;
      }
    }
  }

  document.addEventListener('keydown', onKey, { passive: true });
})();
