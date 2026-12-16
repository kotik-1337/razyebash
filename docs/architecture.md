# 🏗️ Архитектура, блять

[← В хаб документации](README.md) · [Каталог фич](features/README.md) · [Ядро](core/README.md)

## Что это за хуйня

`razyebash` — статический лендинг-хулиган без сборщиков, фреймворков и бэкенда. Один `index.html`, один `css/style.css`, папка `fonts/` и куча классических скриптов `js/*.js` + `js/feat/*.js`. Открывается двойным кликом (`file://`) и живёт на GitHub Pages. Интернет не нужен — всё синтезируется, рисуется и летает на месте.

## Поток загрузки

1. `index.html` подключает `css/style.css` (шрифты Sofia Sans / Sofia Sans Extra Condensed / Pixel5x7 через `@font-face`).
2. В конце `<body>` идут скрипты в строгом порядке:
   - [`js/core.js`](core/core.md) — `window.RZ`, частицы `#fx`, тост, тряска, конфетти;
   - [`js/audio.js`](core/audio.md) — процедурный Web Audio API;
   - [`js/letters.js`](core/letters.md) — разъёб букв заголовка;
   - [`js/cats.js`](core/cats.md) — 8-битные коты на дворе;
   - [`js/cat-model.js`](core/cat-model.md) → [`js/voxel3d.js`](core/voxel3d.md) — воксельный 3D-кот;
   - [`js/petrovich-model.js`](core/petrovich-model.md) → [`js/petrovich3d.js`](core/petrovich3d.md) — воксельный Петрович;
   - [`js/noise.js`](core/noise.md) — ТВ-шум и пиксельный дождь;
   - [`js/ui.js`](core/ui.md) — тумблеры, красная кнопка, отмазки, заявка, reveal;
   - 38 модулей `js/feat/*.js` — каждый сам вешает свои обработчики и рисует свои канвасы/панели.
3. Никаких ES-модулей: только `window.RZ` и DOM-события. Именно поэтому страница работает при открытии `file://` (модули бы отвалились по CORS).

## Секции `index.html`

| Секция / якорь | Что там |
|---|---|
| `#top` (hero) | Заголовок `[data-line]` из букв-пикселей, счётчик `#destroyedCount`, кнопка `#boomAll`, панель «Техника безопасности», кикер, подсказки |
| `#what` | Карточки «Чё за хуйня?»: разъёб на пиксели, мат, ноль интернета, кнопка-запретка |
| `#lore` | «Хуйня про Петровича» — лор из 4 карточек |
| `#cats` | «Кошачий двор»: `#catsStage` с 8-битными котами |
| `#stage3d` | 3D-кот: канвас `#cat3d`, кнопка `#spin3d`, счётчик `#spinCount` |
| `#petrovich` | Воксельный Петрович `#petr3d` + 2D-Скуфяра `#skufyara2d` |
| `#red` | Красная кнопка `#redBtn`, статус `#redStatus`, текст `#redText` |
| `#price` | Прайс, цены `.price__val` |
| `#excuses` | Генератор отмазок: `#excuseBtn`, `#excuseText`, `#excuseCopy` |
| `#faq` | «ЧаВо, блять» — раскрывающиеся `<details>` |
| `#order` | Форма заявки `#orderForm` / `#orderInput`, блок `#orderDone` |
| `.foot` | Подвал, `.foot__big`, кнопки `#noBtn` и «Наверх» |

Плюс тикеры `.ticker`, канвасы `#fx`, `#noisefx`, слои `.crt`, `.vhs`, `#bloodfx`, `#toast`.

## Общие механизмы

- **`window.RZ`** — единый неймспейс. Ядро даёт `RZ.fx`, `RZ.toast`, `RZ.shakeScreen`, `RZ.confettiBurst`, `RZ.bloodFlash`; звук — `RZ.audio`; коты — `RZ.cats`; буквы — `RZ.letters`; дождь/шум — `RZ.rain`/`RZ.noise`. Фичи дописывают свои `RZ.*` и DOM-обработчики.
- **Частицы** — общий пул на канвасе `#fx` через `RZ.fx.addParticle(x, y, vx, vy, g, drag, ttl, size, color)`; перед добавлением проверяй `RZ.fx.canAdd()`, после — `RZ.fx.kick()`.
- **Звук** — только Web Audio API, без файлов и библиотек: `RZ.audio.*`, см. [audio.js](core/audio.md) и [исследование звуков](burp-fart-audio-research.md). Реальные сэмплы лежат только в `docs/audio-research/samples/` для анализа и в рантайме не используются.
- **Режимы** — `RZ.reduced` (`prefers-reduced-motion`) и `RZ.small` (мобилка ≤ 700 px). Уважай их: анимации/частицы отключаются или упрощаются, звук и функциональность остаются.
- **Стили** — общий `css/style.css`; фичи часто добавляют свои `<style>`/классы с уникальными префиксами (`rzf-`, `rzdh-`, `rztr-`, `rztl-`, `rz-stickers`, `rzf-prog`, `rzct-` и т.д.). Не засирай чужие селекторы.
- **Canvas-слои** — у каждой крупной фичи свой канвас/оверлей: `#fx` (частицы), `#noisefx` (шум), 3D-коты/Петрович, `#skufyara2d`, скролл-кот, хвост курсора, прицел и т.д.

## Как добавить новую фичу

1. Создай `js/feat/my-feature.js` в IIFE, возьми `window.RZ` и проверь, что модуль ещё не подключён (защита по `id`).
2. Подключи его в конце `index.html`: `<script src="js/feat/my-feature.js?v=N"></script>`.
3. Вешай обработчики аккуратно: `passive` где можно, `cleanup` при `pagehide`, проверка `document.hidden`, `IntersectionObserver` для тяжёлых канвасов.
4. Уважай `RZ.reduced` и `RZ.small`.
5. Задокументируй в `docs/features/<slug>.md` и добавь ссылку в [каталог фич](features/README.md) и [хаб](README.md).
6. Подними `?v=N` у изменённых скриптов (сброс кэша) и проверь в браузере.

## Ловушки

- **Не ES-модули**: `type="module"` умрёт на `file://`.
- **Кэш**: без `?v=N` браузер может крутить старый JS после правок.
- **Тяжёлые циклы**: `requestAnimationFrame` только когда элемент видим и вкладка активна.
- **Чужие id**: не переиспользуй `#fx`, `#toast`, `#noisefx` под свои нужды — для своих канвасов создавай свои.
- **Клик по буквам/заголовкам**: многие фичи слушают клики на `h2`/`.ticker` (наклейки, тикеры, заголовки) — не удивляйся, если один клик запускает трёх разных тварей.

## См. также

- [Каталог фич](features/README.md)
- [Ядро](core/README.md)
- [Исследование звуков Петровича](burp-fart-audio-research.md)
- [Старый ресерч по аудио](audio-research.md)

---
[← В хаб документации](README.md) · [Каталог фич](features/README.md) · [Ядро](core/README.md)
