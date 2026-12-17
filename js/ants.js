/* Муравьиный алгоритм: клеточное поле, феромонные следы и дохуя муравьёв.
   Один автономный IIFE без зависимостей — страница ants.html работает офлайн. */
(function () {
  'use strict';

  var CW = 1440, CH = 832, CELL = 8;
  var W = CW / CELL, H = CH / CELL, N = W * H;
  var MAX_ANTS = 6000;

  var DX = [0, 1, 1, 1, 0, -1, -1, -1];
  var DY = [-1, -1, 0, 1, 1, 1, 0, -1];

  var canvas = document.getElementById('antCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d', { alpha: false });
  canvas.width = CW;
  canvas.height = CH;

  var buf = document.createElement('canvas');
  buf.width = W;
  buf.height = H;
  var bctx = buf.getContext('2d');
  var img = bctx.createImageData(W, H);
  var pix = img.data;

  var pFood = new Float32Array(N);
  var pHome = new Float32Array(N);
  var food = new Float32Array(N);

  var ax = new Uint16Array(MAX_ANTS);
  var ay = new Uint16Array(MAX_ANTS);
  var carry = new Uint8Array(MAX_ANTS);
  var head = new Uint8Array(MAX_ANTS);

  var DEP_HOME = 0;
  var DEP_FOOD = 0.5;
  var CAP = 20;
  var SENSOR_DIST = 2;
  var FOLLOW_CHANCE = 0.9;
  var TURN_RANDOM = 0.08;
  var NEST_RAMP = 6;
  var RETURN_TEMP = 1.0;

  var wbuf = new Float32Array(8);
  var wbufD = new Float32Array(8);

  var states = {
    ants: 2500,
    maxSources: 10,
    evap: 4,
    speed: 1,
    paused: false
  };

  var nestX = W >> 1, nestY = H >> 1;
  var nestCells = [];
  var sources = [];
  var collected = 0;
  var foodLeft = 0;
  var spanT = 0;
  var tick = 0;
  var fps = 60, lastT = 0, frameAcc = 0, statT = 0;

  var colors = {
    bg: [8, 6, 17],
    fg: [216, 255, 92],
    food: [255, 91, 26],
    nest: [255, 61, 154],
    ant: [245, 239, 226],
    ink: [245, 239, 226]
  };

  function hexToRgb(str) {
    str = (str || '').trim();
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(str);
    if (m) return [+m[1], +m[2], +m[3]];
    return null;
  }

  function readColors() {
    var cs = getComputedStyle(document.body);
    var map = {
      bg: '--legend-bg', fg: '--legend-fg', food: '--accent-2',
      nest: '--accent-3', ant: '--ink', ink: '--ink'
    };
    for (var k in map) {
      var c = hexToRgb(cs.getPropertyValue(map[k]));
      if (c) colors[k] = c;
    }
  }

  function rebuildNestCells() {
    nestCells = [];
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var x = nestX + dx, y = nestY + dy;
        if (x >= 0 && x < W && y >= 0 && y < H) nestCells.push(y * W + x);
      }
    }
  }

  function vary(v, d) { return Math.max(0, Math.min(255, Math.round(v + (Math.random() - 0.5) * d))); }

  function placeFoodAt(x, y, r, perCell) {
    x = Math.max(r + 1, Math.min(W - r - 2, x));
    y = Math.max(r + 1, Math.min(H - r - 2, y));
    var cells = [];
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r + 1) continue;
        var cx = x + dx, cy = y + dy;
        var idx = cy * W + cx;
        var v = perCell * (0.7 + Math.random() * 0.6);
        if (v > food[idx]) food[idx] = v;
        cells.push(idx);
      }
    }
    if (!cells.length) return false;
    sources.push({ x: x, y: y, r: r, cells: cells });
    return true;
  }

  function depositFood(x, y, r, perCell) {
    if (x < r + 1 || x > W - r - 2 || y < r + 1 || y > H - r - 2) return false;
    var distNest = Math.sqrt((x - nestX) * (x - nestX) + (y - nestY) * (y - nestY));
    if (distNest < 18) return false;
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i];
      var ddx = s.x - x, ddy = s.y - y;
      if (Math.sqrt(ddx * ddx + ddy * ddy) < s.r + r + 7) return false;
    }
    var cells = [];
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r + 1) continue;
        var cx = x + dx, cy = y + dy;
        var idx = cy * W + cx;
        food[idx] = perCell * (0.7 + Math.random() * 0.6);
        cells.push(idx);
      }
    }
    if (!cells.length) return false;
    sources.push({ x: x, y: y, r: r, cells: cells });
    return true;
  }

  function spawnRandomSource() {
    for (var tries = 0; tries < 30; tries++) {
      var r = 2 + (Math.random() * 3 | 0);
      var x = r + 2 + (Math.random() * (W - 2 * r - 4) | 0);
      var y = r + 2 + (Math.random() * (H - 2 * r - 4) | 0);
      if (depositFood(x, y, r, 8 + Math.random() * 8)) return true;
    }
    return false;
  }

  function pruneSources() {
    var alive = [];
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i], sum = 0;
      for (var j = 0; j < s.cells.length; j++) sum += food[s.cells[j]];
      if (sum > 0) { s.remaining = sum; alive.push(s); }
    }
    sources = alive;
  }

  function reset() {
    pFood.fill(0);
    pHome.fill(0);
    food.fill(0);
    sources = [];
    collected = 0;
    spanT = 0;
    nestX = W >> 1;
    nestY = H >> 1;
    rebuildNestCells();
    for (var k = 0; k < 4; k++) spawnRandomSource();
    placeAnts();
  }

  function placeAnts() {
    var n = Math.min(states.ants, MAX_ANTS);
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = Math.random() * 3;
      ax[i] = Math.max(2, Math.min(W - 3, Math.round(nestX + Math.cos(ang) * rad)));
      ay[i] = Math.max(2, Math.min(H - 3, Math.round(nestY + Math.sin(ang) * rad)));
      carry[i] = 0;
      head[i] = (Math.random() * 8) | 0;
    }
  }

  function senseAndMove(i, field) {
    var x = ax[i], y = ay[i], h = head[i];
    var bestD = -1, bestV = 0;
    for (var k = 0; k < 3; k++) {
      var d = (h + k + 7) & 7;
      var sx = x + DX[d] * SENSOR_DIST, sy = y + DY[d] * SENSOR_DIST;
      if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;
      var v = field[sy * W + sx] * (0.9 + Math.random() * 0.2);
      if (v > bestV) { bestV = v; bestD = d; }
    }
    if (bestD >= 0 && bestV > 0.05 && Math.random() < FOLLOW_CHANCE) {
      h = bestD;
    } else if (Math.random() < TURN_RANDOM) {
      h = (h + (Math.random() < 0.5 ? 7 : 1)) & 7;
    }

    var nx = x + DX[h], ny = y + DY[h];
    if (nx < 0 || nx >= W || ny < 0 || ny >= H) {
      var turn = Math.random() < 0.5 ? 2 : 6;
      var alt = (h + turn) & 7;
      nx = x + DX[alt]; ny = y + DY[alt];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) return;
      h = alt;
    }
    ax[i] = nx;
    ay[i] = ny;
    head[i] = h;
  }

  function returnHome(i) {
    var x = ax[i], y = ay[i], h = head[i];
    var minDist = 1e9, d;
    var dists = wbufD;
    for (d = 0; d < 8; d++) {
      var nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) { dists[d] = -1; continue; }
      var dd = Math.abs(nx - nestX) + Math.abs(ny - nestY);
      dists[d] = dd;
      if (dd < minDist) minDist = dd;
    }
    var total = 0;
    for (d = 0; d < 8; d++) {
      if (dists[d] < 0) { wbuf[d] = 0; continue; }
      var w = Math.exp(-(dists[d] - minDist) / RETURN_TEMP);
      if (d === h) w *= 1.15;
      wbuf[d] = w;
      total += w;
    }
    if (total <= 0) return;
    var r = Math.random() * total;
    for (var dd2 = 0; dd2 < 8; dd2++) {
      r -= wbuf[dd2];
      if (r <= 0 && wbuf[dd2] > 0) {
        ax[i] = x + DX[dd2];
        ay[i] = y + DY[dd2];
        head[i] = dd2;
        return;
      }
    }
  }

  function stepSim() {
    var n = Math.min(states.ants, MAX_ANTS);
    for (var i = 0; i < n; i++) {
      var x = ax[i], y = ay[i], idx = y * W + x;
      var carrying = carry[i];
      var ramp = Math.min(1, Math.sqrt((x - nestX) * (x - nestX) + (y - nestY) * (y - nestY)) / NEST_RAMP);

      if (carrying) {
        if (ramp > 0) {
          var pf = pFood[idx] + DEP_FOOD * ramp;
          pFood[idx] = pf > CAP ? CAP : pf;
        }
        if (x === nestX && y === nestY) {
          carry[i] = 0;
          carrying = 0;
          collected++;
        }
      }

      if (!carrying) {
        if (DEP_HOME > 0 && ramp > 0) {
          var ph = pHome[idx] + DEP_HOME * ramp;
          pHome[idx] = ph > CAP ? CAP : ph;
        }
        if (food[idx] > 0) {
          food[idx] -= 1;
          if (food[idx] < 0) food[idx] = 0;
          carry[i] = 1;
          carrying = 1;
        }
      }

      if (carrying) returnHome(i);
      else senseAndMove(i, pFood);
    }

    var f = 1 - states.evap / 1000;
    for (var c = 0; c < N; c++) {
      var a = pFood[c], b = pHome[c];
      if (a > 0) { a *= f; if (a < 0.01) a = 0; pFood[c] = a; }
      if (b > 0) { b *= f; if (b < 0.01) b = 0; pHome[c] = b; }
    }

    tick++;
    if (tick % 60 === 0) pruneSources();
    spanT += 1 / 60;
    if (spanT >= 2.2 && sources.length < states.maxSources) {
      spanT = 0;
      spawnRandomSource();
    }
  }

  function draw() {
    var bg = colors.bg, fg = colors.fg, fc = colors.food, nc = colors.nest;
    var bgR = bg[0], bgG = bg[1], bgB = bg[2];
    var fgR = fg[0], fgG = fg[1], fgB = fg[2];
    var fcR = fc[0], fcG = fc[1], fcB = fc[2];
    var nR = nc[0], nG = nc[1], nB = nc[2];

    for (var i = 0; i < N; i++) {
      var t = pFood[i] + pHome[i];
      var v = t > 0 ? 1 - Math.exp(-0.12 * t) : 0;
      var r = bgR + (fgR - bgR) * v;
      var g = bgG + (fgG - bgG) * v;
      var b = bgB + (fgB - bgB) * v;
      var fv = food[i];
      if (fv > 0) {
        fv = Math.min(1, fv / 9) * 0.92;
        r = r + (fcR - r) * fv;
        g = g + (fcG - g) * fv;
        b = b + (fcB - b) * fv;
      }
      var p = i * 4;
      pix[p] = r;
      pix[p + 1] = g;
      pix[p + 2] = b;
      pix[p + 3] = 255;
    }

    for (var k = 0; k < nestCells.length; k++) {
      var q = nestCells[k] * 4;
      pix[q] = nR;
      pix[q + 1] = nG;
      pix[q + 2] = nB;
      pix[q + 3] = 255;
    }

    bctx.putImageData(img, 0, 0);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf, 0, 0, CW, CH);

    ctx.fillStyle = 'rgba(128,128,128,0.14)';
    var gx;
    for (gx = 0; gx <= W; gx++) ctx.fillRect(gx * CELL, 0, 1, CH);
    var gy;
    for (gy = 0; gy <= H; gy++) ctx.fillRect(0, gy * CELL, CW, 1);

    var ant = colors.ant;
    ctx.fillStyle = 'rgb(' + ant[0] + ',' + ant[1] + ',' + ant[2] + ')';
    var n = Math.min(states.ants, MAX_ANTS);
    for (var a = 0; a < n; a++) {
      ctx.fillRect(ax[a] * CELL + 2, ay[a] * CELL + 2, 4, 4);
    }

    ctx.strokeStyle = 'rgb(' + nR + ',' + nG + ',' + nB + ')';
    ctx.lineWidth = 2;
    ctx.strokeRect(nestX * CELL - 5, nestY * CELL - 5, CELL + 10, CELL + 10);
  }

  var ui = {
    ants: document.getElementById('inAnts'),
    antsVal: document.getElementById('inAntsVal'),
    sources: document.getElementById('inSources'),
    sourcesVal: document.getElementById('inSourcesVal'),
    evap: document.getElementById('inEvap'),
    evapVal: document.getElementById('inEvapVal'),
    speed: document.getElementById('inSpeed'),
    speedVal: document.getElementById('inSpeedVal'),
    pause: document.getElementById('btnPause'),
    theme: document.getElementById('btnTheme'),
    reset: document.getElementById('btnReset'),
    addFood: document.getElementById('btnAddFood'),
    stAnts: document.getElementById('stAnts'),
    stCollected: document.getElementById('stCollected'),
    stFood: document.getElementById('stFood'),
    stFps: document.getElementById('stFps')
  };

  function formatInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  function updateStats() {
    if (ui.stAnts) ui.stAnts.textContent = formatInt(states.ants);
    if (ui.stCollected) ui.stCollected.textContent = formatInt(collected);
    if (ui.stFood) ui.stFood.textContent = formatInt(foodLeft);
    if (ui.stFps) ui.stFps.textContent = String(Math.round(fps));
  }

  function applyThemeButton() {
    if (!ui.theme) return;
    var dark = document.body.dataset.theme !== 'light';
    ui.theme.textContent = dark ? 'Тема: тёмная' : 'Тема: светлая';
    ui.theme.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }

  function bindRange(el, out, fmt, apply) {
    if (!el) return;
    el.value = String(states[el.dataset.key]);
    if (out) out.textContent = fmt(+el.value);
    el.addEventListener('input', function () {
      var v = +el.value;
      apply(v);
      if (out) out.textContent = fmt(v);
    });
  }

  function bindAll() {
    var kVals = {
      inAnts: { key: 'ants', min: 100, max: MAX_ANTS, fmt: formatInt },
      inSources: { key: 'maxSources', fmt: function (v) { return String(v); } },
      inEvap: { key: 'evap', fmt: function (v) { return v.toFixed(1); } },
      inSpeed: { key: 'speed', fmt: function (v) { return String(v); } }
    };

    if (ui.ants) {
      ui.ants.value = String(states.ants);
      ui.antsVal.textContent = formatInt(states.ants);
      ui.ants.addEventListener('input', function () {
        states.ants = +ui.ants.value;
        ui.antsVal.textContent = formatInt(states.ants);
        placeAnts();
      });
    }
    if (ui.sources) {
      ui.sources.value = String(states.maxSources);
      ui.sourcesVal.textContent = String(states.maxSources);
      ui.sources.addEventListener('input', function () {
        states.maxSources = +ui.sources.value;
        ui.sourcesVal.textContent = String(states.maxSources);
      });
    }
    if (ui.evap) {
      ui.evap.value = String(states.evap);
      ui.evapVal.textContent = (+ui.evap.value).toFixed(1);
      ui.evap.addEventListener('input', function () {
        states.evap = +ui.evap.value;
        ui.evapVal.textContent = states.evap.toFixed(1);
      });
    }
    if (ui.speed) {
      ui.speed.value = String(states.speed);
      ui.speedVal.textContent = String(states.speed);
      ui.speed.addEventListener('input', function () {
        states.speed = +ui.speed.value;
        ui.speedVal.textContent = String(states.speed);
      });
    }

    if (ui.pause) {
      ui.pause.addEventListener('click', function () {
        states.paused = !states.paused;
        ui.pause.textContent = states.paused ? 'Продолжаем' : 'Пауза';
        ui.pause.setAttribute('aria-pressed', states.paused ? 'true' : 'false');
        ui.pause.classList.toggle('btn--accent', !states.paused);
      });
    }
    if (ui.theme) {
      ui.theme.addEventListener('click', function () {
        var dark = document.body.dataset.theme !== 'light';
        document.body.dataset.theme = dark ? 'light' : 'dark';
        applyThemeButton();
        readColors();
      });
    }
    if (ui.reset) {
      ui.reset.addEventListener('click', function () {
        reset();
        updateStats();
      });
    }
    if (ui.addFood) {
      ui.addFood.addEventListener('click', function () {
        if (!spawnRandomSource()) spawnRandomSource();
      });
    }

    canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse' && e.button !== 2) return;
      var rect = canvas.getBoundingClientRect();
      var cx = Math.floor((e.clientX - rect.left) / rect.width * W);
      var cy = Math.floor((e.clientY - rect.top) / rect.height * H);
      if (cx < 0 || cx >= W || cy < 0 || cy >= H) return;

      if (e.shiftKey) {
        nestX = Math.max(3, Math.min(W - 4, cx));
        nestY = Math.max(3, Math.min(H - 4, cy));
        rebuildNestCells();
        pFood.fill(0);
        pHome.fill(0);
        return;
      }

      placeFoodAt(cx, cy, 3, 12);
    });

    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function frame(now) {
    if (!lastT) lastT = now;
    var dt = now - lastT;
    lastT = now;
    if (dt > 0 && dt < 500) {
      fps = fps * 0.92 + (1000 / dt) * 0.08;
    }

    if (!states.paused) {
      var steps = Math.max(1, states.speed);
      for (var s = 0; s < steps; s++) stepSim();
    }

    draw();

    frameAcc++;
    if (now - statT > 250) {
      statT = now;
      var sum = 0;
      for (var i = 0; i < N; i++) sum += food[i];
      foodLeft = sum;
      updateStats();
    }

    requestAnimationFrame(frame);
  }

  readColors();
  rebuildNestCells();
  reset();
  bindAll();
  applyThemeButton();
  updateStats();
  requestAnimationFrame(frame);
})();
