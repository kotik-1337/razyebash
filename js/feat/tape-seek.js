/* RZ feat #11: КАНАЛ-ПЕРЕМОТКА — VHS-шторка при клике по якорям (tape seek) */
(function () {
  'use strict';
  var RZ = window.RZ;
  if (!RZ || typeof document === 'undefined') return;
  if (RZ.reduced) return;
  if (document.getElementById('rzf-tape')) return;
  if (!document.body) return;

  var FF = '\u25B8\u25B8 FF';
  var REW = '\u25C0\u25C0 REW';

  var CSS = [
    '#rzf-tape{position:fixed;left:0;top:0;right:0;bottom:0;z-index:43;pointer-events:none;overflow:hidden;opacity:0;visibility:hidden;background:rgba(9,7,13,.62);-webkit-user-select:none;user-select:none;contain:strict}',
    '#rzf-tape.is-on{visibility:visible;animation:rzf-tape-curtain 380ms ease-out forwards}',
    '#rzf-tape .rzf-tape__bands,#rzf-tape .rzf-tape__track,#rzf-tape .rzf-tape__gloss{position:absolute;display:block;pointer-events:none}',
    '#rzf-tape .rzf-tape__bands{left:-6%;right:-6%;top:-12%;bottom:-12%;opacity:.9;background:repeating-linear-gradient(0deg,rgba(245,239,226,.16) 0 2px,rgba(0,0,0,0) 2px 5px,rgba(245,239,226,.07) 5px 8px,rgba(0,0,0,.24) 8px 13px),repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 3px,rgba(0,0,0,0) 3px 11px)}',
    '#rzf-tape.is-on .rzf-tape__bands{animation:rzf-tape-run .3s linear infinite}',
    '#rzf-tape .rzf-tape__track{left:0;right:0;top:50%;height:46px;margin-top:-23px;opacity:.92;background:repeating-linear-gradient(0deg,rgba(245,239,226,.46) 0 2px,rgba(245,239,226,.1) 2px 4px,rgba(13,11,18,.55) 4px 9px,rgba(245,239,226,.28) 9px 11px);box-shadow:0 0 26px rgba(201,255,54,.32)}',
    '#rzf-tape.is-on .rzf-tape__track{animation:rzf-tape-track .44s steps(7,end) infinite}',
    '#rzf-tape .rzf-tape__gloss{top:-24%;bottom:-24%;width:130px;left:-200px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(245,239,226,.5),rgba(255,255,255,0));transform:skewX(-18deg);opacity:0}',
    '#rzf-tape.is-on .rzf-tape__gloss--a{animation:rzf-tape-gloss .34s linear infinite}',
    '#rzf-tape.is-on .rzf-tape__gloss--b{animation:rzf-tape-gloss .34s linear .17s infinite;opacity:.65}',
    '#rzf-tape.rzf-tape--short .rzf-tape__gloss{display:none}',
    '#rzf-tape .rzf-tape__osd{position:absolute;left:24px;bottom:26px;display:block;font-family:var(--mono,Consolas,"Courier New",monospace);font-size:clamp(20px,3.2vw,36px);font-weight:800;line-height:1;letter-spacing:.14em;color:#f5efe2;text-shadow:2px 0 rgba(255,0,90,.7),-2px 0 rgba(0,210,255,.7),0 2px 6px rgba(0,0,0,.95);white-space:nowrap}',
    '#rzf-tape .rzf-tape__label{display:inline-block}',
    '#rzf-tape.rzf-tape--ff .rzf-tape__label{color:#eaffb0}',
    '#rzf-tape.rzf-tape--rew .rzf-tape__label{color:#ffd9c2}',
    '@keyframes rzf-tape-curtain{0%{opacity:0}10%{opacity:.96}62%{opacity:.92}100%{opacity:0}}',
    '@keyframes rzf-tape-run{0%{transform:translateY(0)}100%{transform:translateY(13px)}}',
    '@keyframes rzf-tape-track{0%{transform:translateY(-34px)}50%{transform:translateY(18px)}100%{transform:translateY(-12px)}}',
    '@keyframes rzf-tape-gloss{0%{left:-200px;opacity:0}15%{opacity:.8}85%{opacity:.8}100%{left:110%;opacity:0}}',
    '@media (max-width:700px){#rzf-tape.is-on{animation-duration:280ms}#rzf-tape .rzf-tape__gloss{display:none}#rzf-tape .rzf-tape__osd{left:16px;bottom:20px;font-size:22px;letter-spacing:.1em}}',
    '@media (prefers-reduced-motion:reduce){#rzf-tape{display:none!important}}'
  ].join('\n');

  var style = document.createElement('style');
  style.id = 'rzf-tape-style';
  style.appendChild(document.createTextNode(CSS));
  (document.head || document.documentElement).appendChild(style);

  var root = document.createElement('div');
  root.id = 'rzf-tape';
  root.className = 'rzf-tape';
  root.setAttribute('aria-hidden', 'true');

  var bands = document.createElement('i');
  bands.className = 'rzf-tape__bands';
  bands.setAttribute('aria-hidden', 'true');

  var track = document.createElement('i');
  track.className = 'rzf-tape__track';
  track.setAttribute('aria-hidden', 'true');

  var glossA = document.createElement('i');
  glossA.className = 'rzf-tape__gloss rzf-tape__gloss--a';
  glossA.setAttribute('aria-hidden', 'true');

  var glossB = document.createElement('i');
  glossB.className = 'rzf-tape__gloss rzf-tape__gloss--b';
  glossB.setAttribute('aria-hidden', 'true');

  var osd = document.createElement('span');
  osd.className = 'rzf-tape__osd';
  var label = document.createElement('span');
  label.className = 'rzf-tape__label';
  label.textContent = FF;
  osd.appendChild(label);

  root.appendChild(bands);
  root.appendChild(track);
  root.appendChild(glossA);
  root.appendChild(glossB);
  root.appendChild(osd);
  document.body.appendChild(root);

  var timer = 0;

  function setClass(el, name, on) {
    if (!el || !el.classList) return;
    if (on) el.classList.add(name);
    else el.classList.remove(name);
  }

  function play(dir) {
    var short = !!RZ.small;
    var dur = short ? 280 : 380;
    var text = dir === 'rew' ? REW : FF;
    if (label.textContent !== text) label.textContent = text;

    setClass(root, 'rzf-tape--short', short);
    setClass(root, 'rzf-tape--ff', dir !== 'rew');
    setClass(root, 'rzf-tape--rew', dir === 'rew');

    window.clearTimeout(timer);
    setClass(root, 'is-on', false);
    /* перезапуск CSS-анимаций с нуля */
    void root.offsetWidth;
    try { root.style.animationDuration = dur + 'ms'; } catch (err) { /* ignore */ }
    setClass(root, 'is-on', true);

    timer = window.setTimeout(function () {
      setClass(root, 'is-on', false);
    }, dur + 40);

    if (RZ.audio && typeof RZ.audio.whoosh === 'function') {
      if (typeof RZ.audio.enabled !== 'function' || RZ.audio.enabled()) {
        try { RZ.audio.whoosh(1.1); } catch (err2) { /* ignore */ }
      }
    }
  }

  function findAnchor(node) {
    var el = node;
    if (el && el.nodeType !== 1) el = el.parentElement || el.parentNode;
    while (el && el !== document && el.nodeType === 1) {
      if (el.tagName === 'A' && el.getAttribute && el.getAttribute('href') !== null) return el;
      el = el.parentElement;
    }
    return null;
  }

  function resolveTarget(href) {
    var id = href.slice(1);
    var t = null;
    if (document.getElementById) {
      t = document.getElementById(id);
    }
    if (!t) {
      try {
        t = document.querySelector(href);
      } catch (err) { t = null; }
    }
    if (t && t.nodeType === 1) return t;
    try {
      var dec = decodeURIComponent(id);
      if (dec !== id) t = document.getElementById(dec);
    } catch (err2) { /* ignore */ }
    return (t && t.nodeType === 1) ? t : null;
  }

  function onClick(e) {
    if (!e || e.defaultPrevented) return;
    if (e.button && e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var a = findAnchor(e.target);
    if (!a) return;

    var href = a.getAttribute('href');
    if (!href || href.charAt(0) !== '#' || href.length < 2) return;
    if (href === '#top' && !document.getElementById('top')) return;

    var target = resolveTarget(href);
    if (!target) return;

    var rect = target.getBoundingClientRect();
    var dir = rect && rect.top < 0 ? 'rew' : 'ff';
    play(dir);
  }

  document.addEventListener('click', onClick, { passive: true });
})();
