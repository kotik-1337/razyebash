/* RZ.noise + RZ.rain: аналоговый ТВ-шум (100×100 → апскейл) и пиксельный дождь с вкл/выкл */
(function () {
  'use strict';
  var RZ = window.RZ = window.RZ || {};

  /* ---------- аналоговый телевизионный снег: генерим 100×100, растягиваем CSS ---------- */
  var noiseCv = document.getElementById('noisefx');
  var noiseInterval = 33;
  var frameAvg = 16.7;
  var noiseActive = false;
  var noiseRaf = 0;
  var noiseLast = 0;
  var frameLast = 0;
  var NW = 100, NH = 100;

  if (noiseCv && !RZ.reduced) {
    noiseCv.width = NW;
    noiseCv.height = NH;
    var nctx = noiseCv.getContext('2d');
    var img = nctx.createImageData(NW, NH);
    var buf = img.data;
    for (var a = 3; a < buf.length; a += 4) buf[a] = 255;
    noiseActive = true;

    var nframe = function (t) {
      noiseRaf = 0;
      if (document.hidden) return;
      // средняя длительность кадра rAF: если fps высокий — снег обновляется быстрее
      if (frameLast) {
        var fdt = t - frameLast;
        if (fdt > 0 && fdt < 200) frameAvg += (fdt - frameAvg) * 0.08;
      }
      frameLast = t;
      if (frameAvg < 18) noiseInterval = 28;
      else if (frameAvg < 26) noiseInterval = 50;
      else noiseInterval = 90;

      if (t - noiseLast < noiseInterval) {
        noiseRaf = window.requestAnimationFrame(nframe);
        return;
      }
      noiseLast = t;
      var len = buf.length;
      for (var i = 0; i < len; i += 4) {
        var v = Math.random() < 0.45 ? 0 : ((Math.random() * 255) | 0);
        buf[i] = v;
        buf[i + 1] = v;
        buf[i + 2] = v;
      }
      if (Math.random() < 0.45) {
        var y0 = (Math.random() * (NH - 4)) | 0;
        var hh = 1 + ((Math.random() * 3) | 0);
        var x0 = (Math.random() * NW) | 0;
        var ww = 14 + ((Math.random() * 48) | 0);
        var tint = Math.random();
        for (var y = y0; y < Math.min(NH, y0 + hh); y++) {
          for (var x = x0; x < Math.min(NW, x0 + ww); x++) {
            var k = (y * NW + x) * 4;
            var vv = 180 + ((Math.random() * 75) | 0);
            buf[k] = tint < 0.5 ? vv : (tint < 0.75 ? 255 : 40);
            buf[k + 1] = tint < 0.5 ? vv : 60;
            buf[k + 2] = tint < 0.5 ? vv : 220;
          }
        }
      }
      nctx.putImageData(img, 0, 0);
      noiseRaf = window.requestAnimationFrame(nframe);
    };
    window.requestAnimationFrame(nframe);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && noiseActive && !noiseRaf) {
        frameLast = 0;
        noiseLast = 0;
        noiseRaf = window.requestAnimationFrame(nframe);
      }
    });
  }

  RZ.noise = {
    interval: function () { return noiseInterval; },
    frameMs: function () { return frameAvg; },
    size: NW
  };

  /* ---------- пиксельный дождь: вкл/выкл ---------- */
  var RAIN_KEY = 'razebash_rain';
  var rainOn = true;
  try {
    rainOn = window.localStorage.getItem(RAIN_KEY) !== 'off';
  } catch (e) { rainOn = true; }

  var chaosTimer = 0;
  function chaosTick() {
    chaosTimer = 0;
    if (!rainOn || RZ.reduced) return;
    if (!document.hidden && RZ.fx.canAdd()) {
      var n = 6 + ((Math.random() * 11) | 0);
      for (var i = 0; i < n && RZ.fx.canAdd(); i++) {
        RZ.fx.addParticle(
          Math.random() * RZ.W,
          -8 - Math.random() * 40,
          (Math.random() - 0.5) * 80,
          30 + Math.random() * 120,
          160, 0.996,
          2.6 + Math.random() * 2.0,
          4 + Math.random() * 10,
          RZ.BRIGHT[(Math.random() * RZ.BRIGHT.length) | 0]
        );
      }
      RZ.fx.kick();
    }
    scheduleChaos();
  }
  function scheduleChaos() {
    if (!rainOn || RZ.reduced || chaosTimer) return;
    chaosTimer = window.setTimeout(chaosTick, 1400 + Math.random() * 1500);
  }
  function stopChaos() {
    if (chaosTimer) {
      window.clearTimeout(chaosTimer);
      chaosTimer = 0;
    }
  }
  function setRain(on) {
    rainOn = !!on;
    try { window.localStorage.setItem(RAIN_KEY, rainOn ? 'on' : 'off'); } catch (e) { /* ок */ }
    if (rainOn) scheduleChaos();
    else stopChaos();
    return rainOn;
  }
  function burst() {
    if (RZ.reduced) {
      RZ.toast('Дождь отключён в системе. Но ты всё равно нажал, а мы всё равно заметили.');
      return;
    }
    if (!rainOn) {
      RZ.toast('Пиксельный дождь выключен. Включи кнопкой «Дождь» в шапке — она там одна такая, с характером.');
      return;
    }
    var n = RZ.small ? 45 : 90;
    for (var i = 0; i < n && RZ.fx.canAdd(); i++) {
      RZ.fx.addParticle(
        Math.random() * RZ.W,
        -10 - Math.random() * RZ.H * 0.35,
        (Math.random() - 0.5) * 70,
        90 + Math.random() * 240,
        420, 0.995,
        2.4 + Math.random() * 1.3,
        6 + Math.random() * 10,
        RZ.ACCENTS[(Math.random() * RZ.ACCENTS.length) | 0]
      );
    }
    RZ.fx.kick();
    RZ.toast('Я же просил, блять. Ладно, держи пиксельный дождь.');
  }

  RZ.rain = {
    isOn: function () { return rainOn; },
    setEnabled: setRain,
    toggle: function () { return setRain(!rainOn); },
    burst: burst
  };

  scheduleChaos();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopChaos();
    else if (rainOn) scheduleChaos();
  });
})();
