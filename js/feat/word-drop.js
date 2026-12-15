/* RZ feat #8: БУКВОПАД — раз в 9–16 с с неба падает огромное неоновое слово,
   шлёпается о нижнюю кромку, подпрыгивает, выбрасывает пиксельный «бум» и тает. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (RZ.reduced) return;
  if (document.getElementById('rzwd-canvas')) return;

  var WORDS = ['РАЗЪЕБАШЬ', 'ХУЯК', 'ПИЗДЕЦ', 'БЛЯТЬ', 'КОТ', '+100500'];
  var BRIGHT = (RZ.BRIGHT && RZ.BRIGHT.length) ? RZ.BRIGHT : ['#ff00d4', '#ffe600', '#00ffd5', '#ff3d2a', '#c9ff36'];
  var G = 1400;
  var GROUND = 40;
  var FONT_BIG = 64;
  var FONT_SMALL = 34;
  var FADE_SEC = 0.4;

  var canvas = document.createElement('canvas');
  canvas.id = 'rzwd-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'fixed';
  canvas.style.left = '0';
  canvas.style.top = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.zIndex = '34';
  canvas.style.pointerEvents = 'none';
  canvas.style.display = 'block';
  (document.body || document.documentElement).appendChild(canvas);
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx) {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    return;
  }

  var W = 0;
  var H = 0;
  var dpr = 1;
  var words = [];
  var rafId = 0;
  var lastT = 0;
  var spawnTimer = 0;
  var extraTimer = 0;
  var lastWordIdx = -1;

  function fontStr(size) {
    return 'bold ' + size + 'px "Sofia Sans Extra Condensed", sans-serif';
  }

  function resize() {
    W = window.innerWidth || document.documentElement.clientWidth || 1024;
    H = window.innerHeight || document.documentElement.clientHeight || 768;
    dpr = Math.min(window.devicePixelRatio || 1, 1.35);
    if (!dpr || dpr < 1) dpr = 1;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  function clearAll() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
  }

  function spawn() {
    var maxWords = RZ.small ? 1 : 2;
    if (words.length >= maxWords) return false;
    var size = RZ.small ? FONT_SMALL : FONT_BIG;
    var idx = (Math.random() * WORDS.length) | 0;
    if (idx === lastWordIdx) {
      idx = (idx + 1 + ((Math.random() * (WORDS.length - 1)) | 0)) % WORDS.length;
    }
    lastWordIdx = idx;
    var text = WORDS[idx];
    ctx.font = fontStr(size);
    var w = ctx.measureText ? ctx.measureText(text).width : size * text.length * 0.55;
    var maxW = W * 0.92;
    if (w > maxW && w > 0) {
      size = Math.max(16, size * maxW / w);
      ctx.font = fontStr(size);
      w = ctx.measureText ? ctx.measureText(text).width : size * text.length * 0.55;
    }
    var half = w / 2 + 8;
    var minX = half;
    var maxX = W - half;
    var x = (maxX > minX) ? (minX + Math.random() * (maxX - minX)) : (W / 2);
    words.push({
      text: text,
      x: x,
      y: -size,
      vy: 0,
      vx: (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 24),
      rot: (Math.random() - 0.5) * 0.5,
      vr: (Math.random() - 0.5) * 0.9,
      w: w,
      size: size,
      color: BRIGHT[(Math.random() * BRIGHT.length) | 0],
      bounces: 0,
      alpha: 1,
      fade: false
    });
    return true;
  }

  function impact(w) {
    if (RZ.audio && typeof RZ.audio.thump === 'function') {
      try { RZ.audio.thump(0.35); } catch (e) { /* звук не критичен */ }
    }
    if (RZ.fx && typeof RZ.fx.addParticle === 'function') {
      var n = 6 + ((Math.random() * 5) | 0);
      for (var i = 0; i < n; i++) {
        if (typeof RZ.fx.canAdd === 'function' && !RZ.fx.canAdd()) break;
        RZ.fx.addParticle(
          w.x + (Math.random() - 0.5) * w.w * 0.8,
          H - GROUND,
          (Math.random() - 0.5) * 420,
          -(160 + Math.random() * 280),
          900,
          0.985,
          0.5 + Math.random() * 0.4,
          3 + ((Math.random() * 4) | 0),
          w.color
        );
      }
      if (typeof RZ.fx.kick === 'function') RZ.fx.kick();
    }
  }

  function update(dt) {
    for (var i = words.length - 1; i >= 0; i--) {
      var w = words[i];
      if (!w.fade) {
        w.vy += G * dt;
        w.y += w.vy * dt;
        w.x += w.vx * dt;
        w.rot += w.vr * dt;
        var half = w.w / 2 + 6;
        if (w.x < half) { w.x = half; w.vx = Math.abs(w.vx); }
        else if (w.x > W - half) { w.x = W - half; w.vx = -Math.abs(w.vx); }
        if (w.y >= H - GROUND) {
          w.y = H - GROUND;
          w.bounces++;
          if (w.bounces === 1) {
            w.vy *= -0.38;
            w.vx *= 0.8;
            w.vr *= 0.7;
            impact(w);
          } else {
            w.fade = true;
          }
        }
      } else {
        w.alpha -= dt / FADE_SEC;
      }
      if (w.alpha <= 0) words.splice(i, 1);
    }
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var a = w.alpha;
      if (a < 0) a = 0;
      if (a > 1) a = 1;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(w.x, w.y);
      ctx.rotate(w.rot);
      ctx.font = fontStr(w.size);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = w.color;
      ctx.shadowColor = w.color;
      ctx.shadowBlur = 18;
      ctx.fillText(w.text, 0, 0);
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'rgba(0,0,0,0)';
      ctx.fillText(w.text, 0, 0);
      ctx.restore();
    }
  }

  function tick(t) {
    rafId = 0;
    if (!words.length || document.hidden) {
      lastT = 0;
      return;
    }
    if (!lastT) lastT = t;
    var dt = (t - lastT) / 1000;
    if (dt < 0.03) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    if (dt > 0.06) dt = 0.06;
    lastT = t;
    update(dt);
    render();
    if (words.length) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      lastT = 0;
      clearAll();
    }
  }

  function kickLoop() {
    if (rafId || !words.length || document.hidden) return;
    lastT = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function nextDelay() {
    var d = 9000 + Math.random() * 7000;
    if (RZ.small) d *= 1.5;
    return d;
  }

  function schedule(delay) {
    window.clearTimeout(spawnTimer);
    spawnTimer = window.setTimeout(function () {
      spawnTimer = 0;
      if (document.hidden) return;
      var dropped = spawn();
      if (dropped && !RZ.small && words.length < 2 && Math.random() < 0.35) {
        extraTimer = window.setTimeout(function () {
          extraTimer = 0;
          if (document.hidden) return;
          spawn();
          kickLoop();
        }, 200 + Math.random() * 280);
      }
      kickLoop();
      schedule(nextDelay());
    }, delay);
  }

  schedule(2400 + Math.random() * 1600);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      window.clearTimeout(spawnTimer);
      spawnTimer = 0;
      window.clearTimeout(extraTimer);
      extraTimer = 0;
    } else {
      lastT = 0;
      if (!spawnTimer) schedule(nextDelay());
      kickLoop();
    }
  }, { passive: true });

  window.addEventListener('resize', function () {
    resize();
    if (!words.length) return;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var half = w.w / 2 + 6;
      if (w.x < half) w.x = half;
      if (w.x > W - half) w.x = W - half;
      if (w.y > H - GROUND) w.y = H - GROUND;
    }
    kickLoop();
  }, { passive: true });
})();
