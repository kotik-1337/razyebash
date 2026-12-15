/* RZ feat #18: «ТРЯХНИ КАК ГРУШУ» — потряси устройство (или мышку туда-сюда): страница вздрагивает,
   сыплется пиксельный горох, звучит «тум», всплывает плашка со счётчиком (sessionStorage).
   Мобилка: devicemotion (2 пика > 18 м/с² за 400 мс), iOS-разрешение — по первому касанию.
   Десктоп: pointermove-детектор тряски мышкой (≥ 3 смены направления за 0,6 с при пути > 500 px).
   Тач без акселерометра: 3 резких свайпа туда-сюда за 1,5 с. RZ.reduced — выкл полностью. */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || RZ.reduced) return;
  if (document.getElementById('rzf-shake-plate')) return;

  var NS = 'rzf-shake-';
  var KEY = 'rzf-shake-count';
  var COOLDOWN = 1000;
  var MOTION_THRESH = 18;
  var MOTION_WINDOW = 400;
  var MOUSE_WINDOW = 600;
  var MOUSE_PATH = 500;
  var MOUSE_REV = 3;
  var SWIPE_WINDOW = 1500;
  var SWIPE_MIN = 70;
  var SWIPE_MAX_MS = 380;
  var PLATE_MS = 1600;
  var CRACK_AT = 5;
  var PASSIVE = { passive: true };

  function nowMs() {
    if (window.performance && typeof window.performance.now === 'function') {
      return window.performance.now();
    }
    return Date.now();
  }
  function listen(el, ev, fn, opts) {
    if (!el || !el.addEventListener) return;
    try { el.addEventListener(ev, fn, opts || false); }
    catch (err) { try { el.addEventListener(ev, fn, false); } catch (e2) {} }
  }

  /* ---------- стили ---------- */
  var css = [
    '#rzf-shake-plate{position:fixed;left:50%;top:14px;z-index:47;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:min(92vw,560px);box-sizing:border-box;padding:10px 16px;background:#c9ff36;color:#0d0b12;border:2px solid #0d0b12;border-radius:10px;box-shadow:4px 4px 0 #0d0b12,0 0 0 3px rgba(201,255,54,.28);font-family:var(--display,"Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif);font-weight:900;font-size:clamp(15px,3.6vw,22px);line-height:1.1;letter-spacing:.03em;text-transform:uppercase;text-align:center;opacity:0;transform:translate(-50%,-180%);transition:transform .22s cubic-bezier(.2,1.5,.4,1),opacity .16s;-webkit-user-select:none;user-select:none;overflow:hidden}',
    '#rzf-shake-plate.rzf-shake-on{opacity:1;transform:translate(-50%,0);animation:rzf-shake-wob .42s cubic-bezier(.36,.07,.19,.97) both}',
    '#rzf-shake-plate.rzf-shake-cracked{background:#ff5b1a;box-shadow:4px 4px 0 #0d0b12,0 0 0 3px rgba(255,91,26,.32)}',
    '.rzf-shake-line{display:block;white-space:normal;overflow-wrap:break-word;max-width:100%}',
    '.rzf-shake-num{display:inline-block;margin-left:.35em;padding:0 .35em;background:#0d0b12;color:#c9ff36;border-radius:4px;font-variant-numeric:tabular-nums}',
    '#rzf-shake-plate.rzf-shake-cracked .rzf-shake-num{background:#0d0b12;color:#ff5b1a}',
    '.rzf-shake-crack{display:none;white-space:pre;padding:6px 10px;background:rgba(13,11,18,.92);color:#f5efe2;border-radius:6px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;font-weight:700;font-size:13px;line-height:1.05;letter-spacing:0;text-transform:none}',
    '#rzf-shake-plate.rzf-shake-cracked .rzf-shake-crack{display:block}',
    '@keyframes rzf-shake-wob{0%{transform:translate(-50%,-6px) rotate(-2.5deg)}25%{transform:translate(calc(-50% + 6px),0) rotate(2deg)}50%{transform:translate(calc(-50% - 5px),0) rotate(-1.5deg)}75%{transform:translate(calc(-50% + 3px),0) rotate(1deg)}100%{transform:translate(-50%,0) rotate(0)}}'
  ];
  var styleEl = document.createElement('style');
  styleEl.id = NS + 'style';
  styleEl.appendChild(document.createTextNode(css.join('\n')));
  (document.head || document.documentElement).appendChild(styleEl);

  /* ---------- плашка ---------- */
  var root = document.body || document.documentElement;
  var plateEl = document.createElement('div');
  plateEl.id = NS + 'plate';
  plateEl.className = NS + 'plate';
  plateEl.setAttribute('role', 'status');
  plateEl.setAttribute('aria-live', 'polite');
  var lineEl = document.createElement('span');
  lineEl.className = NS + 'line';
  var msgEl = document.createElement('span');
  msgEl.className = NS + 'msg';
  var numEl = document.createElement('span');
  numEl.className = NS + 'num';
  lineEl.appendChild(msgEl);
  lineEl.appendChild(numEl);
  var crackEl = document.createElement('span');
  crackEl.className = NS + 'crack';
  crackEl.setAttribute('aria-hidden', 'true');
  crackEl.textContent = '┌───────┐\n│ ╲   ╱ │\n│   ╳   │\n│ ╱   ╲ │\n└───────┘';
  plateEl.appendChild(lineEl);
  plateEl.appendChild(crackEl);
  root.appendChild(plateEl);

  var plateTimer = 0;
  function hidePlate() {
    plateTimer = 0;
    if (plateEl) plateEl.classList.remove(NS + 'on');
  }
  function showPlate(n) {
    var cracked = n >= CRACK_AT;
    msgEl.textContent = cracked ? 'ОТСТАНЬ ОТ ТЕЛЕФОНА' : 'ТРЯСКА ЗАСЧИТАНА ✓ ХВАТИТ, БЛЯТЬ';
    numEl.textContent = '(' + n + ')';
    if (cracked) plateEl.classList.add(NS + 'cracked');
    else plateEl.classList.remove(NS + 'cracked');
    plateEl.classList.remove(NS + 'on');
    void plateEl.offsetWidth;
    plateEl.classList.add(NS + 'on');
    window.clearTimeout(plateTimer);
    plateTimer = window.setTimeout(hidePlate, PLATE_MS);
  }

  /* ---------- счётчик ---------- */
  var count = 0;
  try {
    var saved = window.sessionStorage.getItem(KEY);
    var n0 = parseInt(saved, 10);
    if (n0 === n0 && n0 > 0) count = n0;
  } catch (err) {}

  /* ---------- «горох» пикселями ---------- */
  function dropPeas() {
    var fx = RZ.fx;
    if (!fx || typeof fx.addParticle !== 'function') return;
    var w = (typeof RZ.W === 'number' && RZ.W > 0) ? RZ.W : (window.innerWidth || 390);
    var palette = (RZ.BRIGHT && RZ.BRIGHT.length) ? RZ.BRIGHT : ['#c9ff36'];
    var lime = (RZ.COLORS && RZ.COLORS.lime) || '#c9ff36';
    var total = RZ.small ? 16 : 26;
    for (var i = 0; i < total; i++) {
      var color = (i % 3 === 0) ? lime : palette[(Math.random() * palette.length) | 0];
      var ok = fx.addParticle(
        Math.random() * w, -10 - Math.random() * 40,
        (Math.random() - 0.5) * 180, 120 + Math.random() * 260,
        980, 0.992, 1.1 + Math.random() * 0.9,
        4 + ((Math.random() * 5) | 0), color
      );
      if (!ok) break;
    }
    if (typeof fx.kick === 'function') fx.kick();
  }

  /* ---------- срабатывание ---------- */
  var lastFire = -1e9;
  function fire() {
    if (RZ.reduced) return;
    var t = nowMs();
    if (t - lastFire < COOLDOWN) return;
    lastFire = t;
    resetDetectors();
    count += 1;
    try { window.sessionStorage.setItem(KEY, String(count)); } catch (err) {}
    try { if (typeof RZ.shakeScreen === 'function') RZ.shakeScreen(); } catch (err) {}
    try {
      if (RZ.audio && typeof RZ.audio.thump === 'function') RZ.audio.thump(1.2);
    } catch (err) {}
    try { if (typeof RZ.confettiBurst === 'function') RZ.confettiBurst(30); } catch (err) {}
    dropPeas();
    showPlate(count);
  }

  /* ---------- детектор 1: devicemotion ---------- */
  var motionAttached = false;
  var motionSeen = false;
  var motionDenied = false;
  var permPending = false;
  var peakAt = -1;
  var high = false;

  function onMotion(e) {
    motionSeen = true;
    if (!e) return;
    var m = 0;
    var a = e.acceleration;
    var g = e.accelerationIncludingGravity;
    if (a && typeof a.x === 'number' && typeof a.y === 'number' && typeof a.z === 'number') {
      m = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    } else if (g && typeof g.x === 'number' && typeof g.y === 'number' && typeof g.z === 'number') {
      m = Math.abs(Math.sqrt(g.x * g.x + g.y * g.y + g.z * g.z) - 9.81);
    } else {
      return;
    }
    if (!(m === m) || !isFinite(m)) return;
    var t = nowMs();
    if (m > MOTION_THRESH) {
      if (!high) {
        high = true;
        if (peakAt >= 0 && t - peakAt <= MOTION_WINDOW) {
          fire();
          return;
        }
        peakAt = t;
      }
    } else if (high) {
      high = false;
    }
    if (peakAt >= 0 && t - peakAt > MOTION_WINDOW) peakAt = -1;
  }

  function attachMotion() {
    if (motionAttached) return;
    motionAttached = true;
    listen(window, 'devicemotion', onMotion, PASSIVE);
  }

  function enableMotion() {
    if (motionAttached || motionDenied || permPending) return;
    var DME = window.DeviceMotionEvent;
    if (!DME) { motionDenied = true; return; }
    if (typeof DME.requestPermission === 'function') {
      permPending = true;
      try {
        var p = DME.requestPermission();
        if (p && typeof p.then === 'function') {
          p.then(function (res) {
            permPending = false;
            if (res === 'granted') attachMotion();
            else motionDenied = true;
          }, function () {
            permPending = false;
            motionDenied = true;
          });
        } else {
          permPending = false;
          if (p === 'granted') attachMotion();
          else motionDenied = true;
        }
      } catch (err) {
        permPending = false;
        motionDenied = true;
      }
      return;
    }
    attachMotion();
  }

  /* ---------- общее состояние детекторов ---------- */
  var pts = [];
  var swipePtr = null;
  var swipeTimes = [];
  var swipeDirs = [];

  function resetDetectors() {
    peakAt = -1;
    high = false;
    pts.length = 0;
    swipePtr = null;
    swipeTimes.length = 0;
    swipeDirs.length = 0;
  }

  /* ---------- детектор 2: тряска мышкой ---------- */
  function trackMouse(e) {
    var x = e.clientX, y = e.clientY;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    var t = nowMs();
    pts.push({ t: t, x: x, y: y });
    while (pts.length && t - pts[0].t > MOUSE_WINDOW) pts.shift();
    if (pts.length < 4) return;
    var path = 0, rev = 0, dir = 0;
    var px = pts[0].x, py = pts[0].y;
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i];
      var dx = p.x - px, dy = p.y - py;
      path += Math.sqrt(dx * dx + dy * dy);
      if (dx > 3 || dx < -3) {
        var nd = dx > 0 ? 1 : -1;
        if (dir !== 0 && nd !== dir) rev++;
        dir = nd;
      }
      px = p.x; py = p.y;
    }
    if (rev >= MOUSE_REV && path > MOUSE_PATH) {
      fire();
    }
  }

  function onPointerMove(e) {
    var pt = e.pointerType;
    if (pt === 'mouse' || !pt) {
      trackMouse(e);
      return;
    }
    if (swipePtr && e.pointerId === swipePtr.id) {
      swipePtr.x = e.clientX;
      swipePtr.y = e.clientY;
    }
  }

  /* ---------- детектор 3: свайпы-фолбэк ---------- */
  function swipeSeen(dir, t) {
    if (motionSeen) return;
    while (swipeTimes.length && t - swipeTimes[0] > SWIPE_WINDOW) {
      swipeTimes.shift();
      swipeDirs.shift();
    }
    if (swipeDirs.length && swipeDirs[swipeDirs.length - 1] === dir) {
      swipeTimes.length = 0;
      swipeDirs.length = 0;
    }
    swipeTimes.push(t);
    swipeDirs.push(dir);
    if (swipeDirs.length >= 3) {
      swipeTimes.length = 0;
      swipeDirs.length = 0;
      fire();
    }
  }

  function onPointerDown(e) {
    var pt = e.pointerType;
    if (pt && pt !== 'touch' && pt !== 'pen') return;
    enableMotion();
    if (e.isPrimary === false) return;
    swipePtr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: nowMs() };
  }

  function onPointerUp(e) {
    if (!swipePtr) return;
    if (e.pointerId !== swipePtr.id) return;
    var s = swipePtr;
    swipePtr = null;
    if (motionSeen) return;
    var t = nowMs();
    var dt = t - s.t0;
    if (dt <= 0 || dt > SWIPE_MAX_MS) return;
    var ex = (typeof e.clientX === 'number') ? e.clientX : s.x;
    var ey = (typeof e.clientY === 'number') ? e.clientY : s.y;
    var dx = ex - s.x0;
    var dy = ey - s.y0;
    if (Math.abs(dx) < SWIPE_MIN) return;
    if (Math.abs(dx) < Math.abs(dy) * 1.4) return;
    swipeSeen(dx > 0 ? 1 : -1, t);
  }

  function onPointerCancel() { swipePtr = null; }

  /* ---------- фолбэк touch-событий для браузеров без PointerEvent ---------- */
  function onTouchStart(e) {
    enableMotion();
    var tc = e.changedTouches && e.changedTouches[0];
    if (!tc || (e.touches && e.touches.length > 1)) return;
    swipePtr = { id: tc.identifier, x0: tc.clientX, y0: tc.clientY, x: tc.clientX, y: tc.clientY, t0: nowMs() };
  }
  function onTouchMove(e) {
    if (!swipePtr) return;
    var list = e.changedTouches || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].identifier === swipePtr.id) {
        swipePtr.x = list[i].clientX;
        swipePtr.y = list[i].clientY;
      }
    }
  }
  function onTouchEnd(e) {
    if (!swipePtr) return;
    var list = e.changedTouches || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].identifier !== swipePtr.id) continue;
      var s = swipePtr;
      var tc = list[i];
      swipePtr = null;
      if (motionSeen) return;
      var t = nowMs();
      var dt = t - s.t0;
      if (dt <= 0 || dt > SWIPE_MAX_MS) return;
      var dx = tc.clientX - s.x0;
      var dy = tc.clientY - s.y0;
      if (Math.abs(dx) < SWIPE_MIN) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.4) return;
      swipeSeen(dx > 0 ? 1 : -1, t);
      return;
    }
  }
  function onTouchCancel() { swipePtr = null; }

  /* ---------- подписка ---------- */
  if (window.PointerEvent) {
    listen(document, 'pointerdown', onPointerDown, PASSIVE);
    listen(document, 'pointermove', onPointerMove, PASSIVE);
    listen(document, 'pointerup', onPointerUp, PASSIVE);
    listen(document, 'pointercancel', onPointerCancel, PASSIVE);
  } else {
    listen(document, 'touchstart', onTouchStart, PASSIVE);
    listen(document, 'touchmove', onTouchMove, PASSIVE);
    listen(document, 'touchend', onTouchEnd, PASSIVE);
    listen(document, 'touchcancel', onTouchCancel, PASSIVE);
  }

  /* ---------- мини-API для проверки/демо ---------- */
  if (!RZ.shakeIt) {
    RZ.shakeIt = {
      trigger: function () { lastFire = -1e9; fire(); },
      count: function () { return count; }
    };
  }
})();
