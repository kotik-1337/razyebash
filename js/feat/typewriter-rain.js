/* RZ feat #23: «ПЕЧАТНАЯ МАШИНКА-ПИЗДЕЦ» — печатаешь в поле «Что разъебать?» (#orderInput),
   из-под букв вылетают неоновые пиксельные искры (переиспользуем #fx через RZ.fx.addParticle),
   ввод щёлкает как машинка, а каждые 20 символов — «дзынь» возврата каретки.
   Поле, валидацию и ui.js не трогаем: только passive-слушатели input/focus/blur. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var CLICK_GAP = 55;
  var PRINT_GAP = 120;
  var CARRIAGE_EVERY = 20;

  var booted = false;
  var input = null;
  var lastLen = 0;
  var counter = 0;
  var lastClick = -1e9;
  var lastPrint = -1e9;
  var COL = (RZ.BRIGHT && RZ.BRIGHT.length) ? RZ.BRIGHT : ['#c9ff36', '#ff5b1a', '#ff3d9a'];

  function now() {
    if (window.performance && window.performance.now) return window.performance.now();
    return Date.now();
  }

  function audioOn() {
    var a = RZ.audio;
    if (!a) return false;
    if (typeof a.unavailable === 'function' && a.unavailable()) return false;
    if (typeof a.enabled === 'function') {
      try { return !!a.enabled(); } catch (e) { return false; }
    }
    return true;
  }

  function callAudio(name, arg) {
    var a = RZ.audio;
    if (!a || typeof a[name] !== 'function') return;
    try {
      if (typeof arg === 'undefined') a[name](); else a[name](arg);
    } catch (e) { /* звук необязателен */ }
  }

  function spawn(x, y, count) {
    if (RZ.reduced) return;
    var fx = RZ.fx;
    if (!fx || typeof fx.addParticle !== 'function') return;
    var W = window.innerWidth || RZ.W || 0;
    var H = window.innerHeight || RZ.H || 0;
    var small = !!RZ.small;
    var added = false;
    for (var i = 0; i < count; i++) {
      if (typeof fx.canAdd === 'function' && !fx.canAdd()) break;
      var px = x + (Math.random() - 0.5) * 10;
      var py = y;
      var vx = (Math.random() - 0.5) * (small ? 90 : 160);
      if (small) {
        /* на узком экране искры не вылетают за вьюпорт */
        if (W > 30) px = Math.max(6, Math.min(W - 6, px));
        if (H > 30) py = Math.max(6, Math.min(H - 6, py));
        if (px < 36) vx = Math.abs(vx);
        else if (px > W - 36) vx = -Math.abs(vx);
      }
      var ok = fx.addParticle(
        px, py,
        vx,
        -(60 + Math.random() * 160),
        900, 0.99,
        0.7 + Math.random() * 0.4,
        3 + ((Math.random() * 3) | 0),
        COL[(Math.random() * COL.length) | 0]
      );
      if (ok) added = true;
    }
    if (added && typeof fx.kick === 'function') {
      try { fx.kick(); } catch (e) { /* fx сам решит, когда спать */ }
    }
  }

  function onInput(e) {
    if (!input) return;
    var len = (input.value || '').length;
    var delta = len - lastLen;
    lastLen = len;
    var inserted = delta > 0 ? delta : 0;

    var t = now();
    var on = audioOn();
    var reduced = !!RZ.reduced;

    /* RZ.reduced — звук ввода тихий, только клик */
    if (on) {
      if (t - lastClick >= CLICK_GAP) {
        lastClick = t;
        callAudio('click');
      }
      if (!reduced && t - lastPrint >= PRINT_GAP) {
        lastPrint = t;
        callAudio('print', 0.08);
      }
    }

    if (inserted <= 0) return;

    if (!reduced) {
      var r = null;
      try { r = input.getBoundingClientRect(); } catch (err) { r = null; }
      if (r && r.width > 0) {
        var perChar = RZ.small ? 1 : 1 + ((Math.random() * 3) | 0);
        var chars = inserted > 3 ? 3 : inserted;
        var span = Math.max(40, r.width - 32);
        var y = r.bottom - 6;
        for (var i = 0; i < chars; i++) {
          var x = r.left + 16 + Math.random() * span;
          spawn(x, y, perChar);
        }
      }
    }

    counter += inserted;
    if (counter >= CARRIAGE_EVERY) {
      counter = counter % CARRIAGE_EVERY;
      if (on && !reduced) callAudio('ding');
    }
  }

  function onBlur() {
    counter = 0;
    if (input) lastLen = (input.value || '').length;
  }

  function onFocus() {
    if (input) lastLen = (input.value || '').length;
  }

  function boot() {
    if (booted) return;
    booted = true;
    input = document.getElementById('orderInput');
    if (!input) return;
    lastLen = (input.value || '').length;
    input.addEventListener('input', onInput, { passive: true });
    input.addEventListener('blur', onBlur, { passive: true });
    input.addEventListener('focus', onFocus, { passive: true });
  }

  if (document.readyState === 'loading' && !document.body) {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
