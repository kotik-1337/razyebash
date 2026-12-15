# РАЗЪЕБАШЬ!

Лендинг, у которого буквы не выдержали: наведи мышь или ткни в букву заголовка — она разлетается на честные пиксели и собирается обратно.

Живёт тут: https://kotik-1337.github.io/razyebash/

## Структура

```
index.html        — разметка страницы (без инлайн-стилей и скриптов)
css/style.css     — все стили (3D-буквы, VHS/CRT, вырвиглазные цвета, мобильная вёрстка)
fonts/            — Sofia Sans и Sofia Sans Extra Condensed Black (woff2, кириллица + латиница)
js/core.js        — неймспейс RZ, FX-частицы на #fx, тост, тряска, кровь, конфетти, 3D-наклон букв
js/audio.js       — процедурный звук на Web Audio API (без файлов): формантное мяу m-e-a-o-u, мурчание,
                    взрыв с обломками, шлёпок с каплями, бум, whoosh, печать, динь, ретро-блипы (без фонового гула)
js/letters.js     — разбор заголовка на буквы, сэмплирование в пиксели, разлёт
js/cats.js        — 8-битные коты: 11/6 штук, ходьба/бег/прыжки, монтаж, сердечки, кровавый разлёт
js/cat-model.js   — воксельная модель кота-статуэтки: сетка 23×21×32, ~3400 вокселей, ~2470 граней (слои-строки + палитра)
js/voxel3d.js     — воксельный 3D-кот на 2D-canvas (без WebGL): парсит RZ.catModel, автоцентровка и масштаб, фолбэк на старую кубическую модель
js/noise.js       — аналоговый ТВ-шум 100×100 → апскейл с адаптивной скоростью + пиксельный дождь вкл/выкл
js/ui.js          — кнопки «Звук»/«Дождь», красная кнопка, отмазки, заявка, reveal
js/feat/*.js      — 37 крышесносных фич (по одному модулю на фичу, подключаются в index.html после js/ui.js):
                    acidtide.js — Кислотный прилив; stickers.js — Липкие наклейки;
                    vhs-osd.js — VHS-OSD; meow-eq.js — Мяу-эквалайзер; bass-pulse.js — Бас-пульс;
                    decode-text.js — Пиксельный декодер; counter-board.js — Табло разъёба; street-cat.js — Кот-хулиган;
                    purr-cat3d.js — Погладь 3D-кота; tape-seek.js — Канал-перемотка; scroll-cat.js — Котоскролл (вертикальный скроллбар-радуга справа, кот на конце радуги);
                    traitor-btn.js — Кнопка-предатель; tail-cursor.js — Хвост за курсором; cat-stampede.js — Котопотоп;
                    protocol-x.js — Система пала; shake-it.js — Тряхни как грушу;
                    blood-trail.js — Кровоточащий курсор; target-lock.js — Прицел «Разъёб-3000»;
                    mute-mode.js — Режим «Тс-с-с»; drunk-headings.js — Пьяные заголовки; sweary-select.js — Переводчик с матом;
                    word-drop.js — Буквопад; claw-marks.js — Кошачьи царапки; cat-chase.js — Кот-охотник;
                    cat-context.js — Котий контекст; idle-catnap.js — Засыпающий сайт (храп-таймер);
                    ticker-riot.js — Тикер-бунт; secret-word.js — Слово-пароль «РАЗЪЕБАШЬ»; tab-runaway.js — Куда блять?;
                    price-slot.js — Слот-машина цен; excuse-overheat.js — Перегрев генератора отмазок;
                    typewriter-rain.js — Печатная машинка-пиздец; rgb-split.js — RGB-разлом; click-frenzy.js — Клик-бешенка;
                    chaos-overdrive.js — Хаос-перегруз; order-fireworks.js — Фейерверк заявки; copy-rage.js — «Скопировано, блять»
docs/audio-research.md — ресерч по процедурному аудио (рецепты и источники)
```

Подключение — классические `<script src="js/…">` в конце `<body>`, общее пространство имён `window.RZ`.
Поэтому страница работает и на GitHub Pages, и при открытии `index.html` двойным кликом по `file://`
(ES-модули на `file://` не грузятся).

## Звук

Звук включён по умолчанию (Web Audio создаётся лениво по первому жесту пользователя), тумблер — «Звук» в шапке.
Все звуки синтезируются из осцилляторов, шумовых буферов и фильтров; мастер-цепочка `GainNode → DynamicsCompressor`.

## Сборка single-file версии

Из модулей собирается один самодостаточный файл `razebash-landing.html` (для офлайна/двойного клика):

```
multitool-node --skill websites site.cjs bundle razyebash/index.html razebash-landing.html
multitool-node --skill websites site.cjs check razebash-landing.html
multitool-node --skill websites verify.cjs razyebash/index.html --actions actions.json
```


