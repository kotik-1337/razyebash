/* RZ feat 27: ФЕЙЕРВЕРК ЗАЯВКИ — 5 салютов конфетти при появлении блока «Готово?» */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  var done = document.getElementById('orderDone');
  if (!done) return;
  if (done.getAttribute('data-rzfw')) return;
  done.setAttribute('data-rzfw', '1');

  var fired = false;
  var timers = [];

  function clearTimers() {
    for (var i = 0; i < timers.length; i++) window.clearTimeout(timers[i]);
    timers = [];
  }

  function isVisible() {
    if (done.hidden) return false;
    try { return done.offsetParent !== null; } catch (e) { return true; }
  }

  function boom() {
    if (RZ.reduced) {
      if (RZ.audio && typeof RZ.audio.ding === 'function') { try { RZ.audio.ding(); } catch (e) {} }
      return;
    }
    var w = typeof RZ.W === 'number' && RZ.W > 0 ? RZ.W : (window.innerWidth || 0);
    var h = typeof RZ.H === 'number' && RZ.H > 0 ? RZ.H : (window.innerHeight || 0);
    var shots = RZ.small ? 3 : 5;
    var n = RZ.small ? 24 : 40;
    clearTimers();
    for (var i = 0; i < shots; i++) {
      (function (k) {
        timers.push(window.setTimeout(function () {
          if (typeof RZ.confettiBurst !== 'function') return;
          var x = w * (0.15 + k * (0.7 / Math.max(1, shots - 1)));
          var y = h * (0.25 + Math.random() * 0.2);
          try { RZ.confettiBurst(n, x, y); } catch (e2) {}
        }, k * 180));
      })(i);
    }
    if (RZ.audio) {
      if (typeof RZ.audio.success === 'function') { try { RZ.audio.success(); } catch (e3) {} }
      timers.push(window.setTimeout(function () {
        if (RZ.audio && typeof RZ.audio.sparkle === 'function') { try { RZ.audio.sparkle(); } catch (e4) {} }
      }, 400));
      timers.push(window.setTimeout(function () {
        if (RZ.audio && typeof RZ.audio.sparkle === 'function') { try { RZ.audio.sparkle(); } catch (e5) {} }
      }, 800));
    }
  }

  function check() {
    if (isVisible()) {
      if (!fired) {
        fired = true;
        boom();
      }
    } else {
      fired = false;
      clearTimers();
    }
  }

  if (typeof window.MutationObserver === 'function') {
    var mo = new window.MutationObserver(check);
    try {
      mo.observe(done, { attributes: true, attributeFilter: ['hidden', 'class', 'style'], childList: true });
    } catch (e6) { /* ок */ }
  }
  window.addEventListener('resize', check, { passive: true });
  check();
})();
