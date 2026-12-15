/* RZ feat 26: ХАОС-ПЕРЕГРУЗ — двойной клик по «Всё, блять, конец страницы.» или Shift+X запускает 8 секунд хаоса */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.documentElement.getAttribute('data-rzch')) return;
  document.documentElement.setAttribute('data-rzch', '1');

  var DUR = RZ.small ? 6000 : 8000;
  var STEP = 1200;
  var TOASTS = ['ХАОС 67%', 'ВСЁ ПО ПЛАНУ, БЛЯТЬ', 'КАТАЕТСЯ КОЛЕСО САНСАРЫ', 'НЕ ССЫ, ПРОДОЛЖАЕМ'];

  var CSS = [
    '.rzch-bar{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:52;pointer-events:none;font:700 12px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;letter-spacing:.06em;color:#0d0b12;background:#ffe600;border:2px solid #0d0b12;box-shadow:3px 3px 0 #0d0b12;padding:6px 10px;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}',
    '.rzch-bar__fill{position:absolute;left:0;top:0;bottom:0;background:repeating-linear-gradient(135deg,#ff00d4 0 6px,#00ffd5 6px 12px);opacity:.35;z-index:-1;width:0}',
    '.rzch-invert{filter:invert(1) hue-rotate(90deg)}',
    '.rzch-hue #main{filter:hue-rotate(180deg) saturate(1.5)}',
    '.rzch-canvas{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:42;display:none}',
    '@media (max-width:700px){.rzch-bar{font-size:10px;left:8px;right:8px;transform:none;text-align:center}}'
  ].join('\n');

  var st = document.createElement('style');
  st.id = 'rzch-style';
  st.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(st);

  var bar = document.createElement('div');
  bar.className = 'rzch-bar';
  bar.setAttribute('aria-hidden', 'true');
  var barFill = document.createElement('span');
  barFill.className = 'rzch-bar__fill';
  bar.appendChild(barFill);
  var barText = document.createElement('span');
  bar.appendChild(barText);
  bar.style.display = 'none';
  (document.body || document.documentElement).appendChild(bar);

  var canvas = null;
  var cctx = null;
  var sprites = [];
  var rainT = 0;
  var active = false;
  var t0 = 0;
  var stepTimer = 0;
  var endTimer = 0;
  var rafId = 0;
  var lastT = 0;
  var bag = [];
  var lastEff = -1;
  var invertTimer = 0;
  var hueTimer = 0;
  var phase = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function ensureCanvas() {
    if (canvas || RZ.reduced) return;
    canvas = document.createElement('canvas');
    canvas.className = 'rzch-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    (document.body || document.documentElement).appendChild(canvas);
    try { cctx = canvas.getContext('2d'); } catch (e) { cctx = null; }
    resizeCanvas();
  }

  function resizeCanvas() {
    if (!canvas) return;
    var w = window.innerWidth || 1, h = window.innerHeight || 1;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    if (dpr < 1) dpr = 1;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    if (cctx) cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function sound(name, arg) {
    if (!RZ.audio || typeof RZ.audio.enabled !== 'function' || !RZ.audio.enabled()) return;
    var fn = RZ.audio[name];
    if (typeof fn !== 'function') return;
    try { fn(arg); } catch (e) { /* ок */ }
  }

  function pickEffect() {
    if (!bag.length) {
      bag = [0, 1, 2, 3, 4, 5];
      for (var i = bag.length - 1; i > 0; i--) {
        var j = (Math.random() * (i + 1)) | 0;
        var tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
      }
      if (lastEff >= 0 && bag[bag.length - 1] === lastEff) {
        var t = bag[bag.length - 1]; bag[bag.length - 1] = bag[0]; bag[0] = t;
      }
    }
    var ix = bag.pop();
    if (ix === lastEff && bag.length) {
      var alt = bag.pop();
      bag.push(ix);
      ix = alt;
    }
    lastEff = ix;
    return ix;
  }

  function makeBars() {
    if (!canvas || !cctx) return;
    canvas.style.display = 'block';
    var W = window.innerWidth || 1, H = window.innerHeight || 1;
    cctx.clearRect(0, 0, W, H);
    cctx.save();
    cctx.globalCompositeOperation = 'difference';
    for (var i = 0; i < 8; i++) {
      cctx.fillStyle = i % 2 ? '#ffffff' : '#000000';
      cctx.fillRect(rand(-W * 0.2, W * 0.2), rand(0, H), W * rand(0.6, 1.4), rand(3, 18));
    }
    cctx.restore();
  }

  function makeRain() {
    if (!canvas || !cctx) return;
    canvas.style.display = 'block';
    var W = window.innerWidth || 1;
    var count = RZ.small ? 12 : 18;
    sprites.length = 0;
    for (var i = 0; i < count; i++) {
      sprites.push({
        x: rand(0, W),
        y: rand(-H0(), -10),
        vx: rand(-40, 40),
        vy: rand(120, 320),
        size: rand(6, 13),
        color: RZ.BRIGHT[(Math.random() * RZ.BRIGHT.length) | 0],
        cat: Math.random() < 0.5
      });
    }
    rainT = 1;
  }

  function H0() { return window.innerHeight || 600; }

  function drawRain(dt) {
    if (!cctx || !canvas) return;
    var W = window.innerWidth || 1, H = window.innerHeight || 1;
    cctx.clearRect(0, 0, W, H);
    for (var i = sprites.length - 1; i >= 0; i--) {
      var s = sprites[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y > H + 20) { sprites.splice(i, 1); continue; }
      cctx.fillStyle = s.color;
      if (s.cat) {
        var u = Math.max(2, Math.round(s.size / 4));
        cctx.fillRect(s.x, s.y, u * 2, u);
        cctx.fillRect(s.x, s.y - u, u, u);
        cctx.fillRect(s.x + u, s.y - u, u, u);
        cctx.fillRect(s.x - u, s.y + u, u, u);
        cctx.fillRect(s.x + u * 2, s.y + u, u, u);
      } else {
        cctx.fillRect(s.x, s.y, s.size, s.size);
      }
    }
  }

  function effect(idx) {
    if (!active) return;
    var html = document.documentElement;
    var W = window.innerWidth || 1, H = window.innerHeight || 1;
    if (idx === 0) {
      if (RZ.small || RZ.reduced) {
        html.classList.add('rzch-hue');
        window.clearTimeout(hueTimer);
        hueTimer = window.setTimeout(function () { html.classList.remove('rzch-hue'); }, 300);
      } else {
        html.classList.add('rzch-invert');
        window.clearTimeout(invertTimer);
        invertTimer = window.setTimeout(function () { html.classList.remove('rzch-invert'); }, 500);
      }
      sound('noiseBurst', 0.12);
    } else if (idx === 1) {
      makeBars();
      window.setTimeout(function () { if (cctx && !rainT) { cctx.clearRect(0, 0, window.innerWidth || 1, window.innerHeight || 1); if (canvas) canvas.style.display = 'none'; } }, 260);
      sound('whoosh', 1.3);
    } else if (idx === 2) {
      makeRain();
      sound('sparkle');
    } else if (idx === 3) {
      if (typeof RZ.confettiBurst === 'function') {
        try { RZ.confettiBurst(60, rand(W * 0.15, W * 0.85), rand(H * 0.2, H * 0.7)); } catch (e) {}
      }
      sound('sparkle');
    } else if (idx === 4) {
      if (typeof RZ.shakeScreen === 'function') { try { RZ.shakeScreen(); } catch (e2) {} }
      phase = (phase + 1) % 3;
      if (phase === 0) sound(RZ.small ? 'explosion' : 'boom', RZ.small ? 0.5 : undefined);
      else if (phase === 1) sound('thump', 0.8);
      else sound('explosion', RZ.small ? 0.5 : 0.6);
    } else if (idx === 5) {
      if (typeof RZ.toast === 'function') {
        try { RZ.toast(TOASTS[(Math.random() * TOASTS.length) | 0]); } catch (e3) {}
      }
      sound('growl', 0.6);
    }
  }

  function frame(now) {
    rafId = 0;
    if (!active) return;
    var elapsed = now - t0;
    if (elapsed >= DUR) { finish(); return; }
    var p = Math.max(0, Math.min(1, elapsed / DUR));
    barFill.style.width = Math.round(p * 100) + '%';
    barText.textContent = 'ПЕРЕЗАГРУЗКА РЕАЛЬНОСТИ: ' + Math.round(p * 100) + '%';
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;
    if (rainT > 0) {
      rainT -= dt;
      drawRain(dt);
      if (rainT <= 0) {
        sprites.length = 0;
        if (canvas) canvas.style.display = 'none';
      }
    }
    if (window.requestAnimationFrame) rafId = window.requestAnimationFrame(frame);
    else rafId = window.setTimeout(function () { frame(Date.now()); }, 33);
  }

  function start() {
    if (active) return;
    active = true;
    t0 = (window.performance && window.performance.now) ? window.performance.now() : Date.now();
    lastT = 0;
    bag = [];
    lastEff = -1;
    phase = 0;
    if (RZ.reduced) {
      bar.style.display = 'block';
      barFill.style.width = '0%';
      barText.textContent = 'ПЕРЕЗАГРУЗКА РЕАЛЬНОСТИ: 0%';
      var step = 0;
      stepTimer = window.setInterval(function () {
        step++;
        var msg = TOASTS[step % TOASTS.length];
        if (typeof RZ.toast === 'function') { try { RZ.toast(msg); } catch (e) {} }
        sound(step % 2 ? 'ding' : 'sparkle');
      }, STEP);
      endTimer = window.setTimeout(function () {
        finish();
      }, 4000);
      return;
    }
    ensureCanvas();
    bar.style.display = 'block';
    barFill.style.width = '0%';
    barText.textContent = 'ПЕРЕЗАГРУЗКА РЕАЛЬНОСТИ: 0%';
    sound('whoosh', 1.5);
    effect(pickEffect());
    stepTimer = window.setInterval(function () { effect(pickEffect()); }, STEP);
    if (window.requestAnimationFrame) {
      lastT = 0;
      rafId = window.requestAnimationFrame(frame);
    }
    endTimer = window.setTimeout(finish, DUR);
  }

  function finish() {
    if (!active) return;
    active = false;
    window.clearInterval(stepTimer);
    window.clearTimeout(endTimer);
    window.clearTimeout(invertTimer);
    window.clearTimeout(hueTimer);
    if (rafId) {
      if (window.cancelAnimationFrame) window.cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      rafId = 0;
    }
    var html = document.documentElement;
    html.classList.remove('rzch-invert');
    html.classList.remove('rzch-hue');
    bar.style.display = 'none';
    sprites.length = 0;
    rainT = 0;
    if (cctx) {
      try { cctx.clearRect(0, 0, window.innerWidth || 1, window.innerHeight || 1); } catch (e) {}
    }
    if (canvas) canvas.style.display = 'none';
    if (RZ.reduced) {
      if (typeof RZ.toast === 'function') { try { RZ.toast('ХАОС ЗАВЕРШЁН. ТЫ ВЫЖИЛ, БЛЯТЬ.'); } catch (e2) {} }
      sound('ding');
      return;
    }
    var W = typeof RZ.W === 'number' && RZ.W > 0 ? RZ.W : (window.innerWidth || 1);
    var H = typeof RZ.H === 'number' && RZ.H > 0 ? RZ.H : (window.innerHeight || 1);
    if (typeof RZ.confettiBurst === 'function') { try { RZ.confettiBurst(160, W / 2, H * 0.35); } catch (e3) {} }
    sound('explosion', 1);
    if (typeof RZ.toast === 'function') { try { RZ.toast('ХАОС ЗАВЕРШЁН. ТЫ ВЫЖИЛ, БЛЯТЬ.'); } catch (e4) {} }
  }

  function inField(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    var tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    return !!el.closest && !!el.closest('input, textarea, select, [contenteditable]');
  }

  var footBig = document.querySelector('.foot__big');
  if (footBig) {
    footBig.addEventListener('dblclick', function (e) {
      if (e && e.preventDefault) e.preventDefault();
      start();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (!e || e.isComposing) return;
    if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (!k || k.toLowerCase() !== 'x') return;
    if (inField(e.target) || inField(document.activeElement)) return;
    start();
  }, { passive: true });

  window.addEventListener('resize', function () { if (canvas) resizeCanvas(); }, { passive: true });
})();
