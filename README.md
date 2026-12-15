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
                    взрыв с обломками, шлёпок с каплями, бум, whoosh, печать, динь, ретро-блипы, гул VHS
js/letters.js     — разбор заголовка на буквы, сэмплирование в пиксели, разлёт
js/cats.js        — 8-битные коты: 11/6 штук, ходьба/бег/прыжки, монтаж, сердечки, кровавый разлёт
js/voxel3d.js     — воксельный 3D-кот на 2D-canvas (без WebGL)
js/noise.js       — аналоговый ТВ-шум 100×100 → апскейл с адаптивной скоростью + пиксельный дождь вкл/выкл
js/ui.js          — кнопки «Звук»/«Дождь», красная кнопка, отмазки, заявка, reveal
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
