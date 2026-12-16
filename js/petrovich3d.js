/* RZ petrovich3d: воксельный Петрович-Скуфяра на 2D-canvas, по аналогии с 3D-котом.
   Модель берётся из RZ.petrovichModel (petrovich-model.js): майка-алкашка, пузо, бутылка пиваса,
   сигарета в зубах и дымок. Клик без перетаскивания — отрыжка или пердёж (по зоне клика). */
(function () {
  'use strict';
  var RZ = window.RZ;
  var cv = document.getElementById('petr3d');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  var cw = 0, ch = 0, focal = 520;
  var CAMZ = 27;
  var rotY = -0.55, rotX = 0.16, velY = 0.32, velX = 0;
  var drag = false, dragMoved = false, lastX = 0, lastY = 0, downX = 0, downY = 0;
  var spinTotal = 0, spinTurns = -1;
  var active = false, raf = 0, last = 0;
  var spinCountEl = document.getElementById('petrSpinCount');
  var spinBtn = document.getElementById('spinPetr');
  var burpBtn = document.getElementById('petrBurpBtn');
  var fartBtn = document.getElementById('petrFartBtn');
  var sayEl = document.getElementById('petr3dSay');
  var sayT = 0;
  var DEFAULT_SAY = 'Петрович на связи. Крути давай, только пиво не разлей.';
  var clickTurn = 0;

  var BURP_SAYS = [
    'БУЭ-Э-Э-Э! ОТРЫЖКА! Пивасом и семечками, блять.',
    'УХ-Х-Х, хорошо пошло! Ещё бутылку — и я спою.',
    'ОТРЫЖКА! Петрович говорит: «не благодари, брат».',
    'Б-У-У-У-Э! Это не я, это желудок радуется.',
    'РЫ-Ы-Г! Звук такой, что кот из-под дивана не вылезет.'
  ];
  var FART_SAYS = [
    'ПУК-ПУК-ПРРРРТ! ПЕРДЕЖ! Соседи, привет!',
    'П-р-р-р-т! ОТРЫЖКА была разминкой, это — искусство.',
    'ПУК! Петрович извиняется. Хотя нет, не извиняется.',
    'Пр-р-р-р-р! Звук, достойный СИСТЕМЫ ПАЛА.',
    'П-у-к! Это был не я, это кот. Кот, не подставляй, блять!'
  ];
  var SPIN_SAYS = [
    'Ух, закружил, блять! Поставь, а то пиво разолью.',
    'Крути-крути, а за добавкой всё равно я пойду.',
    'Петрович — не вертолёт, но приятно, хули.',
    'Ещё оборот — и я расскажу тебе, где Петрович хранит заначку.',
    'Хорош, голова кружится, а пиво ещё нет!'
  ];
  var spinIdx = 0, burpIdx = 0, fartIdx = 0;

  function say(text) {
    if (!sayEl) return;
    sayEl.textContent = text;
    window.clearTimeout(sayT);
    sayT = window.setTimeout(function () { sayEl.textContent = DEFAULT_SAY; }, 2200);
  }

  function doBurp() {
    RZ.audio.ensure();
    RZ.audio.burp();
    say(BURP_SAYS[burpIdx++ % BURP_SAYS.length]);
    velY += (Math.random() < 0.5 ? -1 : 1) * 1.2;
    touch();
  }

  function doFart() {
    RZ.audio.ensure();
    RZ.audio.fart();
    say(FART_SAYS[fartIdx++ % FART_SAYS.length]);
    velY += (Math.random() < 0.5 ? -1 : 1) * 1.6;
    velX += (Math.random() - 0.5) * 1.2;
    touch();
  }

  var shadeCache = {};
  function shade(hex, s) {
    var key = hex + '|' + s;
    if (shadeCache[key]) return shadeCache[key];
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.round(((n >> 16) & 255) * s));
    var g = Math.min(255, Math.round(((n >> 8) & 255) * s));
    var b = Math.min(255, Math.round((n & 255) * s));
    return (shadeCache[key] = 'rgb(' + r + ',' + g + ',' + b + ')');
  }

  function buildVoxFromModel(model) {
    var out = {};
    if (!model || !model.layers || !model.palette) return out;
    var layers = model.layers, pal = model.palette;
    var D = layers.length ? layers[0].length : 0;
    var W = (D && layers[0][0]) ? layers[0][0].length : 0;
    var cx0 = Math.floor(W / 2), cz0 = Math.floor(D / 2);
    for (var y = 0; y < layers.length; y++) {
      var layer = layers[y];
      for (var z = 0; z < layer.length; z++) {
        var row = layer[z];
        for (var x = 0; x < row.length; x++) {
          var chv = row.charAt(x);
          if (chv === '.' || chv === ' ') continue;
          var col = pal[chv];
          if (!col) continue;
          out[(x - cx0) + ',' + y + ',' + (z - cz0)] = col;
        }
      }
    }
    return out;
  }

  var VOX = buildVoxFromModel(RZ.petrovichModel);
  var FACES_DEF = [
    { n: [0, 1, 0], s: 1.15, c: [[-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
    { n: [0, -1, 0], s: 0.55, c: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, -0.5, -0.5]] },
    { n: [0, 0, 1], s: 1.0, c: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
    { n: [0, 0, -1], s: 0.8, c: [[-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, -0.5, -0.5]] },
    { n: [1, 0, 0], s: 0.86, c: [[0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5]] },
    { n: [-1, 0, 0], s: 0.86, c: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] }
  ];
  var FACE = [];
  (function () {
    var keys = Object.keys(VOX);
    if (!keys.length) return;
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, minZ = 1e9, maxZ = -1e9;
    for (var kk = 0; kk < keys.length; kk++) {
      var q = keys[kk].split(',');
      var xq = +q[0], yq = +q[1], zq = +q[2];
      if (xq < minX) minX = xq;
      if (xq > maxX) maxX = xq;
      if (yq < minY) minY = yq;
      if (yq > maxY) maxY = yq;
      if (zq < minZ) minZ = zq;
      if (zq > maxZ) maxZ = zq;
    }
    var cenX = (minX + maxX) / 2, cenY = (minY + maxY) / 2, cenZ = (minZ + maxZ) / 2;
    var sc = 11 / (maxY - minY + 1);
    for (var k = 0; k < keys.length; k++) {
      var p = keys[k].split(',');
      var x = +p[0], y = +p[1], z = +p[2];
      var color = VOX[keys[k]];
      for (var i = 0; i < 6; i++) {
        var f = FACES_DEF[i];
        if (VOX[(x + f.n[0]) + ',' + (y + f.n[1]) + ',' + (z + f.n[2])]) continue;
        var face = { ni: i, col: shade(color, f.s), p: [] };
        for (var j = 0; j < 4; j++) {
          face.p.push((x - cenX + f.c[j][0]) * sc, (y - cenY + f.c[j][1]) * sc, (z - cenZ + f.c[j][2]) * sc);
        }
        FACE.push(face);
      }
    }
    RZ.petrovichStats = {
      faces: FACE.length,
      voxels: keys.length,
      w: maxX - minX + 1, h: maxY - minY + 1, d: maxZ - minZ + 1,
      scale: sc
    };
  })();

  var dz = new Float32Array(FACE.length);
  var dp = new Float32Array(FACE.length * 8);
  var dcol = new Array(FACE.length);
  var dord = [];
  var rn = new Float32Array(6);

  function render() {
    if (!cw || !ch || !FACE.length) return;
    ctx.clearRect(0, 0, cw, ch);
    var cy = Math.cos(rotY), sy = Math.sin(rotY);
    var cx = Math.cos(rotX), sx = Math.sin(rotX);
    for (var qn = 0; qn < 6; qn++) {
      var nf = FACES_DEF[qn].n;
      rn[qn] = nf[1] * sx + (-nf[0] * sy + nf[2] * cy) * cx;
    }
    var n = 0;
    for (var i = 0; i < FACE.length; i++) {
      var f = FACE[i];
      if (rn[f.ni] <= 0.04) continue;
      var p = f.p;
      var base = n * 8;
      var zsum = 0;
      for (var j = 0; j < 4; j++) {
        var px = p[j * 3], py = p[j * 3 + 1], pz = p[j * 3 + 2];
        var x1 = px * cy + pz * sy;
        var z1 = -px * sy + pz * cy;
        var y2 = py * cx - z1 * sx;
        var z2 = py * sx + z1 * cx;
        var s = focal / (CAMZ - z2);
        dp[base + j * 2] = cw * 0.5 + x1 * s;
        dp[base + j * 2 + 1] = ch * 0.53 - y2 * s;
        zsum += z2;
      }
      dz[n] = zsum * 0.25;
      dcol[n] = f.col;
      dord[n] = n;
      n++;
    }
    dord.length = n;
    dord.sort(function (a, b) { return dz[a] - dz[b]; });
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    var lastCol = '';
    for (var m = 0; m < n; m++) {
      var id = dord[m];
      var g = id * 8;
      var c = dcol[id];
      if (c !== lastCol) { ctx.fillStyle = c; ctx.strokeStyle = c; lastCol = c; }
      ctx.beginPath();
      ctx.moveTo(dp[g], dp[g + 1]);
      ctx.lineTo(dp[g + 2], dp[g + 3]);
      ctx.lineTo(dp[g + 4], dp[g + 5]);
      ctx.lineTo(dp[g + 6], dp[g + 7]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function resize() {
    var r = cv.getBoundingClientRect();
    var w = Math.max(200, Math.round(r.width));
    var h = Math.max(180, Math.round(r.height));
    var dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cw = w;
    ch = h;
    focal = Math.min(ch * 1.9, cw * 1.5);
    render();
  }

  function updateTurns() {
    var turns = Math.floor(spinTotal / 6.283185307179586);
    if (turns !== spinTurns) {
      spinTurns = turns;
      if (spinCountEl) spinCountEl.textContent = String(turns);
    }
  }

  function tick(t) {
    raf = 0;
    if (!active || document.hidden) { last = 0; return; }
    if (last && t - last < 30) { raf = window.requestAnimationFrame(tick); return; }
    var dt = last ? (t - last) / 1000 : 0.016;
    if (dt > 0.07) dt = 0.07;
    last = t;
    if (!drag) {
      velY += (0.32 - velY) * Math.min(1, dt * 1.5);
      velX *= 0.94;
      rotY += velY * dt;
      rotX = Math.max(-0.9, Math.min(1.0, rotX + velX * dt));
      spinTotal += Math.abs(velY) * dt;
      if (Math.abs(velY) > 5 && Math.random() < dt * 8) RZ.audio.whoosh(Math.min(1.5, Math.abs(velY) / 10));
      updateTurns();
    }
    render();
    raf = window.requestAnimationFrame(tick);
  }

  function touch() {
    if (!active || RZ.reduced || document.hidden || raf) return;
    last = 0;
    raf = window.requestAnimationFrame(tick);
  }
  function stop() {
    if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
  }

  cv.addEventListener('pointerdown', function (e) {
    drag = true;
    dragMoved = false;
    lastX = downX = e.clientX;
    lastY = downY = e.clientY;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ок */ }
    cv.classList.add('is-grabbed');
    RZ.audio.ensure();
    RZ.audio.click();
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - lastX;
    var dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) dragMoved = true;
    rotY += dx * 0.011;
    rotX = Math.max(-0.9, Math.min(1.0, rotX + dy * 0.008));
    velY = dx * 0.4;
    velX = dy * 0.25;
    spinTotal += Math.abs(dx) * 0.011;
    updateTurns();
    if (RZ.reduced) render(); else touch();
  });
  function endDrag(e) {
    if (!drag) return;
    drag = false;
    cv.classList.remove('is-grabbed');
    if (!dragMoved) {
      var r = cv.getBoundingClientRect();
      var py = ((e && e.clientY) || downY) - r.top;
      var inTop = py < r.height * 0.52;
      clickTurn = (clickTurn + 1) % 2;
      if (inTop || clickTurn === 0) doBurp(); else doFart();
    } else if (Math.abs(velY) > 4) {
      RZ.audio.whoosh(Math.min(1.4, Math.abs(velY) / 10));
    }
  }
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  cv.addEventListener('keydown', function (e) {
    var used = true;
    if (e.key === 'ArrowLeft') { rotY -= 0.2; spinTotal += 0.2; updateTurns(); }
    else if (e.key === 'ArrowRight') { rotY += 0.2; spinTotal += 0.2; updateTurns(); }
    else if (e.key === 'ArrowUp') { rotX = Math.max(-0.9, rotX - 0.12); }
    else if (e.key === 'ArrowDown') { rotX = Math.min(1.0, rotX + 0.12); }
    else if (e.key === 'Enter') { doBurp(); e.preventDefault(); return; }
    else if (e.key === ' ') { doFart(); e.preventDefault(); return; }
    else used = false;
    if (used) {
      e.preventDefault();
      RZ.audio.ensure();
      RZ.audio.tick();
      if (RZ.reduced) render(); else touch();
    }
  });

  if (spinBtn) {
    spinBtn.addEventListener('click', function () {
      velY = (Math.random() < 0.5 ? -1 : 1) * 13;
      spinTotal += Math.PI * 2;
      updateTurns();
      RZ.audio.ensure();
      RZ.audio.whoosh(1.3);
      RZ.audio.burp();
      say(SPIN_SAYS[spinIdx++ % SPIN_SAYS.length]);
      touch();
    });
  }
  if (burpBtn) burpBtn.addEventListener('click', doBurp);
  if (fartBtn) fartBtn.addEventListener('click', doFart);

  resize();
  window.addEventListener('resize', function () { resize(); });

  if (RZ.reduced) {
    active = true;
    render();
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      active = en[0].isIntersecting;
      if (active) touch();
      else stop();
    }, { threshold: 0.05 });
    io.observe(cv);
  } else {
    active = true;
    touch();
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { if (active && !RZ.reduced) touch(); }
    else stop();
  });
  window.addEventListener('pagehide', stop);
})();
