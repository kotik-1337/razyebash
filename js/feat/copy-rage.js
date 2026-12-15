/* RZ feat 28: «СКОПИРОВАНО, БЛЯТЬ» — при копировании/вырезании текста (copy/cut, без preventDefault)
   рядом с выделением вылетает конфетти и тост; для отмазки из #excuseText — свой тост и довольный звук.
   Буфер обмена не подменяется; копирование из полей ввода и служебной textarea (ui.js) не трогаем. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var MSG_COPY = 'СКОПИРОВАНО, БЛЯТЬ. НЕ ЗАБУДЬ ОТПРАВИТЬ ПЕТРОВИЧУ.';
  var MSG_EXCUSE = 'ОТМАЗКА СКОПИРОВАНА. ПОЛЬЗУЙСЯ, БЛЯТЬ.';
  var COOLDOWN = 1500;
  var SFX_GAP = 400;

  var lastAt = 0;
  var lastSfx = 0;

  function sfx(name) {
    var a = RZ.audio;
    if (a && typeof a[name] === 'function') {
      try { a[name](); } catch (err) { /* звук не критичен */ }
    }
  }

  function say(msg) {
    if (typeof RZ.toast === 'function') {
      try { RZ.toast(msg); } catch (err) { /* ок */ }
    }
  }

  function elOf(node) {
    if (!node) return null;
    return node.nodeType === 1 ? node : node.parentNode;
  }

  function inField(el) {
    if (!el || !el.closest) return false;
    try { return !!el.closest('textarea,input'); } catch (err) { return false; }
  }

  function inExcuse(el) {
    if (!el || !el.closest) return false;
    try { return !!el.closest('#excuseText,#excuses'); } catch (err) { return false; }
  }

  function onCopy(e) {
    var sel = null;
    var text = '';
    try {
      sel = window.getSelection ? window.getSelection() : null;
      if (sel) text = String(sel.toString() || '').trim();
    } catch (err) {
      text = '';
    }
    if (text.length < 2) return;

    var src = elOf(e && e.target);
    if (src && inField(src)) return;
    var aEl = elOf(sel && sel.anchorNode);
    if (aEl && inField(aEl)) return;

    var now = Date.now();
    if (now - lastAt < COOLDOWN) return;
    lastAt = now;

    var rect = null;
    try {
      if (sel && sel.rangeCount > 0) rect = sel.getRangeAt(0).getBoundingClientRect();
    } catch (err2) {
      rect = null;
    }

    var W = RZ.W || window.innerWidth || 0;
    var H = RZ.H || window.innerHeight || 0;
    var cx, cy;
    if (rect && (rect.width || rect.height)) {
      cx = rect.left + Math.min(rect.width, 200) / 2;
      cy = Math.max(8, rect.top);
      if (W && cx > W) cx = W - 8;
      if (cx < 8) cx = 8;
      if (H && cy > H - 8) cy = H - 8;
    } else {
      cx = W * 0.5;
      cy = H * 0.3;
    }

    var excuse = inExcuse(src) || inExcuse(aEl) || inExcuse(elOf(sel && sel.focusNode));

    if (now - lastSfx >= SFX_GAP) {
      lastSfx = now;
      sfx('pop');
      if (excuse) sfx('sparkle');
    }

    if (typeof RZ.confettiBurst === 'function') {
      try { RZ.confettiBurst(12, cx, cy); } catch (err3) { /* ок */ }
    }
    say(excuse ? MSG_EXCUSE : MSG_COPY);
  }

  document.addEventListener('copy', onCopy, { passive: true });
  document.addEventListener('cut', onCopy, { passive: true });
})();
