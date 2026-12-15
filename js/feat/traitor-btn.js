/* RZ feat 13: кнопка-предатель — «Мне страшно» трусливо убегает от курсора, потом сдаётся */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ) return;

  var actions = document.querySelector('.hero__actions');
  var hero = document.querySelector('.hero');
  if (!actions || !hero) return;

  /* ссылка «Мне страшно» в hero: ищем по href, без выдуманных id */
  var links = actions.querySelectorAll('a[href="#what"]');
  var btn = links.length ? links[links.length - 1] : null;
  if (!btn) return;

  var TEXT_RUN = 'НЕ СЕГОДНЯ, БЛЯТЬ!';
  var TEXT_SURRENDER = 'ЛАДНО, ЖМИ';
  var MAX_DODGES = 3;
  var RADIUS = 70;
  var MARGIN_X = 8;
  var MARGIN_Y = 4;

  /* ---------- стили: только инжект, префикс rzf-traitor ---------- */
  var style = document.createElement('style');
  style.id = 'rzf-traitor-style';
  style.textContent = [
    '.rzf-traitor{will-change:transform;transition:transform .22s cubic-bezier(.2,.9,.2,1),background .15s,color .15s,border-color .15s,box-shadow .15s}',
    '.rzf-traitor--surrender{background:var(--lime,#c9ff36);border-color:var(--lime,#c9ff36);color:var(--ink,#0b0b0f)}',
    '.rzf-traitor--surrender:hover{background:var(--lime,#c9ff36);border-color:var(--lime,#c9ff36);color:var(--ink,#0b0b0f);box-shadow:4px 4px 0 var(--paper,#f5efe2)}',
    '.rzf-traitor__bubble{position:absolute;z-index:6;left:0;top:0;pointer-events:none;white-space:nowrap;font-family:var(--display,inherit);font-weight:900;font-size:.82rem;letter-spacing:.04em;line-height:1.1;padding:6px 11px;border-radius:999px;background:var(--paper,#f5efe2);color:var(--ink,#0b0b0f);border:2px solid var(--ink,#0b0b0f);box-shadow:3px 3px 0 var(--flame,#ff5b1a);opacity:0;transform:translate(-50%,4px) scale(.94);transition:opacity .15s ease,transform .15s ease}',
    '.rzf-traitor__bubble--on{opacity:1;transform:translate(-50%,0) scale(1)}',
    '@media (prefers-reduced-motion: reduce){.rzf-traitor,.rzf-traitor__bubble{transition:none}}'
  ].join('\n');
  if (!document.getElementById('rzf-traitor-style')) {
    (document.head || document.documentElement).appendChild(style);
  }

  btn.classList.add('rzf-traitor');

  var origText = btn.textContent;
  var tx = 0, ty = 0;
  var dodgeCount = 0;
  var surrendered = false;
  var rafId = 0;
  var px = 0, py = 0, hasPoint = false;
  var bubbleTimer = 0;
  var surrenderTimer = 0;
  var bubble = null;

  var canHover = !!(window.matchMedia && window.matchMedia('(hover: hover)').matches);
  var active = canHover && !RZ.reduced && !RZ.small;

  function soundPop() {
    try {
      if (RZ.audio && typeof RZ.audio.pop === 'function') RZ.audio.pop();
    } catch (err) { /* звук не обязателен */ }
  }

  function ensureBubble() {
    if (bubble) return bubble;
    if (!hero) return null;
    bubble = document.createElement('span');
    bubble.className = 'rzf-traitor__bubble';
    bubble.setAttribute('aria-hidden', 'true');
    bubble.textContent = TEXT_RUN;
    hero.appendChild(bubble);
    return bubble;
  }

  function hideBubble() {
    window.clearTimeout(bubbleTimer);
    bubbleTimer = 0;
    if (bubble) bubble.classList.remove('rzf-traitor__bubble--on');
  }

  function showBubble(text) {
    var b = ensureBubble();
    if (!b) return;
    var hr = hero.getBoundingClientRect();
    var br = btn.getBoundingClientRect();
    b.textContent = text;
    var half = Math.max(70, b.offsetWidth / 2);
    var cx = br.left + br.width / 2 - hr.left;
    var left = Math.max(half + 4, Math.min(hr.width - half - 4, cx));
    var top = br.top - hr.top - 34;
    if (top < 4) top = br.bottom - hr.top + 8;
    b.style.left = left.toFixed(1) + 'px';
    b.style.top = top.toFixed(1) + 'px';
    b.classList.remove('rzf-traitor__bubble--on');
    void b.offsetWidth;
    b.classList.add('rzf-traitor__bubble--on');
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(hideBubble, 900);
  }

  function clamp(v, lo, hi) {
    if (hi < lo) return (lo + hi) / 2;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function clampInsideHero(nx, ny, width, height) {
    var hr = hero.getBoundingClientRect();
    var br = btn.getBoundingClientRect();
    var baseLeft = br.left - tx;
    var baseTop = br.top - ty;
    var minX = hr.left + MARGIN_X - baseLeft;
    var maxX = hr.right - MARGIN_X - baseLeft - width;
    var minY = hr.top + MARGIN_Y - baseTop;
    var maxY = hr.bottom - MARGIN_Y - baseTop - height;
    return { x: clamp(nx, minX, maxX), y: clamp(ny, minY, maxY) };
  }

  function ptrDist(nx, ny, width, height, bx, by, w, h) {
    var ccx = bx + width / 2 + nx;
    var ccy = by + height / 2 + ny;
    var dx = ccx - px, dy = ccy - py;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function escape() {
    var br = btn.getBoundingClientRect();
    var bx = br.left - tx, by = br.top - ty;
    var w = br.width, h = br.height;
    var cx = bx + w / 2 + tx, cy = by + h / 2 + ty;
    var dx = cx - px, dy = cy - py;
    var len = Math.sqrt(dx * dx + dy * dy);
    var ux, uy;
    if (len < 0.01) {
      var a = Math.random() * Math.PI * 2;
      ux = Math.cos(a); uy = Math.sin(a);
    } else {
      ux = dx / len; uy = dy / len;
    }
    var dist = 70 + Math.random() * 60;
    var a1 = clampInsideHero(tx + ux * dist, ty + uy * dist, w, h);
    var a2 = clampInsideHero(tx - ux * dist, ty - uy * dist, w, h);
    var d1 = ptrDist(a1.x, a1.y, w, h, bx, by);
    var d2 = ptrDist(a2.x, a2.y, w, h, bx, by);
    var best = d1 >= d2 ? a1 : a2;
    tx = best.x; ty = best.y;
    btn.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)';
    dodgeCount++;
    showBubble(TEXT_RUN);
    soundPop();
    if (dodgeCount >= MAX_DODGES) {
      window.clearTimeout(surrenderTimer);
      surrenderTimer = window.setTimeout(surrender, 420);
    }
  }

  function surrender() {
    surrenderTimer = 0;
    if (surrendered) return;
    surrendered = true;
    tx = 0; ty = 0;
    btn.style.transform = 'none';
    btn.classList.add('rzf-traitor--surrender');
    btn.textContent = TEXT_SURRENDER;
    hideBubble();
  }

  function check() {
    rafId = 0;
    if (!hasPoint || surrendered) return;
    hasPoint = false;
    if (RZ.reduced || RZ.small) {
      if (tx || ty) {
        tx = 0; ty = 0;
        btn.style.transform = '';
      }
      return;
    }
    var r = btn.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var dx = cx - px, dy = cy - py;
    if (dx * dx + dy * dy < RADIUS * RADIUS) escape();
  }

  function onMove(e) {
    if (!e || e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    hasPoint = true;
    if (!rafId) rafId = window.requestAnimationFrame(check);
  }

  if (active) {
    actions.addEventListener('pointermove', onMove, { passive: true });
  }

  window.addEventListener('resize', function () {
    var now = canHover && !RZ.reduced && !RZ.small;
    if (now === active) return;
    active = now;
    if (active) {
      actions.addEventListener('pointermove', onMove, { passive: true });
    } else {
      actions.removeEventListener('pointermove', onMove);
      hasPoint = false;
      if (!surrendered && (tx || ty)) {
        tx = 0; ty = 0;
        btn.style.transform = '';
      }
      hideBubble();
    }
  }, { passive: true });

  /* на всякий случай: если текст когда-то сбросят — не трогаем href и клик */
  btn.setAttribute('data-rzf-traitor', surrendered ? 'surrender' : 'armed');
  void origText;
})();
