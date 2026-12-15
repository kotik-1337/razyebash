/* RZ.cats: 8-битные коты — ходят, бегают, прыгают, монтируются, мяукают и разлетаются на пиксели */
(function () {
  'use strict';
  var RZ = window.RZ;
  /* ---------- 8-битные коты ---------- */
  var SPR = {
    stand: [
      '.....o....o.....',
      '....oBo..oBo....',
      '....oBBBBBBo....',
      '....oBeBBeBo....',
      '....oBBppBBo....',
      '..oooBBBBBBo....',
      '.oBBBBBBBBbo....',
      'oBoBBwwBBBbo....',
      'oBoBBwwBBBo.....',
      '.oBBBBBBBo......',
      '.oBo.oBo.oBo....',
      '.oo..oo..oo.....'
    ],
    mounted: [
      '.....o....o.....',
      '....oBo..oBo....',
      '....oBBBBBBo....',
      '....oBbBBbBo....',
      '....oBBppBBo....',
      '..oooBBBBBBo....',
      '.oBBBBBBBBbo....',
      'oBoBBwwBBBbo....',
      'oBoBBwwBBBo.....',
      '.oBBBBBBBo......',
      '.oBo.oBo.oBo....',
      '.oo..oo..oo.....'
    ],
    walk1: [
      '.....o....o.....',
      '....oBo..oBo....',
      '....oBBBBBBo....',
      '....oBeBBeBo....',
      '....oBBppBBo....',
      '..oooBBBBBBo....',
      '.oBBBBBBBBbo....',
      'oBoBBwwBBBbo....',
      'oBoBBwwBBBo.....',
      '.oBBBBBBBo......',
      '.oBo.oBo.oBo....',
      '.oo..oo..oo.....'
    ],
    walk2: [
      '.....o....o.....',
      '....oBo..oBo....',
      '....oBBBBBBo....',
      '....oBeBBeBo....',
      '....oBBppBBo....',
      '..oooBBBBBBo....',
      '.oBBBBBBBBbo....',
      'oBoBBwwBBBbo....',
      'oBoBBwwBBBo.....',
      '.oBBBBBBBo......',
      '..oBo.oBo.oBo...',
      '..oo..oo..oo....'
    ],
    run1: [
      '................',
      '.....o....o.....',
      '....oBBBBBBo....',
      '....oBeBBeBo....',
      '....oBBppBBo....',
      '..oooBBBBBBo....',
      '.oBBBBBBBBBbo...',
      'oBoBBwwBBBBbo...',
      '.oBBBBBBBBBo....',
      '..oBBBBBBBo.....',
      '..oBo.oBo.oBo...',
      '..oo..oo..oo....'
    ],
    run2: [
      '................',
      '.....o....o.....',
      '....oBBBBBBo....',
      '....oBeBBeBo....',
      '....oBBppBBo....',
      '..oooBBBBBBo....',
      '.oBBBBBBBBBbo...',
      'oBoBBwwBBBBbo...',
      '.oBBBBBBBBBo....',
      '.oBoBBBBBBo.....',
      'oBo..oBBo..oBo..',
      'oo....oo....oo..'
    ],
    jump: [
      '.....o....o.....',
      '....oBo..oBo....',
      '....oBBBBBBo....',
      '....oBeBBeBo....',
      '....oBBppBBo....',
      '..oooBBBBBBo....',
      '.oBBBBBBBBbo....',
      'oBoBBwwBBBbo....',
      'oBoBBwwBBBo.....',
      '.oBBBBBBBo......',
      '..oBBo.oBBo.....',
      '..oo....oo......'
    ]
  };
  var CAT_PALETTES = [
    { o: '#0b0910', B: '#ff8c2e', b: '#d96a12', w: '#ffe9c9', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#b9b3a6', b: '#8b857a', w: '#f5efe2', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#f5efe2', b: '#c9c2b4', w: '#ffffff', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#8f9bff', b: '#5668ff', w: '#e8ebff', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#c9ff36', b: '#8fd41c', w: '#f5efe2', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#2de2ff', b: '#0a8fb8', w: '#eaffff', e: '#17131f', p: '#ff4f93' },
    { o: '#0b0910', B: '#ff3dd0', b: '#b01a8a', w: '#ffe6fa', e: '#17131f', p: '#ffe600' },
    { o: '#0b0910', B: '#ffe600', b: '#c9a800', w: '#fff8c2', e: '#17131f', p: '#ff3d2a' },
    { o: '#0b0910', B: '#ff3d2a', b: '#a81f10', w: '#ffd9d2', e: '#17131f', p: '#ffe600' }
  ];
  var BLOOD_COLORS = ['#ff0033', '#ff1f4b', '#d90429', '#ff2a55', '#a3001a', '#ff4d6d'];
  var CAT_GROUND = 42;
  var catsStage = document.getElementById('catsStage');
  var catsDestroyedEl = document.getElementById('catsDestroyed');

  if (catsStage) {
    var cats = [];
    var catsActive = false;
    var catsRaf = 0;
    var catsLast = 0;
    var catsSmall = RZ.small;
    var catStageW = 0;
    var catStageH = 0;
    var catsDestroyed = 0;
    var mountPair = null;
    var SAY_TOP = ['мяу-у-у!', 'мур-р-р, блять!', 'ой, как хорошо!', 'мяу!'];
    var SAY_BOT = ['ой, блять…', 'мяу?!', 'ты чё творишь?', 'мур… ну ладно', 'ну ты и нахал'];
    try {
      var savedCats = window.sessionStorage.getItem('razebash_cats');
      if (savedCats && /^\d+$/.test(savedCats) && Number(savedCats) < 100000) catsDestroyed = Number(savedCats);
    } catch (e) { /* ок */ }
    if (catsDestroyedEl) catsDestroyedEl.textContent = String(catsDestroyed);

    function measureCats() {
      catStageW = catsStage.clientWidth;
      catStageH = catsStage.clientHeight;
    }

    function paintCat(cat) {
      var rowsS = SPR[cat.frame] || SPR.stand;
      var g = cat.g;
      g.clearRect(0, 0, 64, 48);
      var pal = cat.pal;
      for (var y = 0; y < 12; y++) {
        var row = rowsS[y];
        for (var x = 0; x < 16; x++) {
          var col = pal[row.charAt(x)];
          if (!col) continue;
          g.fillStyle = col;
          g.fillRect(x * 4, y * 4, 4, 4);
        }
      }
      cat.drawnFrame = cat.frame;
    }

    function paintIfNeeded(cat) {
      if (cat.drawnFrame !== cat.frame) paintCat(cat);
    }

    function placeCat(cat) {
      var baseTop = catStageH - CAT_GROUND - cat.hgt + 3;
      var top = baseTop - Math.round(cat.h);
      var tf = 'translate(' + Math.round(cat.x) + 'px,' + top + 'px)';
      if (cat.lastTf !== tf) {
        cat.lastTf = tf;
        cat.el.style.transform = tf;
      }
      var flip = cat.dir < 0;
      if (cat.flipped !== flip) {
        cat.flipped = flip;
        if (flip) cat.cv.classList.add('is-left');
        else cat.cv.classList.remove('is-left');
      }
    }

    function say(cat, text, ms) {
      cat.say.textContent = text;
      cat.el.classList.add('is-saying');
      window.clearTimeout(cat.sayT);
      cat.sayT = window.setTimeout(function () { cat.el.classList.remove('is-saying'); }, ms || 650);
    }

    function addCat(i) {
      var el = document.createElement('div');
      el.className = 'cat';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<span class="cat__say"></span><canvas class="cat__sprite" width="64" height="48"></canvas>';
      catsStage.appendChild(el);
      var cv = el.querySelector('canvas');
      var sayEl = el.querySelector('.cat__say');
      var scale = catsSmall ? 3 + Math.random() * 0.9 : 4 + Math.random() * 1.2;
      var cat = {
        el: el, cv: cv, g: cv.getContext('2d'), say: sayEl,
        pal: CAT_PALETTES[i % CAT_PALETTES.length],
        scale: scale,
        w: Math.round(16 * scale),
        hgt: Math.round(12 * scale),
        x: 20, dir: Math.random() < 0.5 ? 1 : -1,
        state: 'walk', timer: 1 + Math.random() * 2,
        frame: 'walk1', drawnFrame: '', animT: Math.random(),
        h: 0, vy: 0, jumpSpeed: 50,
        dead: false, sayT: 0, respawnT: 0, flipped: null,
        meowT: 3 + Math.random() * 5,
        pitch: 0.82 + Math.random() * 0.5,
        cooldown: 1 + Math.random() * 4,
        pair: null
      };
      el.style.width = cat.w + 'px';
      el.style.height = cat.hgt + 'px';
      el.addEventListener('click', function (e) {
        shatterCat(cat, e.clientX, e.clientY);
      });
      cats.push(cat);
      return cat;
    }

    function setupCats() {
      var want = catsSmall ? 6 : 11;
      mountPair = null;
      cats.forEach(function (c) {
        window.clearTimeout(c.sayT);
        window.clearTimeout(c.respawnT);
        if (c.el && c.el.parentNode) c.el.parentNode.removeChild(c.el);
      });
      cats = [];
      measureCats();
      for (var i = 0; i < want; i++) {
        var cat = addCat(i);
        cat.x = (i + 0.5) / want * Math.max(40, catStageW - cat.w) + (Math.random() - 0.5) * 18;
        cat.x = Math.max(4, Math.min(catStageW - cat.w - 4, cat.x));
        if (RZ.reduced) {
          cat.state = 'idle';
          cat.frame = 'stand';
        } else {
          cat.state = i % 4 === 1 ? 'run' : (i % 4 === 2 ? 'idle' : 'walk');
          cat.frame = cat.state === 'run' ? 'run1' : (cat.state === 'walk' ? 'walk1' : 'stand');
          cat.timer = 0.8 + Math.random() * 1.6;
        }
        paintCat(cat);
        placeCat(cat);
      }
    }

    function pickState(cat) {
      var r = Math.random();
      if (r < 0.42) {
        cat.state = 'walk';
        cat.timer = 1.2 + Math.random() * 2.2;
      } else if (r < 0.68) {
        cat.state = 'run';
        cat.timer = 0.7 + Math.random() * 1.1;
      } else if (r < 0.86) {
        cat.state = 'idle';
        cat.timer = 0.7 + Math.random() * 1.6;
        if (Math.random() < 0.45) say(cat, 'мур?', 800);
      } else {
        startJump(cat);
      }
    }

    function startJump(cat) {
      if (cat.h > 0) return;
      cat.jumpSpeed = cat.state === 'run' ? (catsSmall ? 110 : 150) : (catsSmall ? 40 : 60);
      cat.vy = (catsSmall ? 330 : 410) * (cat.state === 'run' ? 1.12 : 1) * (0.92 + Math.random() * 0.18);
      cat.state = 'jump';
      cat.timer = 1.2;
    }

    function tryMount(cat) {
      if (mountPair || cat.pair || cat.dead || cat.h > 0) return false;
      if (cat.state === 'jump' || cat.state === 'leap' || cat.state === 'mount' || cat.state === 'mounted') return false;
      var best = null;
      var bestD = 1e9;
      for (var i = 0; i < cats.length; i++) {
        var o = cats[i];
        if (o === cat || o.dead || o.pair || o.h > 0) continue;
        if (o.state === 'jump' || o.state === 'leap' || o.state === 'mount' || o.state === 'mounted') continue;
        var ad = Math.abs(o.x - cat.x);
        if (ad < cat.w * 0.7 || ad > 300) continue;
        if (ad < bestD) { bestD = ad; best = o; }
      }
      if (!best) return false;
      cat.dir = best.dir;
      var pair = {
        top: cat, bottom: best, phase: 'leap', t: 0, dur: 0.5,
        x0: cat.x, h0: cat.h || 0, dur2: 1.6 + Math.random() * 1.3, heartT: 0
      };
      cat.pair = pair;
      best.pair = pair;
      cat.state = 'leap';
      best.state = 'mounted';
      best.frame = 'mounted';
      best.timer = 99;
      mountPair = pair;
      say(cat, SAY_TOP[(Math.random() * SAY_TOP.length) | 0], 1000);
      say(best, SAY_BOT[(Math.random() * SAY_BOT.length) | 0], 1000);
      RZ.audio.meow(cat.pitch * 1.2);
      RZ.audio.meow(best.pitch * 0.9);
      return true;
    }

    function spawnHearts(top, bot) {
      var r = bot.cv.getBoundingClientRect();
      var x = r.left + r.width * (0.3 + Math.random() * 0.4);
      var y = r.top + r.height * (0.02 + Math.random() * 0.22);
      RZ.fx.addParticle(x, y, (Math.random() - 0.5) * 70, -70 - Math.random() * 100, -35, 0.992, 0.9 + Math.random() * 0.5, 5 + Math.random() * 4, Math.random() < 0.5 ? '#ff3d9a' : '#ff2a55');
      if (Math.random() < 0.6) {
        RZ.fx.addParticle(x + (Math.random() - 0.5) * 26, y, (Math.random() - 0.5) * 130, -50 - Math.random() * 90, -35, 0.992, 0.8 + Math.random() * 0.5, 4 + Math.random() * 3, '#ff00a8');
      }
      if (Math.random() < 0.35) RZ.audio.sparkle();
      RZ.fx.kick();
    }

    function breakPair(cat) {
      var p = mountPair;
      if (!p) return;
      mountPair = null;
      p.top.pair = null;
      p.bottom.pair = null;
      var other;
      if (p.top === cat) {
        other = p.bottom;
        other.state = 'walk';
        other.frame = 'walk1';
        other.timer = 0.8 + Math.random();
      } else {
        other = p.top;
        other.state = 'jump';
        other.vy = 0;
        other.jumpSpeed = 0;
        other.timer = 1;
      }
      other.cooldown = 3 + Math.random() * 2;
    }

    function updatePair(dt) {
      var p = mountPair;
      if (!p) return;
      var top = p.top;
      var bot = p.bottom;
      if (!top || !bot || top.dead || bot.dead) { breakPair(top && top.dead ? top : bot); return; }
      if (p.phase === 'leap') {
        p.t += dt;
        var s = Math.min(1, p.t / p.dur);
        var lx = bot.x - bot.dir * (bot.w * 0.58);
        top.x = p.x0 + (lx - p.x0) * s;
        top.h = p.h0 + (bot.hgt * 0.46 - p.h0) * s + Math.sin(s * Math.PI) * 44;
        top.dir = bot.dir;
        top.frame = 'jump';
        if (s >= 1) {
          p.phase = 'pose';
          p.t = 0;
          top.state = 'mount';
          bot.state = 'mounted';
          top.frame = 'jump';
          bot.frame = 'mounted';
          say(top, 'мяу-у-у!', 800);
          RZ.audio.purr();
        }
      } else if (p.phase === 'pose') {
        p.t += dt;
        bot.x += bot.dir * 12 * dt;
        if (bot.x < 4) { bot.x = 4; bot.dir = 1; }
        if (bot.x > catStageW - bot.w - 4) { bot.x = Math.max(4, catStageW - bot.w - 4); bot.dir = -1; }
        top.dir = bot.dir;
        top.x = bot.x - bot.dir * (bot.w * 0.58);
        top.h = bot.hgt * 0.46 + Math.sin(p.t * 14) * 1.6;
        top.frame = 'jump';
        bot.frame = 'mounted';
        p.heartT -= dt;
        if (p.heartT <= 0) {
          p.heartT = 0.16;
          spawnHearts(top, bot);
        }
        if (p.t >= p.dur2) {
          top.pair = null;
          bot.pair = null;
          top.state = 'jump';
          top.vy = 320;
          top.jumpSpeed = 110 * top.dir;
          top.timer = 1;
          top.cooldown = 5 + Math.random() * 3;
          bot.state = 'walk';
          bot.frame = 'walk1';
          bot.timer = 1 + Math.random();
          bot.cooldown = 5 + Math.random() * 3;
          say(bot, ['мяу…', 'мур, блять', 'ещё разок?', 'ну ты и нахал'][(Math.random() * 4) | 0], 800);
          RZ.audio.meow(bot.pitch);
          mountPair = null;
          return;
        }
      } else {
        breakPair(top);
        return;
      }
      paintIfNeeded(top);
      paintIfNeeded(bot);
      placeCat(top);
      placeCat(bot);
    }

    function catsTick(t) {
      catsRaf = 0;
      if (!catsActive || document.hidden) { catsLast = 0; return; }
      if (catsLast && t - catsLast < 32) { catsRaf = window.requestAnimationFrame(catsTick); return; }
      var dt = catsLast ? (t - catsLast) / 1000 : 0.016;
      if (dt > 0.06) dt = 0.06;
      catsLast = t;
      updatePair(dt);
      for (var i = 0; i < cats.length; i++) {
        var cat = cats[i];
        if (!cat || cat.dead) continue;
        if (cat.pair) continue;
        cat.cooldown = Math.max(0, (cat.cooldown || 0) - dt);
        cat.timer -= dt;
        if (cat.h > 0 || cat.vy > 0) {
          cat.h += cat.vy * dt;
          cat.vy -= 1350 * dt;
          if (cat.h <= 0) {
            cat.h = 0;
            cat.vy = 0;
            if (cat.state === 'jump') {
              cat.state = Math.random() < 0.5 ? 'walk' : 'idle';
              cat.timer = 0.6 + Math.random() * 1.4;
            }
            if (Math.random() < 0.5) {
              say(cat, ['мяу!', 'мур!', 'хоп!'][(Math.random() * 3) | 0], 600);
              RZ.audio.meow(cat.pitch);
            }
            RZ.audio.thump(0.4);
            RZ.confettiBurst(8, (function () { var r = cat.cv.getBoundingClientRect(); return r.left + r.width * 0.5; })(), (function () { var r = cat.cv.getBoundingClientRect(); return r.top + r.height * 0.85; })());
          }
        } else if (cat.timer <= 0) {
          if (cat.state === 'jump') { cat.state = 'walk'; cat.timer = 1 + Math.random(); }
          else pickState(cat);
        }
        if (!mountPair && cat.cooldown <= 0 && cat.h <= 0 && cat.state !== 'jump' && Math.random() < dt * 0.22) {
          if (tryMount(cat)) continue;
        }
        var speed = 0;
        if (cat.state === 'run') speed = catsSmall ? 120 : 160;
        else if (cat.state === 'walk') speed = 34;
        else if (cat.state === 'jump') speed = cat.jumpSpeed || 0;
        cat.x += cat.dir * speed * dt;
        if (cat.x < 4) { cat.x = 4; cat.dir = 1; }
        if (cat.x > catStageW - cat.w - 4) { cat.x = Math.max(4, catStageW - cat.w - 4); cat.dir = -1; }
        cat.animT += dt;
        if (cat.state === 'run') cat.frame = (cat.animT % 0.14) < 0.07 ? 'run1' : 'run2';
        else if (cat.state === 'walk') cat.frame = (cat.animT % 0.34) < 0.17 ? 'walk1' : 'walk2';
        else if (cat.state === 'jump' || cat.h > 0) cat.frame = 'jump';
        else cat.frame = 'stand';
        cat.meowT -= dt;
        if (cat.meowT <= 0) {
          cat.meowT = 4 + Math.random() * 6;
          if (Math.random() < 0.6) {
            say(cat, ['мяу!', 'мяу', 'мурр', 'МЯУ!'][(Math.random() * 4) | 0], 700);
            if (RZ.audio.enabled()) RZ.audio.meow(cat.pitch);
          }
        }
        paintIfNeeded(cat);
        placeCat(cat);
      }
      catsRaf = window.requestAnimationFrame(catsTick);
    }

    function startCats() {
      if (RZ.reduced || catsRaf || !catsActive || document.hidden) return;
      catsLast = 0;
      catsRaf = window.requestAnimationFrame(catsTick);
    }
    function stopCats() {
      if (catsRaf) { window.cancelAnimationFrame(catsRaf); catsRaf = 0; }
    }

    function shatterCat(cat, clickX, clickY) {
      if (cat.dead) return;
      if (cat.pair) breakPair(cat);
      if (RZ.reduced) {
        RZ.audio.meow(cat.pitch * 1.1);
        say(cat, 'мяу!', 500);
        return;
      }
      var r = cat.cv.getBoundingClientRect();
      var data = null;
      try { data = cat.g.getImageData(0, 0, 64, 48).data; } catch (e) { data = null; }
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var ox = (clickX !== undefined) ? clickX : cx;
      var oy = (clickY !== undefined) ? clickY : cy;
      var blockW = r.width / 16;
      var blockH = r.height / 12;
      var bloody = Math.random() < 0.45;
      if (data) {
        for (var by = 0; by < 12; by++) {
          for (var bx = 0; bx < 16; bx++) {
            var idx = ((by * 4 + 2) * 64 + (bx * 4 + 2)) * 4;
            if (data[idx + 3] < 110) continue;
            var px = r.left + (bx + 0.5) * blockW;
            var py = r.top + (by + 0.5) * blockH;
            var dx = px - ox;
            var dy = py - oy;
            var len = Math.sqrt(dx * dx + dy * dy) || 1;
            var ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.3;
            var useBlood = (bloody && Math.random() < 0.62) || Math.random() < 0.07;
            var sp = 130 + Math.random() * (useBlood ? 600 : 430);
            var col = useBlood ? BLOOD_COLORS[(Math.random() * BLOOD_COLORS.length) | 0] : ('rgb(' + data[idx] + ',' + data[idx + 1] + ',' + data[idx + 2] + ')');
            RZ.fx.addParticle(
              px, py,
              Math.cos(ang) * sp + (Math.random() - 0.5) * 150,
              Math.sin(ang) * sp - 170 - Math.random() * 250,
              1050, 0.986,
              0.65 + Math.random() * 0.75,
              Math.max(3, blockW * (0.8 + Math.random() * 0.55)) * (useBlood ? 1.15 : 1),
              col
            );
            if (Math.random() < 0.15) {
              RZ.fx.addParticle(
                px + (Math.random() - 0.5) * 8, py + (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 620, -120 - Math.random() * 380,
                1000, 0.985, 0.6 + Math.random() * 0.7, 2.5 + Math.random() * 4,
                useBlood ? BLOOD_COLORS[(Math.random() * BLOOD_COLORS.length) | 0] : RZ.BRIGHT[(Math.random() * RZ.BRIGHT.length) | 0]
              );
            }
          }
        }
      }
      if (bloody) {
        var drops = 20 + ((Math.random() * 28) | 0);
        for (var d = 0; d < drops && RZ.fx.canAdd(); d++) {
          var da = Math.random() * Math.PI * 2;
          var ds = 120 + Math.random() * 540;
          RZ.fx.addParticle(
            ox + (Math.random() - 0.5) * 18, oy + (Math.random() - 0.5) * 18,
            Math.cos(da) * ds, Math.sin(da) * ds - 130 - Math.random() * 200,
            1250, 0.985, 0.7 + Math.random() * 0.9,
            3 + Math.random() * 6,
            BLOOD_COLORS[(Math.random() * BLOOD_COLORS.length) | 0]
          );
        }
        RZ.bloodFlash(ox, oy);
        if (Math.random() < 0.65) RZ.shakeScreen();
      } else {
        RZ.confettiBurst(14, ox, oy);
      }
      RZ.fx.kick();
      RZ.audio.noiseBurst(0.2, 0.24);
      RZ.audio.explosion(0.8);
      if (bloody) RZ.audio.splatter();
      RZ.audio.meow(cat.pitch * 1.25);
      say(cat, bloody ? 'КРОВЬ!!! МЯУ!!!' : 'МЯУ!!!', 900);
      cat.dead = true;
      cat.pair = null;
      cat.frame = 'stand';
      cat.el.classList.add('is-dead');
      catsDestroyed += 1;
      if (catsDestroyedEl) catsDestroyedEl.textContent = String(catsDestroyed);
      try { window.sessionStorage.setItem('razebash_cats', String(catsDestroyed)); } catch (e) { /* ок */ }
      window.clearTimeout(cat.respawnT);
      cat.respawnT = window.setTimeout(function () {
        cat.dead = false;
        cat.pair = null;
        cat.h = 0;
        cat.vy = 0;
        cat.x = 10 + Math.random() * Math.max(10, catStageW - cat.w - 20);
        cat.dir = Math.random() < 0.5 ? 1 : -1;
        cat.state = Math.random() < 0.5 ? 'walk' : 'run';
        cat.timer = 1 + Math.random() * 1.5;
        cat.drawnFrame = '';
        cat.el.classList.remove('is-dead');
        cat.el.classList.add('is-back');
        window.setTimeout(function () { cat.el.classList.remove('is-back'); }, 340);
        say(cat, 'мяу!', 700);
        RZ.audio.meow(cat.pitch);
        if (RZ.reduced) { cat.frame = 'stand'; cat.state = 'idle'; }
        paintCat(cat);
        placeCat(cat);
      }, 1300 + Math.random() * 900);
    }

    function resizeCats() {
      measureCats();
      cats.forEach(function (cat) {
        cat.x = Math.max(4, Math.min(cat.x, Math.max(4, catStageW - cat.w - 4)));
        placeCat(cat);
      });
    }

    setupCats();

    if (!RZ.reduced && 'IntersectionObserver' in window) {
      var catsIO = new IntersectionObserver(function (en) {
        catsActive = en[0].isIntersecting;
        if (catsActive) startCats();
        else stopCats();
      }, { threshold: 0.05 });
      catsIO.observe(catsStage);
    } else if (!RZ.reduced) {
      catsActive = true;
      startCats();
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) startCats(); else stopCats();
    });

    window.addEventListener('resize', function () {
      resizeCats();
      var ns = !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
      if (ns !== catsSmall) {
        catsSmall = ns;
        setupCats();
      }
    });

    window.addEventListener('pagehide', stopCats);
  }

})();