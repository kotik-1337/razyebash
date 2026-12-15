/* RZ feat 21: перегрев генератора отмазок — 5 кликов за 3 с раскаляют #excuseBtn */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var btn = document.getElementById('excuseBtn');
  if (!btn) return;

  var COOL_MS = 3000;

  var style = document.createElement('style');
  style.id = 'rzeo-css';
  style.textContent = [
    '@keyframes rzeo-shake{0%,100%{transform:translate(0,0) rotate(0)}15%{transform:translate(-2px,1px) rotate(-1.5deg)}30%{transform:translate(2px,-1px) rotate(1.5deg)}45%{transform:translate(-2px,-1px) rotate(-1.2deg)}60%{transform:translate(2px,1px) rotate(1.2deg)}75%{transform:translate(-1px,0) rotate(-.8deg)}}',
    '#excuseBtn.rzeo-hot{animation:rzeo-shake .6s linear infinite;background:#ff3d2a;color:#0d0b12;border-color:#ffe600;box-shadow:0 0 0 3px #ff3d2a,0 0 22px 6px rgba(255,61,42,.65),0 0 40px 10px rgba(255,230,0,.35)}',
    '.rzeo-steam{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:52}',
    '.rzeo-p{position:absolute;pointer-events:none;font-weight:900;line-height:1;will-change:transform,opacity;animation:rzeo-rise 1.1s ease-out forwards}',
    '@keyframes rzeo-rise{0%{opacity:.95;transform:translate(0,0) scale(.6) rotate(0)}60%{opacity:.7}100%{opacity:0;transform:translate(var(--rzeo-dx,0px),calc(-1 * var(--rzeo-dy,64px))) scale(1.9) rotate(var(--rzeo-rot,0deg))}}',
    '.rzeo-badge{position:fixed;z-index:52;pointer-events:none;font:700 11px/1 "JetBrains Mono",Consolas,monospace;letter-spacing:.08em;padding:5px 9px;border:2px solid #0d0b12;background:#ffe600;color:#0d0b12;box-shadow:2px 2px 0 #ff3d2a;white-space:nowrap;animation:rzeo-blink 1s steps(2) infinite}',
    '@keyframes rzeo-blink{50%{background:#ff3d2a;color:#f5efe2}}',
    '@media (prefers-reduced-motion: reduce){#excuseBtn.rzeo-hot{animation:none}.rzeo-p{animation:none}.rzeo-badge{animation:none}}'
  ].join('\n');
  if (!document.getElementById('rzeo-css')) {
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

  var clicks = [];
  var cooling = false;
  var coolTimer = 0;
  var layer = null;
  var badge = null;

  function removeNode(node) {
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  function ensureLayer() {
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'rzeo-steam';
      layer.setAttribute('aria-hidden', 'true');
      (document.body || document.documentElement).appendChild(layer);
    }
    return layer;
  }

  function clearSteam() {
    if (!layer) return;
    while (layer.firstChild) layer.removeChild(layer.firstChild);
  }

  function hideBadge() {
    removeNode(badge);
    badge = null;
  }

  function spawnSteam(rect, n) {
    ensureLayer();
    var cols = (RZ.BRIGHT && RZ.BRIGHT.length) ? RZ.BRIGHT : ['#ff3d2a', '#ffe600', '#c9ff36', '#00ffd5'];
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.className = 'rzeo-p';
      s.textContent = (i % 3 === 1) ? '\u2668' : '\u25A0';
      s.style.left = (rect.left + Math.random() * Math.max(1, rect.width)).toFixed(1) + 'px';
      s.style.top = (rect.top + Math.random() * 6).toFixed(1) + 'px';
      s.style.color = cols[(Math.random() * cols.length) | 0];
      s.style.fontSize = (10 + Math.random() * 10).toFixed(0) + 'px';
      if (s.style.setProperty) {
        try {
          s.style.setProperty('--rzeo-dx', ((Math.random() - 0.5) * (rect.width + 60)).toFixed(0) + 'px');
          s.style.setProperty('--rzeo-dy', (50 + Math.random() * 50).toFixed(0) + 'px');
          s.style.setProperty('--rzeo-rot', ((Math.random() - 0.5) * 70).toFixed(0) + 'deg');
        } catch (err) { /* ок */ }
      }
      s.style.animationDelay = (Math.random() * 0.28).toFixed(2) + 's';
      s.style.animationDuration = (0.8 + Math.random() * 0.6).toFixed(2) + 's';
      s.addEventListener('animationend', function () { removeNode(this); });
      layer.appendChild(s);
    }
    window.setTimeout(function () {
      if (layer) clearSteam();
    }, 2000);
  }

  function showBadge(rect) {
    hideBadge();
    badge = document.createElement('span');
    badge.className = 'rzeo-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = 'ОСТЫВАЕТ…';
    (document.body || document.documentElement).appendChild(badge);
    var vw = window.innerWidth || 320;
    var vh = window.innerHeight || 480;
    var bw = 96;
    var bh = 24;
    var left = rect.right + 10;
    if (left + bw > vw - 8) left = rect.left - bw - 10;
    if (left < 8) left = Math.max(8, Math.min(vw - bw - 8, rect.left + rect.width / 2 - bw / 2));
    var top = rect.top + rect.height / 2 - bh / 2;
    if (top < 8) top = 8;
    if (top + bh > vh - 8) top = vh - bh - 8;
    badge.style.left = left.toFixed(0) + 'px';
    badge.style.top = top.toFixed(0) + 'px';
  }

  function overheat() {
    cooling = true;
    clicks.length = 0;
    var reduced = !!RZ.reduced;
    var small = isSmall();

    audio('growl', 0.8);
    toast('ГЕНЕРАТОР ПЕРЕГРЕЛСЯ: ОТМАЗКИ ЗАКОНЧИЛИСЬ, ЖДИ 3 СЕКУНДЫ');

    if (!reduced) {
      var rect = btn.getBoundingClientRect();
      if (!small) {
        btn.classList.remove('rzeo-hot');
        void btn.offsetWidth;
        btn.classList.add('rzeo-hot');
      }
      spawnSteam(rect, small ? 8 : (10 + ((Math.random() * 5) | 0)));
      showBadge(rect);
    }

    window.clearTimeout(coolTimer);
    coolTimer = window.setTimeout(function () {
      cooling = false;
      btn.classList.remove('rzeo-hot');
      hideBadge();
      clearSteam();
      audio('ding');
      toast('ГЕНЕРАТОР ОСТЫЛ: ЖМИ СНОВА');
    }, COOL_MS);
  }

  btn.addEventListener('click', function () {
    var now = Date.now();
    var small = isSmall();
    var win = small ? 2000 : 3000;
    var need = small ? 4 : 5;
    var cut = now - win;
    var fresh = [];
    for (var i = 0; i < clicks.length; i++) {
      if (clicks[i] > cut) fresh.push(clicks[i]);
    }
    fresh.push(now);
    clicks = fresh;
    if (!cooling && clicks.length >= need) overheat();
  }, { capture: true, passive: true });
})();
