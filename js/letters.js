/* RZ.letters: разбор заголовка на буквы, сэмплирование в пиксели и разлёт */
(function () {
  'use strict';
  var RZ = window.RZ;
  /* ---------- разбор заголовка на буквы ---------- */
  var lines = Array.prototype.slice.call(document.querySelectorAll('[data-line]'));
  var letters = [];
  var counterEl = document.getElementById('destroyedCount');
  var destroyed = 0;
  try {
    var saved = window.sessionStorage.getItem('razebash_destroyed');
    if (saved && /^\d+$/.test(saved) && Number(saved) < 100000) destroyed = Number(saved);
  } catch (e) { /* хранилище может быть недоступно */ }
  counterEl.textContent = String(destroyed);

  function splitLines() {
    lines.forEach(function (line) {
      var text = line.textContent;
      var color = window.getComputedStyle(line).color;
      line.textContent = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        if (ch === ' ' || ch === '\n' || ch === '\t') {
          line.appendChild(document.createTextNode(' '));
          continue;
        }
        var s = document.createElement('span');
        s.className = 'letter';
        s.textContent = ch;
        line.appendChild(s);
        letters.push({ el: s, ch: ch, color: color, pts: null, stepBase: 4, dead: false, timer: 0 });
      }
    });
  }
  splitLines();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { invalidateCache(); });
  }

  /* ---------- сэмплирование буквы в пиксели ---------- */
  var sampler = document.createElement('canvas');
  var sctx = sampler.getContext('2d', { willReadFrequently: true });

  function sampleLetter(item) {
    var r = item.el.getBoundingClientRect();
    var cs = window.getComputedStyle(item.el);
    var F = parseFloat(cs.fontSize) || 48;
    var weight = cs.fontWeight || '900';
    var family = cs.fontFamily || '"Sofia Sans Extra Condensed", Impact, sans-serif';
    var cw = Math.max(4, Math.ceil(r.width));
    var chH = Math.ceil(F * 1.5);
    sampler.width = cw;
    sampler.height = chH;
    sctx.clearRect(0, 0, cw, chH);
    sctx.font = weight + ' ' + F + 'px ' + family;
    sctx.textBaseline = 'alphabetic';
    sctx.fillStyle = '#fff';
    sctx.fillText(item.ch, 0, Math.round(F * 1.12));

    var data;
    try {
      data = sctx.getImageData(0, 0, cw, chH).data;
    } catch (e) {
      item.pts = [];
      return;
    }
    var step = RZ.small ? 5 : 4;
    var raw = [];
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    var x, y, idx;
    for (y = 0; y < chH; y += step) {
      for (x = 0; x < cw; x += step) {
        idx = (y * cw + x) * 4;
        if (data[idx + 3] > 140) {
          raw.push(x, y);
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    var total = raw.length / 2;
    var pts = [];
    if (total > 0) {
      var cap = RZ.small ? 200 : 420;
      var stride = Math.max(1, Math.ceil(total / cap));
      var inkH = maxY - minY + step;
      var inkW = maxX - minX + step;
      var offY = (r.height - inkH) / 2;
      var offX = (r.width - inkW) / 2;
      for (var i = 0; i < total; i += stride) {
        var px = raw[i * 2];
        var py = raw[i * 2 + 1];
        pts.push(px - minX + offX, py - minY + offY);
      }
    }
    item.pts = pts;
    item.stepBase = step;
  }

  function invalidateCache() {
    letters.forEach(function (item) { item.pts = null; });
  }

  /* ---------- разъёб буквы ---------- */
  function flashLetter(el) {
    el.classList.add('is-flash');
    window.setTimeout(function () { el.classList.remove('is-flash'); }, 260);
  }

  function shatter(item, opts) {
    if (RZ.reduced) { flashLetter(item.el); return; }
    if (item.dead) return;
    var r = item.el.getBoundingClientRect();
    if (r.bottom < -30 || r.top > RZ.H + 30 || r.right < -30 || r.left > RZ.W + 30) return;
    if (!item.pts) sampleLetter(item);
    var pts = item.pts;
    if (!pts || !pts.length) return;

    var o = opts || {};
    var power = o.power || 1;
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var ox = (o.x !== undefined) ? o.x : cx;
    var oy = (o.y !== undefined) ? o.y : cy;
    var sizeBase = Math.max(2.5, item.stepBase * 1.15);
    var perLetterMax = o.maxPts || (RZ.small ? 90 : 170);
    var stride = Math.max(1, Math.ceil((pts.length / 2) / perLetterMax));

    for (var i = 0; i < pts.length; i += 2 * stride) {
      var x = r.left + pts[i];
      var y = r.top + pts[i + 1];
      var dx = x - ox;
      var dy = y - oy;
      var base = Math.atan2(dy, dx);
      var ang = base + (Math.random() - 0.5) * 1.7;
      var speed = (80 + Math.random() * 340) * power;
      var color = Math.random() < 0.82 ? item.color : RZ.ACCENTS[(Math.random() * RZ.ACCENTS.length) | 0];
      RZ.fx.addParticle(
        x, y,
        Math.cos(ang) * speed + (o.vx || 0) + (Math.random() - 0.5) * 140 * power,
        Math.sin(ang) * speed - (70 + Math.random() * 210) * power + (o.vy || 0),
        900,
        0.985,
        0.65 + Math.random() * 0.75,
        sizeBase * (0.7 + Math.random() * 0.9),
        color
      );
    }

    item.dead = true;
    item.el.classList.add('is-dead');
    destroyed += 1;
    counterEl.textContent = String(destroyed);
    try { window.sessionStorage.setItem('razebash_destroyed', String(destroyed)); } catch (e) { /* ок */ }
    RZ.audio.noiseBurst(0.11, Math.min(0.3, 0.09 * power));

    window.clearTimeout(item.timer);
    item.timer = window.setTimeout(function () {
      item.dead = false;
      item.el.classList.remove('is-dead');
      item.el.classList.add('is-back');
      window.setTimeout(function () { item.el.classList.remove('is-back'); }, 300);
    }, o.respawn || (750 + Math.random() * 450));

    RZ.fx.kick();
  }

  letters.forEach(function (item) {
    item.el.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'touch') return;
      shatter(item, { power: 0.85 });
    });
    item.el.addEventListener('pointerdown', function (e) {
      shatter(item, { power: 1.15 });
      if (e.pointerType === 'touch') e.preventDefault();
    });
    item.el.addEventListener('click', function () {
      shatter(item, { power: 1.1 });
    });
  });

  var boomBtn = document.getElementById('boomAll');
  boomBtn.addEventListener('click', function () {
    if (RZ.reduced) {
      letters.forEach(function (item) { shatter(item, {}); });
      RZ.toast('Анимация отключена в системе, поэтому буквы просто мигнули. Без обид: твоя система — твои правила, мы не влезаем.');
      return;
    }
    var ox = RZ.W / 2;
    var oy = Math.min(RZ.H * 0.42, 320);
    var any = false;
    letters.forEach(function (item) {
      if (item.dead) return;
      var r = item.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > RZ.H) return;
      shatter(item, { power: 1.45, x: ox, y: oy, respawn: 1100 + Math.random() * 500, maxPts: RZ.small ? 55 : 80 });
      any = true;
    });
    RZ.shakeScreen();
    RZ.audio.noiseBurst(0.35, 0.35);
    RZ.confettiBurst(70);
    RZ.bloodFlash(RZ.W * 0.35, RZ.H * 0.3);
    if (!any) RZ.toast('Буквы ещё собираются. Дай им секунду, блять.');
  });


  var rzResizeTimer = 0;
  window.addEventListener('resize', function () {
    window.clearTimeout(rzResizeTimer);
    rzResizeTimer = window.setTimeout(function () { invalidateCache(); }, 180);
  });
})();