/* RZ.audio: процедурный звук на Web Audio API, без аудиофайлов и библиотек.
   Мастер-цепочка: GainNode (0.9) → DynamicsCompressor (лимитер) → destination.
   Рецепты: формантный синтез «мяу», saw-LFO мурчание, шумовые взрывы с обломками,
   шлёпок с каплями, ретро-блипы формы, печать с АМ 42 Гц, «динь» колокольчика,
   тонкий гул VHS 50/100/150 Гц + шипение. Источник: docs/audio-research.md. */
(function () {
  'use strict';
  var RZ = window.RZ = window.RZ || {};

  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null;
  var master = null;
  var whiteBuf = null;
  var SR = 44100;
  var enabled = true;
  var unavailable = false;
  var lastAt = {};
  var curves = {};

  function throttle(key, ms) {
    if (!ctx) return true;
    var t = ctx.currentTime;
    if (lastAt[key] !== undefined && t - lastAt[key] < ms / 1000) return false;
    lastAt[key] = t;
    return true;
  }

  /* ---------- буферы шума и кривые дисторшна (один раз на контекст) ---------- */
  function makeNoiseBuffer(seconds) {
    var len = Math.max(1, Math.floor(SR * seconds));
    var buf = ctx.createBuffer(1, len, SR);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function noiseSrc(rate) {
    var src = ctx.createBufferSource();
    src.buffer = whiteBuf;
    if (rate && src.playbackRate) src.playbackRate.value = rate;
    return src;
  }
  function curve(k) {
    if (curves[k]) return curves[k];
    var n = 1024, a = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = i * 2 / (n - 1) - 1;
      a[i] = (1 + k) * x / (1 + k * Math.abs(x));
    }
    curves[k] = a;
    return a;
  }
  function shaper(k) {
    var s = ctx.createWaveShaper();
    s.curve = curve(k);
    s.oversample = '2x';
    return s;
  }

  function ensure() {
    if (!enabled) return false;
    if (!AC) { unavailable = true; return false; }
    try {
      if (!ctx) {
        ctx = new AC();
        SR = ctx.sampleRate || 44100;
        master = ctx.createGain();
        master.gain.value = 0.9;
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 6;
        comp.ratio.value = 12;
        comp.attack.value = 0.003;
        comp.release.value = 0.2;
        master.connect(comp);
        comp.connect(ctx.destination);
        whiteBuf = makeNoiseBuffer(2);
      }
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      return true;
    } catch (e) {
      unavailable = true;
      return false;
    }
  }

  /* ---------- хелперы узлов ---------- */
  function T() { return ctx.currentTime + 0.005; }
  function G(v, dst) {
    var g = ctx.createGain();
    g.gain.value = v;
    if (dst) g.connect(dst);
    return g;
  }
  function F(type, f, q) {
    var b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q || 1;
    return b;
  }
  function O(type, f, t) {
    var o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.start(t);
    return o;
  }
  function N(t, dur) {
    var s = noiseSrc();
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.02);
    return s;
  }
  function AD(p, t, a, peak, d) {
    p.setValueAtTime(0.0001, t);
    p.exponentialRampToValueAtTime(Math.max(0.0001, peak), t + a);
    p.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function expTo(p, v, t) {
    try { p.exponentialRampToValueAtTime(Math.max(0.0001, v), t); } catch (e) { p.setValueAtTime(v, t); }
  }

  /* ---------- UI-клик / поп / печать / динь ---------- */
  function click() {
    if (!throttle('click', 40) || !ensure()) return;
    var t = T();
    var g = G(0.0001, master);
    var o = O('square', 1800, t);
    AD(g.gain, t, 0.002, 0.15, 0.03);
    o.stop(t + 0.05);
    o.connect(F('highpass', 900, 1)).connect(g);
    N(t, 0.02).connect(G(0.12, master));
  }

  function pop() {
    if (!throttle('pop', 25) || !ensure()) return;
    var t = T();
    var f = 800 + Math.random() * 500;
    var o = O('sine', f, t);
    expTo(o.frequency, f * 0.42, t + 0.06);
    var g = G(0.0001, master);
    AD(g.gain, t, 0.005, 0.16, 0.08);
    o.stop(t + 0.11);
    o.connect(g);
  }

  function printSound(sec) {
    if (!throttle('print', 150) || !ensure()) return;
    var d = Math.max(0.25, Math.min(1.2, sec || 0.55));
    var t = T();
    var g = G(0.0001, master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.05);
    g.gain.setValueAtTime(0.14, t + d - 0.12);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    // стрекот принтера: АМ square 42 Гц
    var lfo = O('square', 42, t);
    var lg = G(0.085);
    lfo.connect(lg);
    lg.connect(g.gain);
    lfo.stop(t + d);
    N(t, d).connect(F('highpass', 900, 1)).connect(F('bandpass', 2600, 0.8)).connect(g);
    // щелчки головки каждые 70 мс
    for (var k = 0.02; k < d - 0.03; k += 0.07) {
      var tt = t + k;
      var cg = G(0.0001, master);
      AD(cg.gain, tt, 0.002, 0.07, 0.03);
      N(tt, 0.03).connect(F('bandpass', 1500 + Math.random() * 1500, 4)).connect(cg);
    }
  }

  function ding() {
    if (!throttle('ding', 80) || !ensure()) return;
    var t = T();
    [[1318, 0.22, 0.9, 1], [2637, 0.1, 0.45, 0.45], [3951, 0.045, 0.22, 0.2]].forEach(function (a) {
      var g = G(0.0001, master);
      AD(g.gain, t, 0.004, a[3], a[2]);
      O('sine', a[0], t).connect(g);
    });
    var o = O('triangle', 2637, t);
    var g2 = G(0.0001, master);
    AD(g2.gain, t, 0.002, 0.08, 0.05);
    o.stop(t + 0.08);
    o.connect(g2);
  }

  function sparkle() {
    if (!throttle('sparkle', 90) || !ensure()) return;
    var t = T();
    var fr = [1760, 2217, 2637, 3136];
    for (var i = 0; i < 3; i++) {
      var tt = t + i * 0.045;
      var g = G(0.0001, master);
      AD(g.gain, tt, 0.006, 0.07, 0.14);
      var o = O('sine', fr[(Math.random() * fr.length) | 0], tt);
      o.stop(tt + 0.2);
      o.connect(g);
    }
  }

  /* ---------- кот: мяу (формантный морфинг m-e-a-o-u), мурчание, шипение, рык, лапа ---------- */
  var FV = { m: [280, 900, 2300], e: [620, 2100, 2900], a: [900, 1500, 3100], o: [560, 1050, 2700], u: [360, 820, 2400] };
  var SEQ = [['m', 0], ['e', 0.14], ['a', 0.30], ['o', 0.50], ['u', 0.72], ['u', 1]];

  function meow(pitch) {
    if (!throttle('meow', 85) || !ensure()) return;
    pitch = Math.max(0.55, Math.min(1.8, (pitch || 1) * (0.94 + Math.random() * 0.12)));
    var t = T();
    var d = 0.78 / Math.sqrt(pitch);
    var k = pitch * 1.1;
    var f0 = 380 * pitch;
    var src = O('sawtooth', f0 * 0.78, t);
    var g = G(0.0001, master);
    src.frequency.exponentialRampToValueAtTime(f0 * 1.22, t + d * 0.35);
    src.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.05);
    g.gain.setTargetAtTime(0.3, t + 0.07, 0.09);
    g.gain.setTargetAtTime(0.0001, t + d * 0.74, 0.05);
    [[0, 4, 1], [1, 7, 0.65], [2, 10, 0.35]].forEach(function (cfg) {
      var i = cfg[0], q = cfg[1], w = cfg[2];
      var bp = F('bandpass', FV.m[i] * k, q);
      for (var j = 1; j < SEQ.length; j++) {
        bp.frequency.linearRampToValueAtTime(FV[SEQ[j][0]][i] * k, t + SEQ[j][1] * d);
      }
      bp.connect(G(w)).connect(g);
      src.connect(bp);
    });
    N(t, 0.12).connect(F('bandpass', 1800 * k, 2)).connect(G(0.08, g));
    src.stop(t + d + 0.1);
  }

  function purr(sec) {
    if (!throttle('purr', 500) || !ensure()) return;
    var d = Math.max(0.5, Math.min(4, sec || 1.6));
    var t = T();
    var rate = 24 + Math.random() * 5;
    var vol = 0.28;
    var am = G(0.0001, master);
    am.gain.setValueAtTime(0.0001, t);
    am.gain.linearRampToValueAtTime(vol, t + 0.25);
    am.gain.setValueAtTime(vol, t + d - 0.35);
    am.gain.linearRampToValueAtTime(0.0001, t + d);
    var body = O('sawtooth', rate, t);
    body.connect(F('lowpass', 480, 0.7)).connect(am);
    body.stop(t + d);
    var lfo = O('sine', 1.4, t);
    lfo.connect(G(vol * 0.3, am.gain));
    lfo.stop(t + d);
    var n = N(t, d);
    n.loop = true;
    n.connect(F('bandpass', 300, 1.2)).connect(G(vol * 0.3, am));
  }

  function hiss() {
    if (!throttle('hiss', 250) || !ensure()) return;
    var t = T();
    var g = G(0.0001, master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    N(t, 0.7).connect(F('highpass', 2400, 0.7)).connect(F('bandpass', 4500, 1.2)).connect(g);
  }

  function growl(sec) {
    if (!throttle('growl', 250) || !ensure()) return;
    var d = Math.max(0.3, Math.min(1, sec || 0.55));
    var t = T();
    var f = 70 + Math.random() * 25;
    var o = O('sawtooth', f, t);
    o.frequency.linearRampToValueAtTime(f * 1.15, t + d * 0.7);
    o.frequency.linearRampToValueAtTime(f * 0.9, t + d);
    o.stop(t + d);
    var g = G(0.0001, master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.35, t + 0.06);
    g.gain.setValueAtTime(0.35, t + d - 0.15);
    g.gain.linearRampToValueAtTime(0.0001, t + d);
    o.connect(F('lowpass', 520, 1)).connect(shaper(18)).connect(g);
    var lfo = O('sine', 28, t);
    lfo.connect(G(0.12, g.gain));
    lfo.stop(t + d);
    N(t, d).connect(F('bandpass', 400, 1)).connect(G(0.25, g));
  }

  function thump(power) {
    if (!throttle('thump', 60) || !ensure()) return;
    var vol = Math.max(0.1, Math.min(0.35, 0.35 * (power || 1)));
    var t = T();
    var o = O('sine', 120, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
    o.stop(t + 0.18);
    var g = G(0.0001, master);
    AD(g.gain, t, 0.008, vol, 0.16);
    o.connect(g);
    var ng = G(0.0001, master);
    AD(ng.gain, t, 0.004, vol * 0.5, 0.05);
    N(t, 0.05).connect(F('lowpass', 320, 1)).connect(ng);
  }

  /* ---------- взрыв / разлёт на пиксели и кровавый шлёпок ---------- */
  function explosion(power) {
    if (!throttle('explosion', 85) || !ensure()) return;
    var p = Math.max(0.3, Math.min(1.5, power || 1));
    var t = T();
    var lp = F('lowpass', 5200, 1.1);
    lp.frequency.setValueAtTime(5200, t);
    lp.frequency.exponentialRampToValueAtTime(180, t + 0.45);
    var g = G(0.0001, master);
    AD(g.gain, t, 0.006, 0.5 * p, 0.58);
    N(t, 0.55).connect(lp).connect(g);
    var sub = O('sine', 95, t);
    sub.frequency.exponentialRampToValueAtTime(34, t + 0.36);
    sub.stop(t + 0.5);
    var sg = G(0.0001, master);
    AD(sg.gain, t, 0.008, 0.7 * Math.min(p, 1.2), 0.42);
    sub.connect(sg);
    var debris = 8 + ((Math.random() * 6) | 0);
    for (var i = 0; i < debris; i++) {
      var dt = 0.04 + Math.random() * 0.34;
      var len = 0.012 + Math.random() * 0.02;
      var cg = G(0.0001, master);
      AD(cg.gain, t + dt, 0.002, 0.14 * p * (1 - dt), len);
      N(t + dt, len).connect(F('bandpass', 1200 + Math.random() * 3800, 3)).connect(cg);
    }
  }

  function splatter(vol) {
    if (!throttle('splatter', 100) || !ensure()) return;
    var v = Math.max(0.1, Math.min(0.4, vol || 0.4));
    var t = T();
    var f = F('bandpass', 1900, 6);
    f.frequency.setValueAtTime(1900, t);
    f.frequency.exponentialRampToValueAtTime(240, t + 0.2);
    var g = G(0.0001, master);
    AD(g.gain, t, 0.012, v, 0.24);
    N(t, 0.25).connect(f).connect(g);
    for (var i = 0; i < 3; i++) {
      var dt = 0.1 + i * 0.06 + Math.random() * 0.04;
      var dg = G(0.0001, master);
      var o = O('sine', 380, t + dt);
      o.frequency.exponentialRampToValueAtTime(700 + Math.random() * 500, t + dt + 0.035);
      o.stop(t + dt + 0.07);
      AD(dg.gain, t + dt, 0.004, 0.12, 0.05);
      o.connect(dg);
    }
  }

  function noiseBurst(dur, vol) {
    if (!throttle('burst', 50) || !ensure()) return;
    var d = Math.max(0.05, Math.min(0.6, dur || 0.12));
    var v = Math.max(0.02, Math.min(0.5, vol || 0.15));
    var t = T();
    var lp = F('lowpass', 2200, 1);
    lp.frequency.setValueAtTime(2400, t);
    lp.frequency.exponentialRampToValueAtTime(240, t + d);
    var g = G(0.0001, master);
    AD(g.gain, t, 0.005, v * 1.6, d);
    N(t, d).connect(lp).connect(g);
    var o = O('sine', 150, t);
    o.frequency.exponentialRampToValueAtTime(55, t + d * 0.85);
    o.stop(t + d + 0.03);
    var og = G(0.0001, master);
    AD(og.gain, t, 0.005, v * 0.9, d);
    o.connect(og);
  }

  /* ---------- тяжёлый «бум» красной кнопки ---------- */
  function boom() {
    if (!throttle('boom', 150) || !ensure()) return;
    var t = T();
    var sub = O('sine', 90, t);
    sub.frequency.exponentialRampToValueAtTime(36, t + 0.45);
    sub.stop(t + 0.65);
    var sg = G(0.0001, master);
    AD(sg.gain, t, 0.006, 0.85, 0.6);
    sub.connect(sg);
    var sq = O('square', 60, t);
    sq.frequency.exponentialRampToValueAtTime(28, t + 0.45);
    sq.stop(t + 0.55);
    var qg = G(0.0001, master);
    AD(qg.gain, t, 0.006, 0.35, 0.5);
    sq.connect(shaper(12)).connect(F('lowpass', 220, 1)).connect(qg);
    var ng = G(0.0001, master);
    AD(ng.gain, t, 0.004, 0.16, 0.3);
    N(t, 0.3).connect(F('lowpass', 180, 1)).connect(ng);
  }

  /* ---------- whoosh при вращении 3D-кота ---------- */
  function whoosh(speed) {
    if (!throttle('whoosh', 110) || !ensure()) return;
    var s = Math.max(0.4, Math.min(2, speed || 1));
    var t = T();
    var d = 0.42 / Math.max(0.45, s);
    var bp = F('bandpass', 380 * s, 1.4);
    bp.frequency.setValueAtTime(380 * s, t);
    bp.frequency.linearRampToValueAtTime(1600 * s, t + d * 0.55);
    bp.frequency.exponentialRampToValueAtTime(600 * s, t + d);
    var g = G(0.0001, master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16 * Math.min(1.2, s), t + d * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    N(t, d).connect(bp).connect(g);
  }

  /* ---------- ретро-звуки формы ---------- */
  function retroNote(freq, tt, dur, vol, dist) {
    var o = O('square', freq, tt);
    o.stop(tt + dur + 0.03);
    var g = G(0.0001, master);
    AD(g.gain, tt, 0.005, vol, dur);
    var chain = F('lowpass', 3200, 1);
    if (dist) { o.connect(shaper(dist)).connect(chain); }
    else { o.connect(chain); }
    chain.connect(g);
  }

  function success() {
    if (!throttle('success', 150) || !ensure()) return;
    var t = T();
    [523, 659, 784, 1047].forEach(function (f, i) {
      retroNote(f, t + i * 0.065, 0.14, 0.22, 0);
    });
  }

  function error() {
    if (!throttle('error', 150) || !ensure()) return;
    var t = T();
    retroNote(196, t, 0.16, 0.22, 8);
    retroNote(147, t + 0.12, 0.22, 0.22, 8);
  }

  /* ---------- Петрович: отрыжка и пердёж (процедурно, без файлов).
     Ориентиры — из спектрального анализа реальных записей (docs/burp-fart-audio-research.md):
     B1–B4: F1≈470–690, F2≈1.1–1.5k, F3≈2.2–2.6k Гц, f0≈153–276 Гц, дрожь 26–53 Гц;
     F1–F6: энергия 150–600 Гц, пульсация 6.9–10.8 Гц, плавный дрейф вниз, LPF. ---------- */
  var PETR_OCTAVE = 0.5; // оба звука Петровича опущены на октаву вниз

  function burp() {
    if (!throttle('burp', 280) || !ensure()) return;
    var t = T();
    var d = 0.62 + Math.random() * 0.55;
    if (Math.random() < 0.18) d += 0.25;
    var f0 = (145 + Math.random() * 125) * PETR_OCTAVE; // B1–B3: 153–276 Гц → октава вниз
    var ff = 0.92 + Math.random() * 0.16;     // разброс формант
    var rough = (28 + Math.random() * 26) * PETR_OCTAVE; // быстрая дрожь 28–54 Гц → октава вниз
    var slow = (5 + Math.random() * 4) * PETR_OCTAVE;    // медленная 5–9 Гц → октава вниз
    var uf1 = 320 * ff * PETR_OCTAVE, ef1 = 590 * ff * PETR_OCTAVE;
    var uf2 = 780 * ff * PETR_OCTAVE, ef2 = 1320 * ff * PETR_OCTAVE;
    var uf3 = 2250 * ff * PETR_OCTAVE, ef3 = 2520 * ff * PETR_OCTAVE;

    // гортанный источник: пила с небольшим подъёмом и спадом
    var src = O('sawtooth', f0, t);
    src.frequency.setValueAtTime(f0 * 0.94, t);
    src.frequency.linearRampToValueAtTime(f0 * 1.06, t + d * 0.16);
    src.frequency.linearRampToValueAtTime(f0 * 0.9, t + d * 0.55);
    src.frequency.exponentialRampToValueAtTime(f0 * 0.72, t + d);

    // выходная огибающая
    var out = G(0.0001, master);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.5, t + 0.045);
    out.gain.linearRampToValueAtTime(0.43, t + d * 0.55);
    out.gain.linearRampToValueAtTime(0.34, t + d * 0.82);
    out.gain.exponentialRampToValueAtTime(0.0001, t + d);

    // внутренний микс с нерегулярной FM/AM-дрожью + лёгкий LPF на весь звук
    var tone = G(0.68);
    var burpLp = F('lowpass', 2600, 0.7);
    tone.connect(burpLp);
    burpLp.connect(out);
    var roughLfo = O('sine', rough, t);
    roughLfo.connect(G(f0 * 0.05, src.frequency));
    var amFast = G(0.2);
    roughLfo.connect(amFast);
    amFast.connect(tone.gain);
    roughLfo.stop(t + d + 0.06);
    var slowLfo = O('sine', slow, t);
    slowLfo.connect(G(f0 * 0.025, src.frequency));
    var amSlow = G(0.09);
    slowLfo.connect(amSlow);
    amSlow.connect(tone.gain);
    slowLfo.stop(t + d + 0.06);

    // формантный морфинг «у → ээээ»: три резонанса едут из «у» в открытое «э»
    var FORM = [
      { u: uf1, e: ef1, q: 5.0, vol: 0.86 },
      { u: uf2, e: ef2, q: 6.5, vol: 0.78 },
      { u: uf3, e: ef3, q: 8.0, vol: 0.3 }
    ];
    for (var fi = 0; fi < FORM.length; fi++) {
      var fm = FORM[fi];
      var bp = F('bandpass', fm.u, fm.q);
      bp.frequency.setValueAtTime(fm.u, t);
      bp.frequency.linearRampToValueAtTime(fm.u * 1.04, t + d * 0.1);
      bp.frequency.linearRampToValueAtTime(fm.e, t + d * (0.34 + fi * 0.02));
      bp.frequency.linearRampToValueAtTime(fm.e * 0.9, t + d);
      src.connect(bp).connect(G(fm.vol, tone));
    }

    // прямой гармонический путь + умеренный акцент на верх (после октавы вниз)
    var shaped = shaper(6);
    var bright = F('highshelf', 2200 * PETR_OCTAVE, 0.8);
    bright.gain.value = 4;
    src.connect(shaped).connect(bright).connect(G(0.16, tone));

    // «воздух» и высокие частоты: узкая полоса + лёгкий шумовой верх (всё ниже на октаву)
    var air = F('bandpass', 2400 * PETR_OCTAVE, 1.2);
    air.frequency.setValueAtTime(2400 * PETR_OCTAVE, t);
    air.frequency.linearRampToValueAtTime(3200 * PETR_OCTAVE, t + d * 0.5);
    air.frequency.linearRampToValueAtTime(2300 * PETR_OCTAVE, t + d);
    N(t, d).connect(air).connect(G(0.065, tone));
    N(t, d).connect(F('highpass', 3000 * PETR_OCTAVE, 0.8)).connect(G(0.025, tone));

    // низкий грудной подголосок (не основной тон, а лёгкая опора)
    var sub = O('square', f0 * 0.5, t + 0.02);
    sub.frequency.setValueAtTime(f0 * 0.5, t + 0.02);
    sub.frequency.exponentialRampToValueAtTime(f0 * 0.36, t + d);
    var subG = G(0.0001);
    subG.gain.setValueAtTime(0.0001, t + 0.02);
    subG.gain.linearRampToValueAtTime(0.09, t + 0.06);
    subG.gain.exponentialRampToValueAtTime(0.0001, t + d);
    sub.connect(F('lowpass', 420 * PETR_OCTAVE, 0.9)).connect(subG).connect(tone);
    sub.stop(t + d + 0.05);

    // короткий согласный призвук «б» на старте
    var bst = N(t, 0.045);
    var bstG = G(0.0001, master);
    AD(bstG.gain, t, 0.003, 0.2, 0.04);
    bst.connect(F('bandpass', (380 + Math.random() * 180) * PETR_OCTAVE, 2.2)).connect(bstG);

    src.stop(t + d + 0.06);
  }

  function fart() {
    if (!throttle('fart', 200) || !ensure()) return;
    var t = T();
    var d = 0.5 + Math.random() * 0.7;
    if (Math.random() < 0.14) d += 0.6;       // редкий протяжный вариант (F6 — 3.4 с)
    var f0 = (105 + Math.random() * 110) * PETR_OCTAVE;       // 105–215 Гц → октава вниз
    var flutRate = (6.5 + Math.random() * 5.0) * PETR_OCTAVE; // 6.5–11.5 Гц → октава вниз
    var fastRate = (24 + Math.random() * 34) * PETR_OCTAVE;   // 24–58 Гц → октава вниз
    var useFast = Math.random() < 0.65;

    var src = O('sawtooth', f0, t);
    // плавное плавание вниз: 1.08 → 0.62 от базы + медленный синус-дрейф
    src.frequency.setValueAtTime(f0 * 1.08, t);
    src.frequency.linearRampToValueAtTime(f0 * 1.0, t + d * 0.25);
    src.frequency.linearRampToValueAtTime(f0 * 0.82, t + d * 0.65);
    src.frequency.linearRampToValueAtTime(f0 * 0.62, t + d);
    var drift = O('sine', (1.4 + Math.random() * 1.0) * PETR_OCTAVE, t);
    drift.connect(G(f0 * 0.07, src.frequency));
    drift.stop(t + d + 0.06);

    var out = G(0.0001, master);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.46, t + 0.03);
    out.gain.linearRampToValueAtTime(0.4, t + d * 0.4);
    out.gain.linearRampToValueAtTime(0.28, t + d * 0.78);
    out.gain.exponentialRampToValueAtTime(0.0001, t + d);

    // общий LPF с плавным спуском среза вниз (октава вниз)
    var lpf = F('lowpass', 900 * PETR_OCTAVE, 1.1);
    var lpStart = (1100 + Math.random() * 400) * PETR_OCTAVE;
    lpf.frequency.setValueAtTime(lpStart, t);
    lpf.frequency.exponentialRampToValueAtTime(700 * PETR_OCTAVE, t + d * 0.35);
    lpf.frequency.exponentialRampToValueAtTime(380 * PETR_OCTAVE, t + d * 0.75);
    lpf.frequency.exponentialRampToValueAtTime(270 * PETR_OCTAVE, t + d);
    lpf.connect(out);

    // пульсация огибающей: медленная 6.5–11.5 Гц + опционально быстрая
    var am = G(0.68, lpf);
    var slowLfo = O('sine', flutRate, t);
    slowLfo.connect(G(0.3, am.gain));
    slowLfo.stop(t + d + 0.05);
    if (useFast) {
      var fastLfo = O('square', fastRate, t);
      fastLfo.connect(G(0.11, am.gain));
      fastLfo.stop(t + d + 0.04);
    }

    // основной путь: сатурация → LPF → AM (всё ниже на октаву)
    var bodyLp = F('lowpass', 650 * PETR_OCTAVE, 1.05);
    bodyLp.frequency.setValueAtTime(800 * PETR_OCTAVE, t);
    bodyLp.frequency.exponentialRampToValueAtTime(440 * PETR_OCTAVE, t + d * 0.45);
    bodyLp.frequency.exponentialRampToValueAtTime(300 * PETR_OCTAVE, t + d);
    src.connect(shaper(11)).connect(bodyLp).connect(am);

    // резонансный «пузырь», уходящий вниз (октава вниз)
    var bubF = (240 + Math.random() * 60) * PETR_OCTAVE;
    var bubble = F('bandpass', bubF, 2.4);
    bubble.frequency.setValueAtTime(bubF, t);
    bubble.frequency.exponentialRampToValueAtTime(95 * PETR_OCTAVE, t + d);
    src.connect(F('lowpass', 420 * PETR_OCTAVE, 0.8)).connect(bubble).connect(G(0.62, am));

    // шумовой «пффф»: bandpass → 120 Гц (всё ниже на октаву)
    var np = F('bandpass', 560 * PETR_OCTAVE, 1.5);
    np.frequency.setValueAtTime((500 + Math.random() * 200) * PETR_OCTAVE, t);
    np.frequency.exponentialRampToValueAtTime(120 * PETR_OCTAVE, t + d);
    var ng = G(0.0001);
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.24, t + 0.06);
    ng.gain.linearRampToValueAtTime(0.14, t + d * 0.7);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + d);
    N(t, d).connect(np).connect(ng).connect(am);

    // короткие «пук-пук» в хвосте (1–2 шт., тихо и через LPF)
    var puks = 1 + ((Math.random() * 2) | 0);
    for (var i = 0; i < puks; i++) {
      var tt = t + d * (0.58 + i * 0.16);
      if (tt >= t + d - 0.02) break;
      var pg = G(0.0001, am);
      AD(pg.gain, tt, 0.004, 0.12, 0.055);
      var po = O('sawtooth', f0 * (0.72 - i * 0.14), tt);
      po.frequency.exponentialRampToValueAtTime(f0 * 0.42, tt + 0.06);
      po.stop(tt + 0.09);
      po.connect(shaper(8)).connect(F('lowpass', 340 * PETR_OCTAVE, 1.0)).connect(pg);
    }
    src.stop(t + d + 0.05);
  }

  /* ---------- переключатель звука ---------- */
  function setEnabled(on) {
    enabled = !!on;
    if (enabled) {
      if (!ensure()) { enabled = false; return false; }
      if (ctx && ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) { /* ок */ } }
      if (master) {
        var t0 = ctx.currentTime;
        master.gain.cancelScheduledValues(t0);
        master.gain.setTargetAtTime(0.9, t0, 0.02);
      }
    } else if (ctx) {
      try {
        if (master) {
          var t1 = ctx.currentTime;
          master.gain.cancelScheduledValues(t1);
          master.gain.setTargetAtTime(0, t1, 0.02);
        }
        if (ctx.suspend && ctx.state === 'running') ctx.suspend();
      } catch (e) { /* ок */ }
    }
    return enabled;
  }
  function toggle() { return setEnabled(!enabled); }
  function isEnabled() { return enabled; }
  function isUnavailable() { return unavailable; }

  RZ.audio = {
    ensure: ensure,
    enabled: isEnabled,
    unavailable: isUnavailable,
    setEnabled: setEnabled,
    toggle: toggle,
    click: click,
    pop: pop,
    tick: pop,
    meow: meow,
    purr: purr,
    hiss: hiss,
    growl: growl,
    thump: thump,
    explosion: explosion,
    splatter: splatter,
    noiseBurst: noiseBurst,
    boom: boom,
    whoosh: whoosh,
    success: success,
    error: error,
    burp: burp,
    fart: fart,
    print: printSound,
    ding: ding,
    sparkle: sparkle
  };
})();

