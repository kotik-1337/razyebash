/* RZ feat 19: КУДА БЛЯТЬ? — побег со вкладки (title + пиксельная кошачья иконка) */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var TITLE_AWAY = 'КУДА БЛЯТЬ? ВЕРНИСЬ';
  var TITLE_FALLBACK = 'РАЗЪЕБАШЬ!';
  var TOAST_BACK = 'С ВОЗВРАЩЕНИЕМ, БЛЯТЬ';
  var AWAY_MIN = 5000;

  var savedTitle = null;
  var savedAt = 0;
  var away = false;
  var iconUrl = null;
  var linkEl = null;
  var createdLink = false;
  var savedHref = null;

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

  /* 32x32 пиксельная красная кошачья морда: фон, уши, глаза-треугольники, рот */
  function buildIcon() {
    if (iconUrl) return iconUrl;
    try {
      var c = document.createElement('canvas');
      c.width = 32;
      c.height = 32;
      var ctx = c.getContext('2d');
      if (!ctx) return null;

      ctx.fillStyle = '#0d0b12';
      ctx.fillRect(0, 0, 32, 32);

      ctx.fillStyle = '#ff2d55';
      ctx.fillRect(4, 2, 6, 2);
      ctx.fillRect(3, 4, 8, 2);
      ctx.fillRect(2, 6, 10, 4);
      ctx.fillRect(22, 2, 6, 2);
      ctx.fillRect(21, 4, 8, 2);
      ctx.fillRect(20, 6, 10, 4);

      ctx.fillStyle = '#c9ff36';
      ctx.fillRect(6, 13, 8, 2);
      ctx.fillRect(7, 15, 6, 2);
      ctx.fillRect(8, 17, 4, 2);
      ctx.fillRect(9, 19, 2, 2);
      ctx.fillRect(18, 13, 8, 2);
      ctx.fillRect(19, 15, 6, 2);
      ctx.fillRect(20, 17, 4, 2);
      ctx.fillRect(21, 19, 2, 2);

      ctx.fillStyle = '#f5efe2';
      ctx.fillRect(15, 21, 2, 2);

      ctx.fillStyle = '#ff2d55';
      ctx.fillRect(13, 24, 6, 2);
      ctx.fillRect(10, 26, 3, 2);
      ctx.fillRect(19, 26, 3, 2);
      ctx.fillRect(12, 28, 2, 2);
      ctx.fillRect(18, 28, 2, 2);

      iconUrl = c.toDataURL('image/png');
      return iconUrl;
    } catch (e) {
      return null;
    }
  }

  function findIconLink() {
    try { return document.querySelector('link[rel~="icon"]'); } catch (e) { return null; }
  }

  function applyIcon(url) {
    if (!url) return;
    try {
      linkEl = findIconLink();
      if (!linkEl) {
        linkEl = document.createElement('link');
        linkEl.setAttribute('rel', 'icon');
        linkEl.setAttribute('type', 'image/png');
        createdLink = true;
        savedHref = null;
        (document.head || document.documentElement).appendChild(linkEl);
      } else {
        createdLink = false;
        savedHref = linkEl.getAttribute('href');
      }
      linkEl.setAttribute('href', url);
    } catch (e) {
      linkEl = null;
      createdLink = false;
      savedHref = null;
    }
  }

  function restoreIcon() {
    try {
      if (linkEl) {
        if (createdLink) {
          if (linkEl.parentNode) linkEl.parentNode.removeChild(linkEl);
        } else if (savedHref !== null) {
          linkEl.setAttribute('href', savedHref);
        } else {
          linkEl.removeAttribute('href');
        }
      }
    } catch (e) { /* ок */ }
    linkEl = null;
    createdLink = false;
    savedHref = null;
  }

  function onVisibility() {
    var hidden = !!document.hidden || document.visibilityState === 'hidden';
    if (hidden) {
      if (away) return;
      away = true;
      savedAt = Date.now();
      savedTitle = document.title;
      document.title = TITLE_AWAY;
      var url = buildIcon();
      if (url) applyIcon(url);
      return;
    }
    if (!away) return;
    away = false;
    document.title = (savedTitle !== null && savedTitle !== undefined) ? savedTitle : TITLE_FALLBACK;
    savedTitle = null;
    restoreIcon();
    if (Date.now() - savedAt > AWAY_MIN) {
      audio('meow', 1.2);
      if (typeof RZ.confettiBurst === 'function') {
        var w = (typeof RZ.W === 'number' && RZ.W) ? RZ.W : window.innerWidth;
        var h = (typeof RZ.H === 'number' && RZ.H) ? RZ.H : window.innerHeight;
        try { RZ.confettiBurst(30, w / 2, h * 0.2); } catch (e) { /* ок */ }
      }
      toast(TOAST_BACK);
    }
  }

  document.addEventListener('visibilitychange', onVisibility, false);
  if (document.hidden) onVisibility();
})();
