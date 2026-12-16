/* RZ UI: звук/дождь, красная кнопка, отмазки, заявка, появление секций, 3D-наклон букв */
(function () {
  'use strict';
  var RZ = window.RZ = window.RZ || {};

  /* ---------- звук: вкл/выкл + разблокировка по первому жесту ---------- */
  var soundToggle = document.getElementById('soundToggle');
  function syncSoundBtn() {
    if (!soundToggle) return;
    var on = RZ.audio.enabled();
    soundToggle.textContent = on ? 'Звук: вкл' : 'Звук: выкл';
    soundToggle.setAttribute('aria-pressed', String(on));
  }
  if (soundToggle) {
    soundToggle.addEventListener('click', function () {
      var on = RZ.audio.setEnabled(!RZ.audio.enabled());
      syncSoundBtn();
      if (on) {
        RZ.audio.click();
      } else if (RZ.audio.unavailable()) {
        RZ.toast('Браузер не дал включить звук. Ну и хуй с ним.');
      }
    });
    syncSoundBtn();
  }
  document.addEventListener('pointerdown', function () { RZ.audio.ensure(); }, { passive: true });

  /* ---------- пиксельный дождь: вкл/выкл ---------- */
  var rainToggle = document.getElementById('rainToggle');
  function syncRainBtn() {
    if (!rainToggle) return;
    var on = RZ.rain.isOn();
    rainToggle.textContent = on ? 'Дождь: вкл' : 'Дождь: выкл';
    rainToggle.setAttribute('aria-pressed', String(on));
  }
  if (rainToggle) {
    syncRainBtn();
    rainToggle.addEventListener('click', function () {
      var on = RZ.rain.toggle();
      RZ.audio.click();
      syncRainBtn();
      RZ.toast(on ? 'Дождь включён. Лови пиксели, не боись — они не мокрые.' : 'Дождь выключен. Тишина, покой и подозрительно сухие пиксели.');
    });
  }

  /* ---------- кнопка-запретка ---------- */
  var redBtn = document.getElementById('redBtn');
  var redStatus = document.getElementById('redStatus');
  var redText = document.getElementById('redText');
  var redStage = 0;
  var RED_STATES = [
    {
      status: 'НЕ ЖМИ, БЛЯТЬ!',
      text: 'Тут нечего объяснять. Она красная, она большая, на ней написано «не нажимать». Ты уже тянешься к ней мышкой, мы знаем. И самое смешное — ты нажмёшь, даже если сейчас киваешь головой и говоришь «нет, блять, я не такой». Все так говорят, а потом сидят и жмут.',
      btn: 'НЕ НАЖИМАТЬ'
    },
    {
      status: 'НУ Я ЖЕ ГОВОРИЛ',
      text: 'Ты нажал. Кнопка обиделась и разъебалась на пиксели, а Петрович где-то в углу довольно хмыкнул. Теперь её нет, а осадочек и чувство вины остались — поздравляю, блять.',
      btn: 'ЛАДНО, ЕЩЁ РАЗ'
    },
    {
      status: 'ТЫ ЧЁ, НЕ ПОНЯЛ?',
      text: 'Вторая кнопка тоже разъебалась, в клочья. Это уже не случайность, а система, блять. Остановись, пока Петрович не записал тебя в должники и не начал начислять проценты твоими нервами.',
      btn: 'ТРЕТИЙ РАЗ'
    },
    {
      status: 'ВСЁ, ХВАТИТ',
      text: 'Кнопка устала и ушла на больничный, оставив вместо себя только нервный тик. Но буквы в заголовке ещё на месте — иди потыкай их, там веселее и никто не орёт. А хочешь совсем праздник — жми ещё раз, только потом не ной, что Петрович приходил.',
      btn: 'ВЕРНУТЬ КНОПКУ'
    }
  ];

  function burstRect(r, color, count) {
    if (RZ.reduced) return;
    var n = count || (RZ.small ? 70 : 130);
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    for (var i = 0; i < n && RZ.fx.canAdd(); i++) {
      var x = r.left + Math.random() * r.width;
      var y = r.top + Math.random() * r.height;
      var dx = x - cx;
      var dy = y - cy;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var sp = 200 + Math.random() * 540;
      RZ.fx.addParticle(
        x, y,
        (dx / len) * sp + (Math.random() - 0.5) * 220,
        (dy / len) * sp - 220 - Math.random() * 280,
        1100, 0.985,
        0.85 + Math.random() * 0.6,
        4 + Math.random() * 6,
        Math.random() < 0.25 ? RZ.COLORS.lime : color
      );
    }
    RZ.fx.kick();
  }

  redBtn.addEventListener('click', function () {
    var r = redBtn.getBoundingClientRect();
    burstRect(r, '#ff2a2a');
    redBtn.classList.remove('shake');
    void redBtn.offsetWidth;
    redBtn.classList.add('shake');
    RZ.audio.boom();
    RZ.audio.splatter();
    redStage = (redStage + 1) % RED_STATES.length;
    var st = RED_STATES[redStage];
    redStatus.textContent = st.status;
    redText.textContent = st.text;
    redBtn.textContent = st.btn;
    RZ.shakeScreen();
  });

  /* ---------- генератор отмазок ---------- */
  var EXCUSES = [
    'Я не опаздываю, я просто прихожу раньше следующего графика.',
    'Это не баг, это фича, блять.',
    'Я не забыл, я вытеснил. Память феноменальная, просто не для твоего поручения.',
    'Я бы сделал, но буквы разъебались. Не я виноват, такова физика.',
    'Не я это придумал, поэтому и спрашивай не меня. Я тут вообще мимо проходил, кофе нюхал.',
    'Сделаю, когда звёзды сойдутся. Астрономически — жди, блять.',
    'У меня был план, но он сгорел, как и всё хорошее в этом году.',
    'Я не работаю, я накапливаю потенциал.',
    'Сначала кофе, потом подвиги. Это не обсуждается.',
    'Я не проспал, я был недоступен в рабочее время.',
    'Это слишком небезопасно: ты просишь невозможного. Давай я лучше принесу тебе кофе, и мы оба сделаем вид.',
    'Не сегодня. И не завтра. И вообще я в отпуске, блять.',
    'Я в этом не виноват, я даже не в курсе, о чём речь.',
    'Мне сказали «до пятницы», а какую пятницу имели в виду — не уточнили.',
    'Я не опоздал, это совещание пришло слишком рано.',
    'Босс, я всё сделал, но в параллельной вселенной. Потеряли посылку.',
    'Отчёт съел кот. Нет, не пиксельный. Настоящий. Я не шучу, блять.',
    'Я сделал, но не сохранил. А потом случилось то, о чём мы не говорим.',
    'Не могу: у меня сегодня день защиты пиксельных котов.',
    'Я не забил хуй, я перевёл задачу в статус «философское ожидание». Статус согласован с Петровичем.',
    'У меня не дедлайн, у меня гороскоп: Меркурий в ретрограде, кот на клавиатуре, а я, блять, не в ресурсе.',
    'Я бы сделал, но у меня кот на клавиатуре. Пиксельный? Да, но принципиальный до пиздеца: лежит и не даёт печатать.',
    'Это не саботаж, это творческий поиск. Пока ищу — можешь не ждать, я всё равно найду не то, что ты просил.',
    'Мне не пришло уведомление. А если и пришло — я в тот момент спасал мир, устал и забыл, хули.',
    'Я всё помню, просто информация лежит в другом отделе, а я туда принципиально не хожу: там Петрович.',
    'Не орёл я, не орёл — я локально не в ресурсе, блять. Вернусь в ресурс в понедельник, ориентировочно к обеду.',
    'Сделаю, но не сегодня: сегодня я берегу нервы для более важных истерик. У меня по плану ещё скандал с самим собой.',
    'Начальник, это не провал, это стресс-тест вашего плана. План не прошёл, бывает. Петрович в курсе, он и тестировал.',
    'Я не ушёл с работы, я ушёл из чата. Работа осталась в надёжных руках — моих, но завтра и, возможно, не совсем моих.',
    'У меня сломался не процесс, а желание. Оно у меня одно, и его уже нет. Новое завезут в следующем квартале.',
    'Я сделал вчера, но в голове. Записывать не стал — думал, ты умеешь читать мысли, блять. Оказалось, нет.',
    'Это не мой косяк, это косяк Вселенной. Я просто арендатор помещения, в котором он случился, и аренду не платил.',
    'Ты сказал «по-быстрому». Быстро — это не про меня: я человек обстоятельный, почти тормоз, зато надёжный, блять.',
    'Не могу: у меня перегрев генератора отмазок. Он и так на пределе, видишь, что пишет? Дай ему остыть, Петрович уже вызван.'
  ];
  var excuseText = document.getElementById('excuseText');
  var excuseBtn = document.getElementById('excuseBtn');
  var excuseCopy = document.getElementById('excuseCopy');
  var lastExcuse = -1;

  excuseBtn.addEventListener('click', function () {
    var i = lastExcuse;
    while (EXCUSES.length > 1 && i === lastExcuse) i = (Math.random() * EXCUSES.length) | 0;
    lastExcuse = i;
    excuseText.textContent = '«' + EXCUSES[i] + '»';
    excuseText.classList.remove('excuse-pop');
    void excuseText.offsetWidth;
    excuseText.classList.add('excuse-pop');
    excuseCopy.disabled = false;
    RZ.audio.print();
  });

  excuseCopy.addEventListener('click', function () {
    if (lastExcuse < 0) return;
    var txt = EXCUSES[lastExcuse];
    function ok() {
      RZ.audio.ding();
      RZ.toast('Скопировано, блять. Пользуйся.');
    }
    function fail() {
      RZ.audio.error();
      RZ.toast('Не дали скопировать — перепиши руками, как в каменном веке. Мы в тебя верим.');
    }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var done = document.execCommand('copy');
        document.body.removeChild(ta);
        if (done) ok(); else fail();
      } catch (e) {
        fail();
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(ok, fallback);
    } else {
      fallback();
    }
  });

  /* ---------- заявка ---------- */
  var orderForm = document.getElementById('orderForm');
  var orderInput = document.getElementById('orderInput');
  var orderError = document.getElementById('orderError');
  var orderDone = document.getElementById('orderDone');
  var orderDoneText = document.getElementById('orderDoneText');
  var orderAgain = document.getElementById('orderAgain');

  orderForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var val = orderInput.value.trim();
    if (val.length < 2) {
      orderError.textContent = 'Пусто, блять! Напиши хоть пару букв — есть что разъебать. Петрович пустоту не уважает, он и так на грани.';
      orderError.hidden = false;
      orderInput.setAttribute('aria-invalid', 'true');
      orderInput.focus();
      RZ.audio.error();
      return;
    }
    orderError.hidden = true;
    orderInput.removeAttribute('aria-invalid');
    orderDoneText.textContent = 'Заявка «' + val + '» принята. Куда? В твою голову. Сервера тут нет, так что буквы пока целы — но уже нервничают, блять. Петрович взял на карандаш, но обещал не трогать до пятницы.';
    orderForm.hidden = true;
    orderDone.hidden = false;
    orderAgain.focus();
    RZ.audio.success();
    RZ.confettiBurst(24, RZ.W * 0.5, RZ.H * 0.55);
  });

  orderInput.addEventListener('input', function () {
    if (orderInput.getAttribute('aria-invalid') === 'true' && orderInput.value.trim().length >= 2) {
      orderInput.removeAttribute('aria-invalid');
      orderError.hidden = true;
    }
  });

  orderAgain.addEventListener('click', function () {
    orderInput.value = '';
    orderDone.hidden = true;
    orderForm.hidden = false;
    orderInput.focus();
    RZ.audio.click();
  });

  /* ---------- пиксельный дождь в подвале ---------- */
  var noBtn = document.getElementById('noBtn');
  noBtn.addEventListener('click', function () {
    RZ.audio.click();
    RZ.rain.burst();
    RZ.toast('Я же просил, блять. Ладно, держи дождь и не ной.');
  });

  /* ---------- появление секций ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!RZ.reduced && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 3D-наклон букв заголовка за мышкой ---------- */
  var heroTitleEl = document.getElementById('heroTitle');
  if (heroTitleEl && !RZ.reduced) {
    heroTitleEl.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = heroTitleEl.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      var ry = Math.max(-1, Math.min(1, nx * 2)) * 8;
      var rx = Math.max(-1, Math.min(1, ny * 2)) * -6;
      heroTitleEl.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
    });
    heroTitleEl.addEventListener('pointerleave', function () {
      heroTitleEl.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
    });
  }
})();
