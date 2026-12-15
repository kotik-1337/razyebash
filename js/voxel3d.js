/* RZ.voxel3d: воксельный 3D-кот на 2D-canvas, без WebGL */
(function () {
  'use strict';
  var RZ = window.RZ;
  /* ---------- воксельный 3D-кот ---------- */
  var cv3 = document.getElementById('cat3d');
  if (cv3) {
    var ctx3 = cv3.getContext('2d');
    var cw3 = 0, ch3 = 0, focal3 = 520;
    var CAMZ3 = 27;
    var rot3Y = -0.55, rot3X = 0.22, vel3Y = 0.5, vel3X = 0;
    var drag3 = false, drag3Moved = false, last3X = 0, last3Y = 0;
    var spin3Total = 0, spin3Turns = 0;
    var active3 = false, raf3 = 0, last3 = 0;
    var spinCountEl = document.getElementById('spinCount');
    var spinBtn = document.getElementById('spin3d');
    var cat3dSay = document.getElementById('cat3dSay');
    var say3T = 0;

    function say3(text) {
      if (!cat3dSay) return;
      cat3dSay.textContent = text;
      window.clearTimeout(say3T);
      say3T = window.setTimeout(function () { cat3dSay.textContent = 'Кот на связи. Крути давай.'; }, 1200);
    }

    var shade3Cache = {};
    function shade3(hex, s) {
      var key = hex + '|' + s;
      if (shade3Cache[key]) return shade3Cache[key];
      var n = parseInt(hex.slice(1), 16);
      var r = Math.min(255, Math.round(((n >> 16) & 255) * s));
      var g = Math.min(255, Math.round(((n >> 8) & 255) * s));
      var b = Math.min(255, Math.round((n & 255) * s));
      return (shade3Cache[key] = 'rgb(' + r + ',' + g + ',' + b + ')');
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
            var ch = row.charAt(x);
            if (ch === '.' || ch === ' ') continue;
            var col = pal[ch];
            if (!col) continue;
            out[(x - cx0) + ',' + y + ',' + (z - cz0)] = col;
          }
        }
      }
      return out;
    }

    function buildLegacyVox() {
      var v = {};
      function box(x0, x1, y0, y1, z0, z1, c) {
        for (var x = x0; x <= x1; x++)
          for (var y = y0; y <= y1; y++)
            for (var z = z0; z <= z1; z++)
              v[x + ',' + y + ',' + z] = c;
      }
      var OR = '#ff8c2e', WH = '#ffe9c9', PK = '#ff4f93', EY = '#c9ff36', PED = '#352c56';
      box(-4, 4, -1, -1, -4, 4, PED);
      box(-3, -3, 0, 3, -1, 0, OR);
      box(-3, -3, 4, 4, -1, 0, WH);
      box(-2, 2, 0, 3, -2, 2, OR);
      box(-1, 1, 0, 2, 2, 2, WH);
      box(-2, -1, 0, 0, 3, 3, WH);
      box(1, 2, 0, 0, 3, 3, WH);
      box(-2, 2, 4, 7, -1, 2, OR);
      box(-2, -2, 8, 9, -1, 0, OR);
      box(2, 2, 8, 9, -1, 0, OR);
      v['-2,8,0'] = PK;
      v['2,8,0'] = PK;
      box(-1, 1, 4, 5, 2, 2, WH);
      v['0,5,2'] = PK;
      v['-1,6,2'] = EY;
      v['1,6,2'] = EY;
      return v;
    }

    var VOX = (function () {
      var fromModel = null;
      try {
        if (window.RZ && RZ.catModel) fromModel = buildVoxFromModel(RZ.catModel);
      } catch (e) { fromModel = null; }
      if (fromModel && Object.keys(fromModel).length > 50) return fromModel;
      return buildLegacyVox();
    })();
    var FACES3 = [
      { n: [0, 1, 0], s: 1.15, c: [[-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
      { n: [0, -1, 0], s: 0.55, c: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, -0.5, -0.5]] },
      { n: [0, 0, 1], s: 1.0, c: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
      { n: [0, 0, -1], s: 0.8, c: [[-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, -0.5, -0.5]] },
      { n: [1, 0, 0], s: 0.86, c: [[0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5]] },
      { n: [-1, 0, 0], s: 0.86, c: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] }
    ];
    var FACE3 = [];
    (function () {
      var keys = Object.keys(VOX);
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
          var f = FACES3[i];
          if (VOX[(x + f.n[0]) + ',' + (y + f.n[1]) + ',' + (z + f.n[2])]) continue;
          var face = { ni: i, col: shade3(color, f.s), p: [] };
          for (var j = 0; j < 4; j++) {
            face.p.push((x - cenX + f.c[j][0]) * sc, (y - cenY + f.c[j][1]) * sc, (z - cenZ + f.c[j][2]) * sc);
          }
          FACE3.push(face);
        }
      }
      RZ.catModelStats = {
        faces: FACE3.length,
        voxels: keys.length,
        w: maxX - minX + 1, h: maxY - minY + 1, d: maxZ - minZ + 1,
        scale: sc
      };
    })();
    var d3z = new Float32Array(FACE3.length);
    var d3p = new Float32Array(FACE3.length * 8);
    var d3col = new Array(FACE3.length);
    var d3ord = [];
    var rn3 = new Float32Array(6);

    function render3d() {
      if (!cw3 || !ch3) return;
      ctx3.clearRect(0, 0, cw3, ch3);
      var cy = Math.cos(rot3Y), sy = Math.sin(rot3Y);
      var cx = Math.cos(rot3X), sx = Math.sin(rot3X);
      for (var qn = 0; qn < 6; qn++) {
        var nf = FACES3[qn].n;
        rn3[qn] = nf[1] * sx + (-nf[0] * sy + nf[2] * cy) * cx;
      }
      var n = 0;
      for (var i = 0; i < FACE3.length; i++) {
        var f = FACE3[i];
        if (rn3[f.ni] <= 0.04) continue;
        var p = f.p;
        var base = n * 8;
        var zsum = 0;
        for (var j = 0; j < 4; j++) {
          var px = p[j * 3], py = p[j * 3 + 1], pz = p[j * 3 + 2];
          var x1 = px * cy + pz * sy;
          var z1 = -px * sy + pz * cy;
          var y2 = py * cx - z1 * sx;
          var z2 = py * sx + z1 * cx;
          var s = focal3 / (CAMZ3 - z2);
          d3p[base + j * 2] = cw3 * 0.5 + x1 * s;
          d3p[base + j * 2 + 1] = ch3 * 0.52 - y2 * s;
          zsum += z2;
        }
        d3z[n] = zsum * 0.25;
        d3col[n] = f.col;
        d3ord[n] = n;
        n++;
      }
      d3ord.length = n;
      d3ord.sort(function (a, b) { return d3z[a] - d3z[b]; });
      ctx3.lineWidth = 0.8;
      ctx3.lineJoin = 'round';
      var lastCol = '';
      for (var m = 0; m < n; m++) {
        var id = d3ord[m];
        var g = id * 8;
        var c = d3col[id];
        if (c !== lastCol) { ctx3.fillStyle = c; ctx3.strokeStyle = c; lastCol = c; }
        ctx3.beginPath();
        ctx3.moveTo(d3p[g], d3p[g + 1]);
        ctx3.lineTo(d3p[g + 2], d3p[g + 3]);
        ctx3.lineTo(d3p[g + 4], d3p[g + 5]);
        ctx3.lineTo(d3p[g + 6], d3p[g + 7]);
        ctx3.closePath();
        ctx3.fill();
        ctx3.stroke();
      }
    }
    function resize3d() {
      var r = cv3.getBoundingClientRect();
      var w = Math.max(200, Math.round(r.width));
      var h = Math.max(180, Math.round(r.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      if (cv3.width !== Math.round(w * dpr) || cv3.height !== Math.round(h * dpr)) {
        cv3.width = Math.round(w * dpr);
        cv3.height = Math.round(h * dpr);
      }
      ctx3.setTransform(dpr, 0, 0, dpr, 0, 0);
      cw3 = w;
      ch3 = h;
      focal3 = Math.min(ch3 * 1.9, cw3 * 1.5);
      render3d();
    }

    function updateTurns3() {
      var turns = Math.floor(spin3Total / 6.283185307179586);
      if (turns !== spin3Turns) {
        spin3Turns = turns;
        if (spinCountEl) spinCountEl.textContent = String(turns);
      }
    }

    function tick3d(t) {
      raf3 = 0;
      if (!active3 || document.hidden) { last3 = 0; return; }
      if (last3 && t - last3 < 30) { raf3 = window.requestAnimationFrame(tick3d); return; }
      var dt = last3 ? (t - last3) / 1000 : 0.016;
      if (dt > 0.07) dt = 0.07;
      last3 = t;
      if (!drag3) {
        vel3Y += (0.5 - vel3Y) * Math.min(1, dt * 1.6);
        vel3X *= 0.94;
        rot3Y += vel3Y * dt;
        rot3X = Math.max(-0.9, Math.min(1.0, rot3X + vel3X * dt));
        spin3Total += Math.abs(vel3Y) * dt;
        if (Math.abs(vel3Y) > 5 && Math.random() < dt * 8) RZ.audio.whoosh(Math.min(1.5, Math.abs(vel3Y) / 10));
        updateTurns3();
      }
      render3d();
      raf3 = window.requestAnimationFrame(tick3d);
    }

    function touch3d() {
      if (!active3 || RZ.reduced || document.hidden || raf3) return;
      last3 = 0;
      raf3 = window.requestAnimationFrame(tick3d);
    }
    function stop3d() {
      if (raf3) { window.cancelAnimationFrame(raf3); raf3 = 0; }
    }

    cv3.addEventListener('pointerdown', function (e) {
      drag3 = true;
      drag3Moved = false;
      last3X = e.clientX;
      last3Y = e.clientY;
      try { cv3.setPointerCapture(e.pointerId); } catch (err) { /* ок */ }
      cv3.classList.add('is-grabbed');
      RZ.audio.ensure();
      RZ.audio.click();
      if (e.pointerType === 'mouse') e.preventDefault();
    });
    cv3.addEventListener('pointermove', function (e) {
      if (!drag3) return;
      var dx = e.clientX - last3X;
      var dy = e.clientY - last3Y;
      last3X = e.clientX;
      last3Y = e.clientY;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) drag3Moved = true;
      rot3Y += dx * 0.011;
      rot3X = Math.max(-0.9, Math.min(1.0, rot3X + dy * 0.008));
      vel3Y = dx * 0.4;
      vel3X = dy * 0.25;
      spin3Total += Math.abs(dx) * 0.011;
      updateTurns3();
      if (RZ.reduced) render3d(); else touch3d();
    });
    function endDrag3() {
      if (!drag3) return;
      drag3 = false;
      cv3.classList.remove('is-grabbed');
      if (!drag3Moved) {
        RZ.audio.meow(0.95);
        say3('Мяу! Ты меня потрогал, а я не в восторге. Руки мыл?');
      } else if (Math.abs(vel3Y) > 4) {
        RZ.audio.whoosh(Math.min(1.4, Math.abs(vel3Y) / 10));
      }
    }
    cv3.addEventListener('pointerup', endDrag3);
    cv3.addEventListener('pointercancel', endDrag3);

    cv3.addEventListener('keydown', function (e) {
      var used = true;
      if (e.key === 'ArrowLeft') { rot3Y -= 0.2; spin3Total += 0.2; updateTurns3(); }
      else if (e.key === 'ArrowRight') { rot3Y += 0.2; spin3Total += 0.2; updateTurns3(); }
      else if (e.key === 'ArrowUp') { rot3X = Math.max(-0.9, rot3X - 0.12); }
      else if (e.key === 'ArrowDown') { rot3X = Math.min(1.0, rot3X + 0.12); }
      else used = false;
      if (used) {
        e.preventDefault();
        RZ.audio.ensure();
        RZ.audio.tick();
        if (RZ.reduced) render3d(); else touch3d();
      }
    });

    var SPIN_SAYS = ['Мяу! Раскрутил, блять.', 'Хватит, у меня лапки!', 'Крути-крути, а в отпуск я не пойду.', 'Ты мне мозжечок не выверни, а!', 'Ещё раз тронешь — расскажу Петровичу.'];
    var spinIdx = 0;
    if (spinBtn) {
      spinBtn.addEventListener('click', function () {
        vel3Y = (Math.random() < 0.5 ? -1 : 1) * 14;
        spin3Total += Math.PI * 2;
        updateTurns3();
        RZ.audio.ensure();
        RZ.audio.meow(1.05);
        RZ.audio.whoosh(1.3);
        say3(SPIN_SAYS[spinIdx++ % SPIN_SAYS.length]);
        touch3d();
      });
    }

    resize3d();
    window.addEventListener('resize', function () { resize3d(); });

    if (RZ.reduced) {
      active3 = true;
      render3d();
    } else if ('IntersectionObserver' in window) {
      var io3 = new IntersectionObserver(function (en) {
        active3 = en[0].isIntersecting;
        if (active3) touch3d();
        else stop3d();
      }, { threshold: 0.05 });
      io3.observe(cv3);
    } else {
      active3 = true;
      touch3d();
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { if (active3 && !RZ.reduced) touch3d(); }
      else stop3d();
    });
    window.addEventListener('pagehide', stop3d);
  }

})();