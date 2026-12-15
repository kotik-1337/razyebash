/* RZ feat #5: РЕЖИМ «ТС-С-С» — звук выключен → сайт теряет краски (grayscale на #main/.top/.foot)
   и под шапкой справа появляется траурная табличка «[ ТИШО, БЛЯТЬ ] · ЗВУК ВЫКЛЮЧЕН»
   с перечёркнутым динамиком на CSS. Включили звук обратно — цвета влетают, «динь» и конфетти
   из переключателя. Состояние берём из RZ.audio.enabled()/aria-pressed и ловим его
   MutationObserver'ом, если звук переключат из другого модуля. */
(function () {
  'use strict';
  var RZ = window.RZ || {};
  var MUTED_CLASS = 'rzmz-muted';

  var booted = false;
  var toggle = null;
  var badge = null;
  var last = null; /* true = звук выключен */

  function getAudio() {
    return (window.RZ && window.RZ.audio) ? window.RZ.audio : null;
  }

  function audioOn() {
    var a = getAudio();
    if (a && typeof a.enabled === 'function') {
      try { return !!a.enabled(); } catch (e) { /* упадём на aria-pressed */ }
    }
    if (toggle) {
      var ap = toggle.getAttribute('aria-pressed');
      if (ap === 'true') return true;
      if (ap === 'false') return false;
    }
    return true;
  }

  function injectStyle() {
    if (document.getElementById('rz-mz-css')) return;
    var transition = RZ.reduced ? '' : 'transition:filter .4s ease;';
    var st = document.createElement('style');
    st.id = 'rz-mz-css';
    st.textContent =
      '.rzmz-muted #main,.rzmz-muted .top,.rzmz-muted .foot{' +
      '-webkit-filter:grayscale(.82) brightness(.9) contrast(.95);' +
      'filter:grayscale(.82) brightness(.9) contrast(.95);' + transition + '}' +
      '#rzmz-badge{position:fixed;top:74px;right:14px;z-index:35;pointer-events:none;display:none;' +
      'align-items:center;gap:8px;padding:7px 12px;background:rgba(13,11,18,.88);' +
      'border:1px solid rgba(245,239,226,.45);color:#f5efe2;' +
      'font:600 12px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;' +
      'letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;' +
      'box-shadow:0 2px 0 rgba(0,0,0,.55),0 0 14px rgba(0,0,0,.35)}' +
      '#rzmz-badge.rzmz-on{display:inline-flex}' +
      '.rzmz-ico{position:relative;display:inline-block;width:16px;height:14px;flex:0 0 16px}' +
      '.rzmz-ico::before{content:"";position:absolute;left:0;top:4px;width:5px;height:6px;background:#f5efe2}' +
      '.rzmz-ico::after{content:"";position:absolute;left:4px;top:1px;width:0;height:0;' +
      'border-top:6px solid transparent;border-bottom:6px solid transparent;border-right:7px solid #f5efe2}' +
      '.rzmz-slash{position:absolute;left:-1px;top:6px;width:18px;height:2px;display:block;' +
      'background:#ff3d2a;transform:rotate(-45deg)}' +
      '@media (max-width:700px){#rzmz-badge{font-size:10px;padding:4px 8px;right:8px;letter-spacing:.03em}' +
      '.rzmz-ico{width:13px;height:11px;flex-basis:13px}' +
      '.rzmz-ico::before{top:3px;height:5px;width:4px}' +
      '.rzmz-ico::after{top:0;border-top-width:5px;border-bottom-width:5px;border-right-width:6px}' +
      '.rzmz-slash{width:15px;top:4px}}';
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureBadge() {
    if (badge) return badge;
    if (!document.body) return null;
    badge = document.createElement('div');
    badge.id = 'rzmz-badge';
    badge.className = 'rzmz-badge';
    badge.setAttribute('aria-hidden', 'true');
    var ico = document.createElement('span');
    ico.className = 'rzmz-ico';
    var slash = document.createElement('i');
    slash.className = 'rzmz-slash';
    ico.appendChild(slash);
    var txt = document.createElement('span');
    txt.className = 'rzmz-text';
    txt.textContent = '[ ТИШО, БЛЯТЬ ] · ЗВУК ВЫКЛЮЧЕН';
    badge.appendChild(ico);
    badge.appendChild(txt);
    document.body.appendChild(badge);
    return badge;
  }

  function placeBadge() {
    if (!badge) return;
    var H = window.innerHeight || RZ.H || 600;
    var top = 74;
    var head = document.querySelector('.top');
    if (head) {
      var r = null;
      try { r = head.getBoundingClientRect(); } catch (e) { r = null; }
      if (r && r.height > 0) top = r.bottom + 10;
    }
    if (top < 8) top = 8;
    if (top > H - 48) top = 74;
    badge.style.top = Math.round(top) + 'px';
  }

  function showBadge() {
    var b = ensureBadge();
    if (!b) return;
    placeBadge();
    b.classList.add('rzmz-on');
  }

  function hideBadge() {
    if (badge) badge.classList.remove('rzmz-on');
  }

  function unmuteFx() {
    var a = getAudio();
    if (a && typeof a.ding === 'function') {
      try { a.ding(); } catch (e) { /* звук необязателен */ }
    }
    var r = null;
    if (toggle) {
      try { r = toggle.getBoundingClientRect(); } catch (e2) { r = null; }
    }
    var cx = (r && r.width > 0) ? r.right : (window.innerWidth || 360) - 24;
    var cy = (r && r.height > 0) ? r.top + r.height / 2 : 28;
    var rz = window.RZ;
    if (rz && typeof rz.confettiBurst === 'function') {
      try { rz.confettiBurst(26, cx, cy); } catch (e3) { /* конфетти необязательно */ }
    }
  }

  function sync(animate) {
    var muted = !audioOn();
    var changed = (last === null) ? true : (muted !== last);
    last = muted;
    var root = document.documentElement;

    if (muted) {
      if (root.classList) root.classList.add(MUTED_CLASS);
      showBadge();
    } else {
      if (root.classList) root.classList.remove(MUTED_CLASS);
      hideBadge();
      if (changed && animate) unmuteFx();
    }
  }

  function onToggleClick() {
    /* ui.js обновляет RZ.audio и aria-pressed в своём обработчике — синхронизируемся после него */
    window.setTimeout(function () { sync(true); }, 0);
  }

  function boot() {
    if (booted) return;
    booted = true;
    injectStyle();
    toggle = document.getElementById('soundToggle');
    if (toggle) {
      toggle.addEventListener('click', onToggleClick, { passive: true, capture: true });
      if (window.MutationObserver) {
        try {
          var mo = new MutationObserver(function () { sync(true); });
          mo.observe(toggle, { attributes: true, attributeFilter: ['aria-pressed', 'class', 'disabled'] });
        } catch (e) { /* наблюдатель необязателен */ }
      }
    }
    window.addEventListener('resize', function () {
      if (badge && badge.classList.contains('rzmz-on')) placeBadge();
    }, { passive: true });
    sync(false);
  }

  if (document.readyState === 'loading' && !document.body) {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
