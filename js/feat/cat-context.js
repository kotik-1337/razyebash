/* КОТИЙ КОНТЕКСТ (№11): правый клик открывает кошачье меню вместо браузерного */
(function () {
  'use strict';
  var RZ = window.RZ || {};
  if (typeof document === 'undefined') return;
  if (document.getElementById('rzct-menu')) return;

  var ITEMS = [
    { a: 'boom', t: '[ РАЗЪЕБАТЬ БУКВУ ]' },
    { a: 'pet', t: '[ ПОГЛАДИТЬ 3D-КОТА ]' },
    { a: 'excuse', t: '[ ДАЙ ОТМАЗКУ ]' },
    { a: 'cat', t: '[ ЕЩЁ КОТА ]' },
    { a: 'close', t: '[ ЗАКРЫТЬ (НЕТ) ]' }
  ];

  var CSS = [
    '.rzct-menu{position:fixed;left:0;top:0;z-index:70;display:none;box-sizing:border-box;min-width:224px;max-width:calc(100vw - 16px);' +
      'padding:6px;background:#0d0b12;border:2px solid #c9ff36;' +
      'box-shadow:4px 4px 0 #ff3d9a,0 0 0 2px #0d0b12,0 12px 34px rgba(0,0,0,.6);' +
      'font-family:var(--mono,Consolas,"Courier New",monospace);font-size:12px;line-height:1.2;letter-spacing:.02em;color:#f5efe2;' +
      '-webkit-user-select:none;user-select:none;transform-origin:0 0}',
    '.rzct-menu.rzct-open{display:block}',
    '.rzct-menu.rzct-menu--wob{animation:rzct-in .16s cubic-bezier(.2,1.5,.4,1) both}',
    '@keyframes rzct-in{0%{opacity:0;transform:scale(.86) rotate(-2.5deg)}60%{opacity:1}100%{opacity:1;transform:scale(1) rotate(0deg)}}',
    '.rzct-item{display:block;width:100%;box-sizing:border-box;margin:0;padding:8px 10px;border:0;border-radius:0;background:transparent;' +
      'color:#f5efe2;font:inherit;font-weight:700;text-align:left;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;cursor:pointer}',
    '.rzct-item + .rzct-item{margin-top:2px}',
    '.rzct-item:hover,.rzct-item:focus{background:#c9ff36;color:#0d0b12;outline:none}',
    '.rzct-item:active{background:#ff5b1a;color:#0d0b12}',
    '.rzct-item[data-rzct="close"]{color:#ff9ec4}',
    '.rzct-item[data-rzct="close"]:hover,.rzct-item[data-rzct="close"]:focus{background:#ff3d9a;color:#0d0b12}',
    '@media (max-width:700px){.rzct-menu{min-width:196px;padding:5px}.rzct-item{min-height:44px;font-size:13px;padding:10px 10px;display:flex;align-items:center}}'
  ].join('\n');

  var menu = null;
  var isOpen = false;
  var ctxTarget = null;
  var openX = 0;
  var openY = 0;

  function injectStyle() {
    if (document.getElementById('rzct-css')) return;
    try {
      var st = document.createElement('style');
      st.id = 'rzct-css';
      st.type = 'text/css';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { /* ок */ }
  }

  function sound(name, args) {
    try {
      var a = RZ.audio;
      if (!a || typeof a[name] !== 'function') return;
      if (typeof a.enabled === 'function' && !a.enabled()) return;
      if (typeof a.unavailable === 'function' && a.unavailable()) return;
      a[name].apply(a, args || []);
    } catch (e) { /* звук не критичен */ }
  }

  function buildMenu() {
    if (menu) return menu;
    menu = document.createElement('div');
    menu.id = 'rzct-menu';
    menu.className = 'rzct-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Кошачье контекстное меню');
    for (var i = 0; i < ITEMS.length; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rzct-item';
      b.setAttribute('role', 'menuitem');
      b.setAttribute('data-rzct', ITEMS[i].a);
      b.textContent = ITEMS[i].t;
      menu.appendChild(b);
    }
    (document.body || document.documentElement).appendChild(menu);
    return menu;
  }

  function openMenu(x, y) {
    buildMenu();
    var W = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 1;
    var H = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 1;
    isOpen = true;
    menu.classList.remove('rzct-menu--wob');
    menu.classList.add('rzct-open');
    var mw = menu.offsetWidth || 224;
    var mh = menu.offsetHeight || 200;
    var px = x;
    var py = y;
    if (px + mw > W - 8) px = W - mw - 8;
    if (px < 8) px = 8;
    if (py + mh > H - 8) py = H - mh - 8;
    if (py < 8) py = 8;
    menu.style.left = Math.round(px) + 'px';
    menu.style.top = Math.round(py) + 'px';
    if (!RZ.reduced) {
      void menu.offsetWidth;
      menu.classList.add('rzct-menu--wob');
    }
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (menu) {
      menu.classList.remove('rzct-open');
      menu.classList.remove('rzct-menu--wob');
    }
    ctxTarget = null;
  }

  function runAction(action, target) {
    if (action === 'boom') {
      var letter = null;
      try {
        if (target && target.closest) letter = target.closest('.letter');
        else if (target && target.classList && target.classList.contains('letter')) letter = target;
      } catch (e) { letter = null; }
      if (letter && typeof letter.click === 'function') {
        letter.click();
      } else {
        var boom = document.getElementById('boomAll');
        if (boom && typeof boom.click === 'function') boom.click();
      }
    } else if (action === 'pet') {
      var stage = document.getElementById('stage3d');
      if (stage && typeof stage.scrollIntoView === 'function') {
        try {
          stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (e1) {
          try { stage.scrollIntoView(true); } catch (e2) { /* ок */ }
        }
      }
      sound('meow', [1.1]);
      sound('purr', [1.2]);
    } else if (action === 'excuse') {
      var eb = document.getElementById('excuseBtn');
      if (eb && typeof eb.click === 'function') eb.click();
    } else if (action === 'cat') {
      sound('meow', [1.4]);
      try {
        if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(24, openX, openY);
      } catch (e3) { /* ок */ }
    } else if (action === 'close') {
      sound('meow', [0.7]);
    }
  }

  function isInsideField(node) {
    var el = node;
    while (el && el !== document) {
      if (el.nodeType === 1) {
        var tag = el.tagName ? el.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
        if (el.classList && el.classList.contains('rzct-menu')) return true;
      }
      el = el.parentNode;
    }
    return false;
  }

  function onContext(e) {
    if (!e) return;
    var t = e.target;
    if (isInsideField(t)) return;
    if (e.preventDefault) e.preventDefault();
    ctxTarget = (t && t.nodeType === 1) ? t : null;
    openX = typeof e.clientX === 'number' ? e.clientX : 0;
    openY = typeof e.clientY === 'number' ? e.clientY : 0;
    openMenu(openX, openY);
  }

  function onClick(e) {
    if (!isOpen) return;
    var t = e ? e.target : null;
    var item = null;
    try {
      item = (t && t.closest) ? t.closest('.rzct-item') : null;
    } catch (err) { item = null; }
    if (item && menu && menu.contains(item)) {
      var action = item.getAttribute('data-rzct');
      var target = ctxTarget;
      close();
      runAction(action, target);
      return;
    }
    if (t && menu && menu.contains(t)) return;
    close();
  }

  function onKeyDown(e) {
    if (!isOpen || !e) return;
    if (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) close();
  }

  function onWindowBlur() { close(); }
  function onScroll() { close(); }
  function onResize() { close(); }

  injectStyle();
  document.addEventListener('contextmenu', onContext, false);
  document.addEventListener('click', onClick, false);
  document.addEventListener('keydown', onKeyDown, { passive: true });
  window.addEventListener('blur', onWindowBlur, false);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
})();
