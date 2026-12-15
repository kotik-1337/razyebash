/* RZ feat #4: VHS-OSD «экранное меню видеомагнитофона» в правом верхнем углу */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.getElementById('rzf-osd')) return;

  var LABEL = {
    play: '\u25B6 PLAY',
    ff: '\u25B6\u25B6 FF \u00D72',
    rew: '\u25C0\u25C0 REW',
    pause: '\u275A\u275A PAUSE',
    rec: 'REC',
    nosignal: 'NO SIGNAL'
  };

  var CSS = [
    '#rzf-osd{position:fixed;right:14px;top:64px;z-index:35;pointer-events:none;font-family:var(--mono,Consolas,"Courier New",monospace);font-size:13px;font-weight:700;line-height:1.32;letter-spacing:.06em;color:#f5efe2;text-align:right;text-shadow:1px 0 rgba(255,0,90,.6),-1px 0 rgba(0,210,255,.6),0 1px 3px rgba(0,0,0,.95);-webkit-user-select:none;user-select:none;font-variant-numeric:tabular-nums}',
    '#rzf-osd .rzf-osd__row{display:block;white-space:nowrap}',
    '#rzf-osd .rzf-osd__meta{opacity:.94}',
    '#rzf-osd .rzf-osd__sp{margin-right:10px;padding:0 4px;border:1px solid rgba(245,239,226,.7);border-radius:2px;font-size:.85em;vertical-align:.06em}',
    '#rzf-osd .rzf-osd__date{margin-right:10px}',
    '#rzf-osd .rzf-osd__count{color:#c9ff36;text-shadow:0 1px 3px rgba(0,0,0,.95)}',
    '#rzf-osd .rzf-osd__dot{display:none;width:.62em;height:.62em;border-radius:50%;background:#ff2a2a;box-shadow:0 0 6px rgba(255,42,42,.9);margin-right:.45em;vertical-align:.06em;animation:rzf-osd-blink .8s steps(1,end) infinite}',
    '#rzf-osd.is-rec .rzf-osd__dot{display:inline-block}',
    '#rzf-osd.is-rec .rzf-osd__label{color:#ffd7d7}',
    '#rzf-osd .rzf-osd__bars{display:none;position:absolute;left:-10px;right:-10px;top:-5px;bottom:-5px;background:repeating-linear-gradient(0deg,rgba(245,239,226,.92) 0 2px,rgba(13,11,18,.96) 2px 5px,rgba(245,239,226,.4) 5px 7px,rgba(13,11,18,0) 7px 12px);animation:rzf-osd-glitch .12s steps(2,end) infinite}',
    '#rzf-osd.is-nosignal .rzf-osd__bars{display:block}',
    '#rzf-osd.is-nosignal .rzf-osd__label{animation:rzf-osd-flick .18s steps(2,end) 4}',
    '@keyframes rzf-osd-blink{0%,49%{opacity:1}50%,100%{opacity:.1}}',
    '@keyframes rzf-osd-glitch{0%{transform:translateY(0)}50%{transform:translateY(-2px)}100%{transform:translateY(2px)}}',
    '@keyframes rzf-osd-flick{0%,100%{opacity:1}50%{opacity:.45}}',
    '@media (max-width:700px){#rzf-osd{right:10px;font-size:10px;letter-spacing:.04em;line-height:1.25}#rzf-osd .rzf-osd__meta{display:none}}',
    '@media (prefers-reduced-motion:reduce){#rzf-osd .rzf-osd__dot{animation:none}#rzf-osd .rzf-osd__bars{display:none!important}#rzf-osd.is-nosignal .rzf-osd__label{animation:none}}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'rzf-osd-style';
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  var root = document.createElement('div');
  root.id = 'rzf-osd';
  root.className = 'rzf-osd';
  root.setAttribute('aria-hidden', 'true');

  var row1 = document.createElement('div');
  row1.className = 'rzf-osd__row rzf-osd__main';
  var dot = document.createElement('i');
  dot.className = 'rzf-osd__dot';
  var label = document.createElement('span');
  label.className = 'rzf-osd__label';
  label.textContent = LABEL.play;
  row1.appendChild(dot);
  row1.appendChild(label);

  var row2 = document.createElement('div');
  row2.className = 'rzf-osd__row rzf-osd__meta';
  var sp = document.createElement('span');
  sp.className = 'rzf-osd__sp';
  sp.textContent = 'SP';
  var date = document.createElement('span');
  date.className = 'rzf-osd__date';
  date.textContent = '01.01.1999';
  var count = document.createElement('span');
  count.className = 'rzf-osd__count';
  count.textContent = '0:00:00';
  row2.appendChild(sp);
  row2.appendChild(date);
  row2.appendChild(count);

  var bars = document.createElement('i');
  bars.className = 'rzf-osd__bars';

  root.appendChild(row1);
  root.appendChild(row2);
  root.appendChild(bars);
  document.body.appendChild(root);

  function setClass(el, name, on) {
    if (!el || !el.classList) return;
    if (on) el.classList.add(name);
    else el.classList.remove(name);
  }

  var base = 'play';
  var rec = false;
  var nosig = false;
  var nosigTimer = 0;
  var idleTimer = 0;

  function render() {
    var mode = 'play';
    if (nosig) mode = 'nosignal';
    else if (rec) mode = 'rec';
    else mode = base;
    var txt = LABEL[mode] || LABEL.play;
    if (label.textContent !== txt) label.textContent = txt;
    setClass(root, 'is-rec', mode === 'rec');
    setClass(root, 'is-nosignal', mode === 'nosignal');
    setClass(root, 'is-ff', mode === 'ff');
    setClass(root, 'is-rew', mode === 'rew');
    setClass(root, 'is-pause', mode === 'pause');
  }

  var topEl = document.querySelector('.top');
  function place() {
    var h = topEl ? topEl.offsetHeight : 0;
    if (!h) h = 56;
    root.style.top = (h + 8) + 'px';
  }
  place();
  render();

  /* ---------- шапка: не перекрывать, обновлять отступ ---------- */
  window.addEventListener('resize', place, { passive: true });
  window.addEventListener('load', place);
  window.setTimeout(place, 350);

  /* ---------- скролл: FF / REW / PAUSE с гистерезисом и успокоением 400 мс ---------- */
  var lastY = window.pageYOffset || 0;
  var lastT = 0;
  var IDLE = 400;

  function onScroll() {
    var now = Date.now();
    var y = window.pageYOffset || (document.documentElement ? document.documentElement.scrollTop : 0) || 0;
    var dy = y - lastY;
    var dt = lastT ? (now - lastT) : 16;
    if (dt <= 0) dt = 16;
    lastY = y;
    lastT = now;
    if (dy !== 0) {
      var ady = dy > 0 ? dy : -dy;
      var speed = ady / dt;
      var dir = dy > 0 ? 'ff' : 'rew';
      var th = (base === dir) ? 0.06 : 0.18;
      if (ady >= 24 || speed >= th) {
        if (base !== dir) {
          base = dir;
          if (!nosig) render();
        }
      }
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(function () {
        if (base !== 'pause') {
          base = 'pause';
          if (!nosig) render();
        }
      }, IDLE);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- наведение на кнопки/ссылки: ● REC ---------- */
  var HOT = 'a,.btn,.redbtn';
  function isHot(t) {
    var el = (t && t.nodeType === 1) ? t : (t && t.parentElement ? t.parentElement : null);
    if (!el) return false;
    if (el.closest) {
      try { return !!el.closest(HOT); } catch (err) { /* fallback ниже */ }
    }
    while (el && el !== document) {
      if (el.tagName === 'A') return true;
      var cn = el.className;
      if (typeof cn === 'string') {
        var pad = ' ' + cn + ' ';
        if (pad.indexOf(' btn ') > -1 || pad.indexOf(' redbtn ') > -1) return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  document.addEventListener('pointerover', function (e) {
    if (RZ.small) {
      if (rec) { rec = false; if (!nosig) render(); }
      return;
    }
    var hot = isHot(e.target);
    if (hot !== rec) {
      rec = hot;
      if (!nosig) render();
    }
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', function () {
    if (rec) { rec = false; if (!nosig) render(); }
  }, { passive: true });

  /* ---------- красная кнопка: NO SIGNAL на 0,7 с ---------- */
  var redBtn = document.getElementById('redBtn');
  if (redBtn) {
    redBtn.addEventListener('click', function () {
      if (RZ.small) return;
      nosig = true;
      rec = false;
      render();
      window.clearTimeout(nosigTimer);
      nosigTimer = window.setTimeout(function () {
        nosig = false;
        render();
      }, 700);
    }, { passive: true });
  }

  /* ---------- счётчик времени на странице ---------- */
  var t0 = Date.now();
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function tick() {
    var sec = Math.floor((Date.now() - t0) / 1000);
    if (sec < 0) sec = 0;
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    var txt = h + ':' + pad2(m) + ':' + pad2(s);
    if (count.textContent !== txt) count.textContent = txt;
  }
  tick();
  window.setInterval(tick, 1000);
})();
