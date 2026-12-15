/* RZ feat 2: прицел «РАЗЪЁБ-3000» — неоновый прицел-курсор с координатами,
   захватывает ссылки/кнопки/буквы/строки прайса/тикеры (класс rztl-lock), щёлкает и стреляет.
   Один fixed-div, z-index 50, пониже тоста; только точный указатель, уважает reduced. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
  if (document.getElementById('rztl-root')) return;

  var SEL = 'a,button,input,label,.letter,.price__row,.ticker,summary';
  var CLICK_GAP = 120;
  var MIMO_MS = 800;

  var style = document.createElement('style');
  style.id = 'rz-rztl-css';
  style.textContent =
    '#rztl-root{position:fixed;left:0;top:0;width:0;height:0;z-index:50;pointer-events:none;' +
      'mix-blend-mode:difference;color:#f5efe2;font:700 11px/1 "Courier New",Consolas,monospace;' +
      'letter-spacing:.07em;text-transform:uppercase;white-space:nowrap;opacity:1;' +
      'transition:opacity .12s linear;will-change:transform;transform:translate3d(-120px,-120px,0)}' +
    '#rztl-root.rztl-hide{opacity:0}' +
    '#rztl-root.rztl-lock{color:#ff2d55}' +
    '#rztl-root .rztl-corners{position:absolute;left:0;top:0;width:0;height:0;transition:transform .16s ease-out}' +
    '#rztl-root.rztl-lock .rztl-corners{transform:scale(.62)}' +
    '#rztl-root .rztl-c{position:absolute;width:11px;height:11px;border:0 solid currentColor}' +
    '#rztl-root .rztl-c1{left:-20px;top:-20px;border-left-width:2px;border-top-width:2px}' +
    '#rztl-root .rztl-c2{left:9px;top:-20px;border-right-width:2px;border-top-width:2px}' +
    '#rztl-root .rztl-c3{left:-20px;top:9px;border-left-width:2px;border-bottom-width:2px}' +
    '#rztl-root .rztl-c4{left:9px;top:9px;border-right-width:2px;border-bottom-width:2px}' +
    '#rztl-root .rztl-cross{position:absolute;left:0;top:0;width:0;height:0;transition:transform .12s linear}' +
    '#rztl-root.rztl-fire .rztl-cross{transform:rotate(45deg)}' +
    '#rztl-root .rztl-cross::before{content:"";position:absolute;left:-27px;top:-1px;width:54px;height:2px;' +
      'background:linear-gradient(90deg,currentColor 0,currentColor 36%,transparent 36%,transparent 64%,currentColor 64%,currentColor 100%)}' +
    '#rztl-root .rztl-cross::after{content:"";position:absolute;left:-1px;top:-27px;width:2px;height:54px;' +
      'background:linear-gradient(180deg,currentColor 0,currentColor 36%,transparent 36%,transparent 64%,currentColor 64%,currentColor 100%)}' +
    '#rztl-root .rztl-dot{position:absolute;left:-2px;top:-2px;width:4px;height:4px;border-radius:50%;background:currentColor;box-shadow:0 0 6px currentColor}' +
    '#rztl-root .rztl-cap{position:absolute;left:26px;top:24px;padding:1px 3px}' +
    '#rztl-root.rztl-flip .rztl-cap{left:auto;right:26px}' +
    '#rztl-root.rztl-cap-mute .rztl-cap{opacity:.75}';
  if (!document.getElementById('rz-rztl-css')) {
    (document.head || document.documentElement).appendChild(style);
  }

  var root = document.createElement('div');
  root.id = 'rztl-root';
  root.className = 'rztl rztl-hide';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<span class="rztl-corners">' +
      '<i class="rztl-c rztl-c1"></i><i class="rztl-c rztl-c2"></i>' +
      '<i class="rztl-c rztl-c3"></i><i class="rztl-c rztl-c4"></i>' +
    '</span>' +
    '<span class="rztl-cross"></span>' +
    '<span class="rztl-dot"></span>' +
    '<span class="rztl-cap">X:0000 Y:0000</span>';
  var cap = root.querySelector('.rztl-cap');
  var host = document.body || document.documentElement;
  host.appendChild(root);

  var raf = 0;
  var x = 0, y = 0;
  var hasMove = false, hidden = true;
  var moveEl = null;
  var lockedEl = null;
  var lastClick = 0;
  var mimoUntil = 0, mimoTimer = 0, fireTimer = 0;

  function sfx(name) {
    var a = RZ.audio;
    if (a && typeof a[name] === 'function') {
      try { a[name](); } catch (err) { /* звук не критичен */ }
    }
  }

  function pad4(n) {
    var v = Math.round(n);
    if (v < 0) v = 0;
    var s = '' + v;
    while (s.length < 4) s = '0' + s;
    return s;
  }

  function findTarget(el) {
    if (!el || !el.closest) return null;
    try { return el.closest(SEL); } catch (err) { return null; }
  }

  function labelOf(t) {
    var s = '';
    if (t.getAttribute) {
      s = t.getAttribute('aria-label') || t.getAttribute('placeholder') || '';
    }
    if (!s) s = (t.textContent || '').replace(/\s+/g, ' ').trim();
    if (!s && t.tagName === 'INPUT') s = t.value || '';
    return s.slice(0, 18);
  }

  function setLock(t) {
    lockedEl = t;
    root.classList.add('rztl-lock');
    root.classList.remove('rztl-cap-mute');
    var name = labelOf(t);
    cap.textContent = name ? ('ЦЕЛЬ: РАЗЪЕБАТЬ ВСЁ · ' + name) : 'ЦЕЛЬ: РАЗЪЕБАТЬ ВСЁ';
    var now = Date.now();
    if (now - lastClick >= CLICK_GAP) {
      lastClick = now;
      sfx('click');
    }
  }

  function unlock() {
    if (!lockedEl) return;
    lockedEl = null;
    root.classList.remove('rztl-lock');
    root.classList.add('rztl-cap-mute');
  }

  function coords() {
    cap.textContent = 'X:' + pad4(x) + ' Y:' + pad4(y);
    root.classList.remove('rztl-cap-mute');
  }

  function scheduleMimoEnd() {
    if (mimoTimer) window.clearTimeout(mimoTimer);
    mimoTimer = window.setTimeout(function () {
      mimoTimer = 0;
      if (!lockedEl) coords();
    }, MIMO_MS + 60);
  }

  function tick() {
    raf = 0;
    if (!hasMove) return;
    hasMove = false;
    root.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (hidden) {
      hidden = false;
      root.classList.remove('rztl-hide');
    }
    var w = window.innerWidth || 0;
    if (w && x > w - 280) root.classList.add('rztl-flip');
    else root.classList.remove('rztl-flip');

    var now = Date.now();
    var t = findTarget(moveEl);
    moveEl = null;
    if (t) {
      if (t !== lockedEl) setLock(t);
      return;
    }
    if (lockedEl) {
      unlock();
      if (now > mimoUntil) {
        mimoUntil = now + MIMO_MS;
        scheduleMimoEnd();
      }
    }
    if (now < mimoUntil) {
      cap.textContent = 'МИМО';
      root.classList.add('rztl-cap-mute');
    } else {
      coords();
    }
  }

  function onMove(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    x = e.clientX;
    y = e.clientY;
    moveEl = e.target || null;
    hasMove = true;
    if (!raf) raf = window.requestAnimationFrame(tick);
  }

  function onDown(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    x = e.clientX;
    y = e.clientY;
    root.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    sfx('pop');
    root.classList.add('rztl-fire');
    if (fireTimer) window.clearTimeout(fireTimer);
    fireTimer = window.setTimeout(function () {
      fireTimer = 0;
      root.classList.remove('rztl-fire');
    }, 130);
    var t = findTarget(e.target);
    if (t) {
      if (t !== lockedEl) setLock(t);
    } else {
      if (lockedEl) unlock();
      mimoUntil = Date.now() + 700;
      cap.textContent = 'МИМО';
      root.classList.add('rztl-cap-mute');
      scheduleMimoEnd();
    }
  }

  function onLeave() {
    moveEl = null;
    hasMove = false;
    hidden = true;
    root.classList.add('rztl-hide');
    unlock();
  }

  document.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave, { passive: true });
  window.addEventListener('blur', onLeave);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) onLeave();
  });
})();
