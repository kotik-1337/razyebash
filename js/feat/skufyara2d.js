/* RZ feat: 2D-СКУФЯРА — интерактивный пиксельный Петрович на canvas.
   Клик по голове/бутылке — отрыжка (RZ.audio.burp), по пузу/ниже — пердёж (RZ.audio.fart).
   Спрайт строится процедурно из RZ.petrovichModel (фронтальная проекция вокселей). */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;
  var cv = document.getElementById('skufyara2d');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  var W = 800, H = 460;
  cv.width = W;
  cv.height = H;
  var model = RZ.petrovichModel;
  if (!model || !model.layers) return;
  var layers = model.layers, pal = model.palette || {};
  var GW = layers[0][0].length;
  var GH = layers.length;
  var GD = layers[0].length;

  /* ---------- спрайт: фронтальная проекция (самый ближний воксель) ---------- */
  var sprite = document.createElement('canvas');
  sprite.width = GW;
  sprite.height = GH;
  var sctx = sprite.getContext('2d');
  var tipX = 0, tipY = 0;
  (function buildSprite() {
    for (var y = 0; y < GH; y++) {
      var layer = layers[y];
      for (var x = 0; x < GW; x++) {
        var ch = '.';
        for (var z = GD - 1; z >= 0; z--) {
          var c = layer[z].charAt(x);
          if (c !== '.' && c !== ' ') { ch = c; break; }
        }
        if (ch !== '.' && pal[ch]) {
          sctx.fillStyle = pal[ch];
          sctx.fillRect(x, GH - 1 - y, 1, 1);
          if (ch === 'E' && x > tipX) { tipX = x; tipY = GH - 1 - y; }
        }
      }
    }
  })();

  var SC = 8;
  var FIG_W = GW * SC, FIG_H = GH * SC;
  var CX = 425;
  var BASE_Y = 436;
  var OX = Math.round(CX - FIG_W / 2);
  var OY = BASE_Y - FIG_H;

  function modelToCanvas(mx, my) {
    return { x: OX + (GW / 2 + mx + 0.5) * SC, y: OY + (GH - 1 - my + 0.5) * SC };
  }

  /* ---------- фон ---------- */
  var bg = document.createElement('canvas');
  bg.width = W; bg.height = H;
  var bctx = bg.getContext('2d');

  function buildBg() {
    var g = bctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1a1024');
    g.addColorStop(0.62, '#221326');
    g.addColorStop(1, '#120d18');
    bctx.fillStyle = g;
    bctx.fillRect(0, 0, W, H);

    // обои в полоску
    bctx.globalAlpha = 0.12;
    for (var x = 0; x < W; x += 34) {
      bctx.fillStyle = x % 68 === 0 ? '#ff5b1a' : '#c9ff36';
      bctx.fillRect(x, 0, 12, 388);
    }
    bctx.globalAlpha = 1;

    // пол
    bctx.fillStyle = '#17101b';
    bctx.fillRect(0, 388, W, H - 388);
    bctx.fillStyle = '#2c1d2a';
    for (var fx = 0; fx < W; fx += 64) bctx.fillRect(fx + 4, 388, 30, 3);
    bctx.fillStyle = 'rgba(255,145,26,.18)';
    bctx.beginPath();
    bctx.ellipse(CX, 448, 190, 24, 0, 0, Math.PI * 2);
    bctx.fill();

    // неоновые вывески
    bctx.save();
    bctx.font = '28px Pixel5x7, "Sofia Sans", monospace';
    bctx.textBaseline = 'top';
    bctx.shadowColor = '#ff5b1a';
    bctx.shadowBlur = 18;
    bctx.fillStyle = '#ffc857';
    bctx.fillText('ПИВО', 38, 40);
    bctx.shadowColor = '#ff3d9a';
    bctx.fillStyle = '#ff6b9d';
    bctx.fillText('СКУФ', 58, 86);
    bctx.restore();

    // объявление на стене
    bctx.save();
    bctx.translate(640, 56);
    bctx.rotate(0.05);
    bctx.fillStyle = '#f5efe2';
    bctx.fillRect(-70, -6, 150, 74);
    bctx.fillStyle = '#0d0b12';
    bctx.font = '15px Pixel5x7, "Sofia Sans", monospace';
    bctx.textBaseline = 'top';
    bctx.fillText('ПЕТРОВИЧ', -56, 5);
    bctx.fillStyle = '#1d2bd6';
    bctx.font = '12px Pixel5x7, "Sofia Sans", monospace';
    bctx.fillText('НЕ ШУМЕТЬ!', -52, 26);
    bctx.fillStyle = '#ff5b1a';
    bctx.fillRect(-56, 46, 96, 5);
    bctx.restore();

    // подсказки зон
    bctx.save();
    bctx.font = '13px Pixel5x7, "Sofia Sans", monospace';
    bctx.fillStyle = 'rgba(201,255,54,.75)';
    bctx.fillText('ГОЛОВА / БУТЫЛКА', 22, 300);
    bctx.fillText('= ОТРЫЖКА', 22, 320);
    bctx.fillStyle = 'rgba(255,107,157,.8)';
    bctx.fillText('ПУЗО / НИЖЕ', 22, 350);
    bctx.fillText('= ПЕРДЕЖ', 22, 370);
    bctx.restore();

    // пыль/точки
    bctx.fillStyle = 'rgba(245,239,226,.18)';
    for (var i = 0; i < 40; i++) {
      var px = (i * 197 + 31) % W, py = (i * 83 + 17) % (H - 40);
      bctx.fillRect(px, py, 2, 2);
    }
  }
  buildBg();
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(function () { buildBg(); draw(nowMs()); });
  }

  /* ---------- частицы и состояния ---------- */
  var smoke = [];
  var puffs = [];
  var bubbles = [];
  var hoverZone = null;
  var hoverPos = null;
  var lastPtr = { x: 0, y: 0 };
  var state = { burpT: -9999, fartT: -9999, wobbleT: -9999, emotion: '', until: 0 };
  var raf = 0, active = false, lastFrame = 0, smokeAcc = 0;
  var statusEl = document.getElementById('skuf2dStatus');
  var burpBtn = document.getElementById('skufBurpBtn');
  var fartBtn = document.getElementById('skufFartBtn');

  var BURP_TEXTS = ['БУЭ-Э-Э! ОТРЫЖКА!', 'О-О-О-ТРЫЖКА!', 'РЫ-Ы-Ы-Г!', 'БУЭ-Э-Э-Э-Р-П!'];
  var FART_TEXTS = ['ПУК-ПУК-ПРРРТ!', 'ПЕРДЕЖ!', 'П-Р-Р-Р-Р-Т!', 'ПУК! ОЙ, ПРОСТИ, БЛЯТЬ.'];
  var burpN = 0, fartN = 0;

  function nowMs() { return (window.performance && performance.now) ? performance.now() : new Date().getTime(); }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function spawnSmoke(now, dt) {
    smokeAcc += dt;
    while (smokeAcc > 0.22) {
      smokeAcc -= 0.22;
      var p = modelToCanvas(tipX - GW / 2 + 0.5, GH - 1 - tipY);
      smoke.push({
        x: p.x + (Math.random() - 0.5) * 4,
        y: p.y + (Math.random() - 0.5) * 4,
        vx: 8 + Math.random() * 12,
        vy: -16 - Math.random() * 14,
        life: 0,
        max: 1.3 + Math.random() * 0.9,
        size: 2 + Math.random() * 3
      });
    }
  }

  function spawnBurp(now) {
    state.burpT = now;
    state.wobbleT = now;
    state.emotion = 'burp';
    state.until = now + 900;
    var txt = BURP_TEXTS[burpN++ % BURP_TEXTS.length];
    bubbles.push({ text: txt, until: now + 1100, color: '#c9ff36', accent: '#ff5b1a' });
    if (bubbles.length > 3) bubbles.shift();
    var mouth = modelToCanvas(1, 36.5);
    for (var i = 0; i < 18; i++) {
      var ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.7;
      var sp = 40 + Math.random() * 120;
      puffs.push({
        x: mouth.x + (Math.random() - 0.5) * 8,
        y: mouth.y + (Math.random() - 0.5) * 4,
        vx: Math.cos(ang) * sp + 20,
        vy: Math.sin(ang) * sp - 20,
        life: 0, max: 0.6 + Math.random() * 0.5,
        size: 3 + Math.random() * 5,
        color: Math.random() < 0.5 ? '#c9ff36' : '#f5efe2'
      });
    }
    setStatus('Петрович отрыгнул: «' + txt + '»');
    RZ.audio.ensure();
    RZ.audio.burp();
    if (RZ.shakeScreen && !RZ.reduced) RZ.shakeScreen();
    touch();
  }

  function spawnFart(now) {
    state.fartT = now;
    state.wobbleT = now;
    state.emotion = 'fart';
    state.until = now + 900;
    var txt = FART_TEXTS[fartN++ % FART_TEXTS.length];
    bubbles.push({ text: txt, until: now + 1200, color: '#ff6b9d', accent: '#c9ff36' });
    if (bubbles.length > 3) bubbles.shift();
    var butt = modelToCanvas(4.5, 16.5);
    for (var i = 0; i < 26; i++) {
      var side = Math.random() < 0.5 ? -1 : 1;
      puffs.push({
        x: butt.x + (Math.random() - 0.5) * 16,
        y: butt.y + (Math.random() - 0.5) * 18,
        vx: side * (14 + Math.random() * 70),
        vy: 10 + Math.random() * 55,
        life: 0, max: 0.8 + Math.random() * 0.8,
        size: 4 + Math.random() * 7,
        color: Math.random() < 0.55 ? '#9be564' : (Math.random() < 0.5 ? '#c9ff36' : '#b08a3e')
      });
    }
    setStatus('Петрович перднул: «' + txt + '»');
    RZ.audio.ensure();
    RZ.audio.fart();
    if (RZ.shakeScreen && !RZ.reduced) RZ.shakeScreen();
    touch();
  }

  /* ---------- отрисовка ---------- */
  function drawBubble(b) {
    if (!b.text) return;
    ctx.save();
    ctx.font = '15px Pixel5x7, "Sofia Sans", monospace';
    ctx.textBaseline = 'top';
    var tw = Math.ceil(ctx.measureText(b.text).width);
    var bw = tw + 26, bh = 34;
    var bx = 26, by = 56;
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(bx + 4, by + 4, bw, bh);
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#0d0b12';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
    ctx.fillStyle = b.color || '#c9ff36';
    ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = '#0d0b12';
    ctx.fillText(b.text, bx + 13, by + 11);
    ctx.fillStyle = b.accent || '#ff5b1a';
    ctx.beginPath();
    ctx.moveTo(bx + 20, by + bh);
    ctx.lineTo(bx + 38, by + bh);
    ctx.lineTo(bx + 26, by + bh + 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function draw(now) {
    var t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bg, 0, 0);

    // анимация тела
    var sinceBurp = (now - state.burpT) / 1000;
    var sinceFart = (now - state.fartT) / 1000;
    var jolt = 0, squash = 0;
    if (sinceBurp >= 0 && sinceBurp < 0.8) {
      jolt = Math.sin(sinceBurp * 34) * Math.exp(-sinceBurp * 5) * 5;
      squash = Math.sin(sinceBurp * 22) * Math.exp(-sinceBurp * 4) * 0.022;
    }
    if (sinceFart >= 0 && sinceFart < 0.8) {
      jolt += Math.sin(sinceFart * 45) * Math.exp(-sinceFart * 5) * 3;
      squash += Math.sin(sinceFart * 30) * Math.exp(-sinceFart * 4) * 0.03;
    }
    var bob = Math.sin(t * 1.6) * 1.8;
    var sway = Math.sin(t * 0.7) * 0.006;

    // тень
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#05040a';
    ctx.beginPath();
    ctx.ellipse(CX, BASE_Y - 4, FIG_W * 0.46, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(CX, BASE_Y + bob + jolt);
    ctx.rotate(sway);
    ctx.scale(1 + squash, 1 - squash * 0.8);
    ctx.drawImage(sprite, 0, 0, GW, GH, -FIG_W / 2, -FIG_H, FIG_W, FIG_H);
    ctx.restore();

    // дым сигареты
    for (var i = 0; i < smoke.length; i++) {
      var s = smoke[i];
      s.x += s.vx * 0.016;
      s.y += s.vy * 0.016;
      s.vx += 3 * 0.016;
      s.life += 0.016;
      var a = Math.max(0, 1 - s.life / s.max);
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = '#cfd6e6';
      ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.round(s.size), Math.round(s.size));
    }
    ctx.globalAlpha = 1;

    // клубы отрыжки/пердежа
    for (var j = puffs.length - 1; j >= 0; j--) {
      var p = puffs[j];
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      p.vx *= 0.985;
      p.vy += (p.vy < 0 ? 28 : 18) * 0.016;
      p.life += 0.016;
      var al = Math.max(0, 1 - p.life / p.max);
      if (al <= 0) { puffs.splice(j, 1); continue; }
      ctx.globalAlpha = al * 0.82;
      ctx.fillStyle = p.color;
      var sz = Math.max(1, Math.round(p.size * (0.7 + p.life / p.max * 0.8)));
      ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
    }
    ctx.globalAlpha = 1;

    // подпись-подсказка при наведении
    if (hoverZone && hoverPos) {
      ctx.save();
      ctx.font = '14px Pixel5x7, "Sofia Sans", monospace';
      var lbl = hoverZone === 'burp' ? 'ОТРЫЖКА!' : 'ПЕРДЕЖ!';
      var lw = Math.ceil(ctx.measureText(lbl).width) + 16;
      var lx = Math.min(W - lw - 6, hoverPos.x + 16);
      var ly = Math.max(6, hoverPos.y - 30);
      ctx.fillStyle = hoverZone === 'burp' ? '#c9ff36' : '#ff6b9d';
      ctx.fillRect(lx, ly, lw, 24);
      ctx.fillStyle = '#0d0b12';
      ctx.fillRect(lx - 2, ly - 2, lw + 4, 2);
      ctx.fillRect(lx - 2, ly + 24, lw + 4, 2);
      ctx.fillRect(lx - 2, ly - 2, 2, 28);
      ctx.fillRect(lx + lw, ly - 2, 2, 28);
      ctx.fillText(lbl, lx + 8, ly + 6);
      ctx.restore();
    }

    // облачка с репликами
    for (var b = bubbles.length - 1; b >= 0; b--) {
      if (now > bubbles[b].until) { bubbles.splice(b, 1); continue; }
      drawBubble(bubbles[b]);
    }

    // подпись внизу
    ctx.save();
    ctx.font = '12px Pixel5x7, "Sofia Sans", monospace';
    ctx.fillStyle = 'rgba(245,239,226,.55)';
    ctx.fillText('СКУФЯРА-3000 / КЛИК ПО ФИГУРЕ ИЛИ КНОПКИ НИЖЕ', 24, H - 22);
    ctx.restore();
  }

  function tick(now) {
    raf = 0;
    if (!active || document.hidden) { lastFrame = 0; return; }
    var d = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;
    spawnSmoke(now, d);
    draw(now);
    raf = window.requestAnimationFrame(tick);
  }
  function touch() {
    if (RZ.reduced) { draw(nowMs()); return; }
    if (!active || document.hidden || raf) return;
    lastFrame = 0;
    raf = window.requestAnimationFrame(tick);
  }

  /* ---------- попадания и клики ---------- */
  function canvasXY(e) {
    var r = cv.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (W / r.width),
      y: (e.clientY - r.top) * (H / r.height)
    };
  }
  function zoneAt(cx, cy) {
    var mx = (cx - OX) / SC - GW / 2;
    var my = (GH - 1) - ((cy - OY) / SC);
    if (my > 45.8 || my < -1.5 || mx < -16 || mx > 16) return null;
    if (my >= 35.5) return 'burp';
    if (mx >= 8.4 && my >= 10 && my <= 31) return 'burp'; // бутылка и рука с ней
    return 'fart';
  }
  cv.addEventListener('pointermove', function (e) {
    var p = canvasXY(e);
    lastPtr = p;
    hoverPos = { x: p.x, y: p.y };
    hoverZone = zoneAt(p.x, p.y);
    cv.style.cursor = hoverZone ? 'pointer' : 'default';
    if (RZ.reduced) draw(nowMs());
  });
  cv.addEventListener('pointerleave', function () {
    hoverZone = null; hoverPos = null;
    cv.style.cursor = 'default';
    if (RZ.reduced) draw(nowMs());
  });
  cv.addEventListener('pointerdown', function (e) {
    var p = canvasXY(e);
    lastPtr = p;
    var z = zoneAt(p.x, p.y);
    if (z === 'burp') spawnBurp(nowMs());
    else if (z === 'fart') spawnFart(nowMs());
    else {
      bubbles.push({ text: 'ТЫКАЙ В ПЕТРОВИЧА, А НЕ В СТЕНУ, БЛЯТЬ!', until: nowMs() + 1100, color: '#ffc857', accent: '#ff6b9d' });
      if (bubbles.length > 3) bubbles.shift();
      setStatus('Мимо, блять. Петрович стоит в центре: голова/бутылка — отрыжка, пузо/ниже — пердеж.');
      if (RZ.reduced) draw(nowMs());
    }
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  cv.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { spawnBurp(nowMs()); e.preventDefault(); }
    else if (e.key === ' ') { spawnFart(nowMs()); e.preventDefault(); }
  });
  if (burpBtn) burpBtn.addEventListener('click', function () { spawnBurp(nowMs()); });
  if (fartBtn) fartBtn.addEventListener('click', function () { spawnFart(nowMs()); });

  /* ---------- запуск ---------- */
  draw(nowMs());
  if (!RZ.reduced) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        active = en[0].isIntersecting;
        if (active) touch(); else { if (raf) { window.cancelAnimationFrame(raf); raf = 0; } }
      }, { threshold: 0.03 });
      io.observe(cv);
    } else {
      active = true;
      touch();
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { if (active && !RZ.reduced) touch(); }
  });
  window.addEventListener('pagehide', function () { if (raf) window.cancelAnimationFrame(raf); });
})();
