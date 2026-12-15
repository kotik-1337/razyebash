/* RZ feat 25: КЛИК-БЕШЕНКА — 10 быстрых кликов за 2 с запускают радужный вертёж и тряску */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (document.documentElement.getAttribute('data-rzcf')) return;
  document.documentElement.setAttribute('data-rzcf', '1');

  var CSS = [
    '@keyframes rzcf-hue{0%{filter:hue-rotate(0deg) saturate(1.4)}100%{filter:hue-rotate(360deg) saturate(1.4)}}',
    '.rzcf-on #main{animation:rzcf-hue 1.5s linear 1}',
    '.rzcf-strobe{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:47;opacity:0;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.35),transparent 60%)}',
    '.rzcf-on .rzcf-strobe{animation:rzcf-flash 1.5s linear 1}',
    '@keyframes rzcf-flash{0%,100%{opacity:0}20%{opacity:.9}40%{opacity:.1}60%{opacity:.8}80%{opacity:.05}}',
    '.rzcf-on.rzcf-small .rzcf-strobe{animation:rzcf-flash-sm 1.5s linear 1}',
    '@keyframes rzcf-flash-sm{0%,100%{opacity:0}25%{opacity:.6}55%{opacity:.05}85%{opacity:.4}}'
  ].join('\n');

  var st = document.createElement('style');
  st.id = 'rzcf-style';
  st.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(st);

  var overlay = document.createElement('div');
  overlay.className = 'rzcf-strobe';
  overlay.setAttribute('aria-hidden', 'true');
  (document.body || document.documentElement).appendChild(overlay);

  var times = [];
  var lastFire = -1e9;
  var lastX = 0, lastY = 0;
  var endTimer = 0;

  function trigger() {
    var t = Date.now();
    if (t - lastFire < 4000) return;
    lastFire = t;
    times.length = 0;
    var reduced = !!RZ.reduced;
    if (reduced) {
      if (typeof RZ.toast === 'function') RZ.toast('ТЕБЕ ЧТО, ДЕЛАТЬ НЕХУЙ?');
      if (RZ.audio && typeof RZ.audio.click === 'function') RZ.audio.click();
      return;
    }
    var html = document.documentElement;
    html.classList.add('rzcf-on');
    if (RZ.small) html.classList.add('rzcf-small'); else html.classList.remove('rzcf-small');
    if (RZ.audio) {
      if (typeof RZ.audio.boom === 'function') { try { RZ.audio.boom(); } catch (e) {} }
    }
    if (typeof RZ.confettiBurst === 'function') {
      try { RZ.confettiBurst(80, lastX || (RZ.W || window.innerWidth) / 2, lastY || (RZ.H || window.innerHeight) / 2); } catch (e2) {}
    }
    if (typeof RZ.shakeScreen === 'function') { try { RZ.shakeScreen(); } catch (e3) {} }
    if (typeof RZ.toast === 'function') { try { RZ.toast('ТЕБЕ ЧТО, ДЕЛАТЬ НЕХУЙ?'); } catch (e4) {} }
    window.clearTimeout(endTimer);
    endTimer = window.setTimeout(function () {
      html.classList.remove('rzcf-on');
      html.classList.remove('rzcf-small');
    }, 1500);
  }

  document.addEventListener('pointerdown', function (e) {
    var t = Date.now();
    lastX = e.clientX || lastX;
    lastY = e.clientY || lastY;
    times.push(t);
    while (times.length && t - times[0] > 2000) times.shift();
    var limit = RZ.small ? 12 : 10;
    if (times.length >= limit) trigger();
  }, { passive: true });
})();
