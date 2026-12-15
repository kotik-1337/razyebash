/* RZ feat 20: слот-машина цен — клик по .price__val крутит барабан и иногда выдаёт приз */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var WORDS = ['0 ₽', 'ХУЙ ЗНАЕТ', '∞ ₽', '1 КОТ', 'ДОГОВОРНАЯ', '−50%', 'ЕБАТЬ', 'БЕСЦЕННО'];
  var PRIZES = ['БЕСЦЕННО, БЛЯТЬ', 'ПИЗДЕЦ', 'ХУЙ ЗНАЕТ'];
  var SPIN_MS = 1200;
  var TICK_MS = 70;
  var SOUND_MS = 140;
  var PRIZE_CHANCE = 0.25;

  var style = document.createElement('style');
  style.id = 'rzps-css';
  style.textContent = [
    '@keyframes rzps-flash{0%,100%{color:var(--rzps-a,#ffe600)}50%{color:var(--rzps-b,#ff3d9a)}}',
    '.rzps-flash{animation:rzps-flash .18s linear infinite}',
    '.rzps-slot{display:inline-block;font-variant-numeric:tabular-nums;line-height:1.15}',
    '@media (prefers-reduced-motion: reduce){.rzps-flash{animation:none}}'
  ].join('\n');
  if (!document.getElementById('rzps-css')) {
    (document.head || document.documentElement).appendChild(style);
  }

  function audio(name, arg) {
    try {
      if (RZ.audio && typeof RZ.audio[name] === 'function') RZ.audio[name](arg);
    } catch (e) { /* звук не критичен */ }
  }

  function toast(msg) {
    if (typeof RZ.toast === 'function') {
      try { RZ.toast(msg); } catch (e) { /* ок */ }
    }
  }

  function isSmall() {
    return !!(RZ.small || (window.matchMedia && window.matchMedia('(max-width: 700px)').matches));
  }

  function findVal(node) {
    var el = node;
    while (el && el !== document) {
      if (el.nodeType === 1 && el.classList && el.classList.contains('price__val')) return el;
      el = el.parentNode;
    }
    return null;
  }

  function onClick(e) {
    var el = findVal(e.target);
    if (!el) return;
    if (el.getAttribute('data-rzps') === '1') return;

    if (RZ.reduced) {
      audio('ding');
      toast('БЕСЦЕННО, БЛЯТЬ');
      return;
    }

    var orig = el.textContent;
    var small = isSmall();

    el.setAttribute('data-rzps', '1');
    el.classList.add('rzps-slot', 'rzps-flash');
    el.style.minWidth = small ? '8ch' : '10ch';
    if (RZ.BRIGHT && RZ.BRIGHT.length && el.style.setProperty) {
      try {
        el.style.setProperty('--rzps-a', RZ.BRIGHT[(Math.random() * RZ.BRIGHT.length) | 0]);
        el.style.setProperty('--rzps-b', RZ.BRIGHT[(Math.random() * RZ.BRIGHT.length) | 0]);
      } catch (err) { /* ок */ }
    }

    var start = Date.now();
    var lastSound = 0;
    var timer = 0;

    function finish(finalText, isPrize) {
      window.clearInterval(timer);
      el.textContent = finalText;
      el.classList.remove('rzps-flash', 'rzps-slot');
      el.removeAttribute('data-rzps');
      el.style.minWidth = '';
      if (el.style.removeProperty) {
        try {
          el.style.removeProperty('--rzps-a');
          el.style.removeProperty('--rzps-b');
        } catch (err) { /* ок */ }
      }
      if (isPrize) {
        var rect = el.getBoundingClientRect();
        if (typeof RZ.confettiBurst === 'function') {
          try { RZ.confettiBurst(26, rect.left + rect.width / 2, Math.max(0, rect.top)); } catch (err) { /* ок */ }
        }
        audio('ding');
      } else {
        audio('pop');
      }
    }

    timer = window.setInterval(function () {
      var now = Date.now();
      if (now - start >= SPIN_MS) {
        if (Math.random() < PRIZE_CHANCE) {
          finish(PRIZES[(Math.random() * PRIZES.length) | 0], true);
        } else {
          finish(orig, false);
        }
        return;
      }
      el.textContent = WORDS[(Math.random() * WORDS.length) | 0];
      if (now - lastSound >= SOUND_MS) {
        lastSound = now;
        audio('click');
      }
    }, TICK_MS);
  }

  document.addEventListener('click', onClick, { passive: true });
})();
