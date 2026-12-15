/* RZ feat #9: КОШАЧЬИ ЦАРАПКИ — невидимый кот раз в 15–25 с царапает экран */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (RZ.reduced) return;
  if (document.getElementById('rzcl-layer')) return;
  if (typeof document.createElementNS !== 'function') return;

  var NS = 'http://www.w3.org/2000/svg';
  var MAX_GROUPS = 3;
  var HISS_GAP = 1500;
  var STYLE_ID = 'rz-rzcl-css';
  var LAYER_ID = 'rzcl-layer';

  var CSS = [
    '.rzcl-layer{position:fixed;left:0;top:0;right:0;bottom:0;z-index:44;pointer-events:none;overflow:hidden}',
    '.rzcl-svg{display:block;width:100%;height:100%;overflow:hidden;pointer-events:none}',
    '.rzcl-p{fill:none;stroke:#fff6f0;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 4px #ff3d9a);animation:rzcl-fade 1.8s ease-in .55s forwards}',
    '.rzcl-p--hot{stroke:#ffeaf5;filter:drop-shadow(0 0 5px #ff3d9a) drop-shadow(0 0 2px rgba(255,255,255,.65))}',
    '.rzcl-p.rzcl-sw{stroke-dasharray:var(--rzcl-len);stroke-dashoffset:var(--rzcl-len);animation:rzcl-swipe .18s ease-out both,rzcl-fade 1.8s ease-in .55s forwards}',
    '@keyframes rzcl-swipe{0%{stroke-dashoffset:var(--rzcl-len);stroke-width:2.4}75%{stroke-width:1.3}100%{stroke-dashoffset:0;stroke-width:.5}}',
    '@keyframes rzcl-fade{0%{opacity:1}100%{opacity:0}}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = STYLE_ID;
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  var layer = document.createElement('div');
  layer.id = LAYER_ID;
  layer.className = 'rzcl-layer';
  layer.setAttribute('aria-hidden', 'true');

  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'rzcl-svg');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('preserveAspectRatio', 'none');
  layer.appendChild(svg);
  (document.body || document.documentElement).appendChild(layer);

  var live = [];
  var timer = 0;
  var hissAt = 0;
  var lastShake = 0;
  var scratchCount = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function r1(n) { return Math.round(n * 10) / 10; }

  function vw() {
    if (RZ.W) return RZ.W;
    return window.innerWidth || (document.documentElement ? document.documentElement.clientWidth : 0) || 1024;
  }
  function vh() {
    if (RZ.H) return RZ.H;
    return window.innerHeight || (document.documentElement ? document.documentElement.clientHeight : 0) || 768;
  }

  function syncView() {
    svg.setAttribute('viewBox', '0 0 ' + vw() + ' ' + vh());
  }
  syncView();
  window.addEventListener('resize', syncView, { passive: true });

  function removeGroup(rec) {
    if (!rec || rec.dead) return;
    rec.dead = true;
    if (rec.wd) { window.clearTimeout(rec.wd); rec.wd = 0; }
    if (rec.el && rec.el.parentNode) rec.el.parentNode.removeChild(rec.el);
    for (var i = live.length - 1; i >= 0; i--) {
      if (live[i] === rec) live.splice(i, 1);
    }
  }

  function buildGroup() {
    var small = !!RZ.small;
    var W = vw();
    var H = vh();
    var count = small ? 3 : (Math.random() < 0.55 ? 4 : 3);
    var maxLen = small ? 90 : 220;
    var len = rnd(maxLen * 0.62, maxLen);
    var ox = rnd(W * 0.16, W * 0.84);
    var oy = rnd(H * 0.16, H * 0.84);
    /* диагональ ±25° — «размах лапы» */
    var base = (Math.floor(Math.random() * 4) * (Math.PI / 2)) + Math.PI / 4 + rnd(-0.44, 0.44);
    var gap = small ? 8 : rnd(10, 15);

    var group = document.createElementNS(NS, 'g');
    group.setAttribute('class', 'rzcl-group');

    for (var i = 0; i < count; i++) {
      var k = i - (count - 1) / 2;
      var ang = base + k * 0.085 + rnd(-0.03, 0.03);
      var dx = Math.cos(ang);
      var dy = Math.sin(ang);
      var nx = -dy;
      var ny = dx;
      var sx = ox + nx * (k * gap * 0.35);
      var sy = oy + ny * (k * gap * 0.35);
      var L = len * rnd(0.84, 1.1);
      var fan = k * gap * 0.55;
      var alt = (i % 2 === 0) ? 1 : -1;
      var b1 = L * rnd(0.08, 0.18) * alt;
      var b2 = -b1 * rnd(0.3, 0.6);
      var c1x = sx + dx * (L * 0.35) + nx * b1;
      var c1y = sy + dy * (L * 0.35) + ny * b1;
      var mx = sx + dx * (L * 0.62) + nx * (b1 * 0.35 + fan * 0.5);
      var my = sy + dy * (L * 0.62) + ny * (b1 * 0.35 + fan * 0.5);
      var c2x = sx + dx * (L * 0.86) + nx * b2;
      var c2y = sy + dy * (L * 0.86) + ny * b2;
      var ex = sx + dx * L + nx * fan;
      var ey = sy + dy * L + ny * fan;

      var d = 'M ' + r1(sx) + ' ' + r1(sy) +
        ' Q ' + r1(c1x) + ' ' + r1(c1y) + ' ' + r1(mx) + ' ' + r1(my) +
        ' Q ' + r1(c2x) + ' ' + r1(c2y) + ' ' + r1(ex) + ' ' + r1(ey);

      var p = document.createElementNS(NS, 'path');
      p.setAttribute('class', 'rzcl-p' + (i === 0 ? ' rzcl-p--hot' : ''));
      p.setAttribute('d', d);

      var dashable = false;
      if (typeof p.getTotalLength === 'function') {
        try {
          var real = p.getTotalLength();
          if (real > 1) {
            p.style.strokeDasharray = r1(real) + '';
            p.style.strokeDashoffset = r1(real) + '';
            p.style.setProperty('--rzcl-len', r1(real) + '');
            p.setAttribute('class', p.getAttribute('class') + ' rzcl-sw');
            dashable = true;
          }
        } catch (err) { dashable = false; }
      }
      var delay = i * 0.035;
      if (dashable) {
        p.style.animationDelay = delay.toFixed(3) + 's, ' + (0.55 + delay).toFixed(3) + 's';
      } else {
        p.style.animationDelay = (0.55 + delay).toFixed(3) + 's';
      }
      group.appendChild(p);
    }

    svg.appendChild(group);
    var rec = { el: group, wd: 0, dead: false };
    rec.wd = window.setTimeout(function () { removeGroup(rec); }, 3400);
    group.addEventListener('animationend', function (e) {
      if (e && e.animationName === 'rzcl-fade') removeGroup(rec);
    });
    live.push(rec);
  }

  function playHiss() {
    var a = RZ.audio;
    if (!a) return;
    try {
      if (typeof a.enabled === 'function' && !a.enabled()) return;
      if (typeof a.hiss === 'function') a.hiss();
      else if (typeof a.noiseBurst === 'function') a.noiseBurst(0.08, 0.05);
    } catch (err) { /* звук не критичен */ }
  }

  function scratch() {
    if (live.length >= MAX_GROUPS) return;
    syncView();
    buildGroup();
    scratchCount++;
    var now = Date.now();
    if (!RZ.small && scratchCount % 3 === 0 && typeof RZ.shakeScreen === 'function') {
      if (now - lastShake > 700) {
        lastShake = now;
        try { RZ.shakeScreen(); } catch (err) { /* тряска не критична */ }
      }
    }
    if (now - hissAt >= HISS_GAP) {
      hissAt = now;
      playHiss();
    }
  }

  function nextDelay() {
    var ms = 15000 + Math.random() * 10000;
    return Math.round(RZ.small ? ms * 1.5 : ms);
  }

  function schedule() {
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      timer = 0;
      var visible = !(document.visibilityState && document.visibilityState !== 'visible');
      var focused = (typeof document.hasFocus === 'function') ? document.hasFocus() : true;
      if (visible && focused) scratch();
      schedule();
    }, nextDelay());
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState && document.visibilityState !== 'visible') {
      window.clearTimeout(timer);
      timer = 0;
    } else if (!timer) {
      schedule();
    }
  }, false);

  schedule();
})();
