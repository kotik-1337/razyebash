/* RZ feat #24: RGB-РАЗЛОМ — на 0.16 с экран «расстраивается»: текст двоится, полоса едет поперёк */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (RZ.reduced) return;
  if (document.getElementById('rzrs-css')) return;

  var html = document.documentElement;
  var COOLDOWN = 300;
  var CLASS_MS = 160;
  var BAR_MS = 180;

  var CSS = [
    '@keyframes rzrs-a{',
    '0%{transform:translateX(0);text-shadow:none}',
    '25%{transform:translateX(-4px) skewX(-1.2deg);text-shadow:2px 0 #ff0055,-2px 0 #00ffd5}',
    '50%{transform:translateX(3px) skewX(1deg);text-shadow:-2px 0 #ff0055,2px 0 #00ffd5}',
    '75%{transform:translateX(-2px) skewX(-0.6deg);text-shadow:1.5px 0 #ff0055,-1.5px 0 #00ffd5}',
    '100%{transform:translateX(0);text-shadow:none}',
    '}',
    '@keyframes rzrs-a-s{',
    '0%{transform:translateX(0);text-shadow:none}',
    '25%{transform:translateX(-2px);text-shadow:1px 0 #ff0055,-1px 0 #00ffd5}',
    '50%{transform:translateX(2px);text-shadow:-1px 0 #ff0055,1px 0 #00ffd5}',
    '75%{transform:translateX(-1px);text-shadow:1px 0 #ff0055,-1px 0 #00ffd5}',
    '100%{transform:translateX(0);text-shadow:none}',
    '}',
    'html.rzrs-on #main,html.rzrs-on .top,html.rzrs-on .foot{animation:rzrs-a 160ms linear 1 both}',
    '.rzrs-bars{position:fixed;top:-10%;left:0;width:100%;height:120%;z-index:47;pointer-events:none;mix-blend-mode:screen;background:linear-gradient(90deg,transparent 0%,#ff0055 45%,#00ffd5 55%,transparent 100%);transform:translateX(-100%) skewX(-20deg);transition:transform 160ms linear;will-change:transform}',
    '.rzrs-bars.rzrs-go{transform:translateX(100%) skewX(-20deg)}',
    '@media (max-width:700px){',
    'html.rzrs-on #main,html.rzrs-on .top,html.rzrs-on .foot{animation-name:rzrs-a-s}',
    '.rzrs-bars{transform:translateX(-100%)}',
    '.rzrs-bars.rzrs-go{transform:translateX(100%)}',
    '}',
    '@media (prefers-reduced-motion:reduce){',
    'html.rzrs-on #main,html.rzrs-on .top,html.rzrs-on .foot{animation:none!important}',
    '.rzrs-bars{display:none!important}',
    '}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'rzrs-css';
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  var clsTimer = 0;
  var barTimer = 0;
  var barEl = null;
  var lastAt = 0;

  function fireBars() {
    window.clearTimeout(barTimer);
    if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
    barEl = document.createElement('div');
    barEl.className = 'rzrs-bars';
    barEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(barEl);
    void barEl.offsetWidth;
    barEl.classList.add('rzrs-go');
    barTimer = window.setTimeout(function () {
      if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
      barEl = null;
    }, BAR_MS);
  }

  function trigger() {
    if (RZ.reduced) return;
    var now = Date.now();
    if (now - lastAt < COOLDOWN) return;
    lastAt = now;

    window.clearTimeout(clsTimer);
    html.classList.remove('rzrs-on');
    void html.offsetWidth;
    html.classList.add('rzrs-on');
    clsTimer = window.setTimeout(function () {
      html.classList.remove('rzrs-on');
    }, CLASS_MS);

    if (document.body) fireBars();
  }

  function hook(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('click', trigger, { passive: true, capture: true });
  }

  function init() {
    hook('redBtn');
    hook('boomAll');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
