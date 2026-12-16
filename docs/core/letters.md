# 🔤 letters.js — разъёб букв заголовка

> Режет заголовок `[data-line]` на буквы-спаны, сэмплирует каждую в пиксели через canvas и разлетает к хуям при наведении/клике.

**Файл:** [`js/letters.js`](../../js/letters.js) · **Ядро:** [← список модулей](README.md) · **Хаб:** [← документация](../README.md)

## Что делает

- Находит все `[data-line]` (строки hero-заголовка), разбивает текст на `<span class="letter">`, пробелы оставляет текстовыми узлами.
- Сэмплирует букву: `getBoundingClientRect`, `getComputedStyle`, рисует символ в offscreen-canvas и собирает координаты непрозрачных пикселей (шаг 4 px, на мобилке 5; лимит 420/200 точек).
- `shatter()` превращает букву в частицы `RZ.fx.addParticle`, помечает `.is-dead`, увеличивает счётчик `#destroyedCount`, сохраняет его в `sessionStorage` (`razebash_destroyed`) и возвращает букву через 750–1200 мс.
- Обработчики: `pointerenter` (мышь), `pointerdown` (тач), `click`; кнопка `#boomAll` разъёбывает все видимые буквы разом и добавляет тряску/конфетти/кровь/звук.
- Сбрасывает кэш точек при ресайзе и после `document.fonts.ready`.

## Публичный API / ключевые точки

- Boom-кнопка: `#boomAll`.
- Счётчик: `#destroyedCount` (+ `sessionStorage` ключ `razebash_destroyed`).
- Элементы букв: `.letter`, состояния `.is-dead`, `.is-back`, `.is-flash`.

## Кто использует

[Хаос-перегруз](../features/chaos-overdrive.md) · [Табло разъёба](../features/counter-board.md) · [Слово-пароль «РАЗЪЕБАШЬ»](../features/secret-word.md)

## Связанные модули ядра

[core.js](core.md) · [audio.js](audio.md) · [ui.js](ui.md)

## Навигация

[← Ядро](README.md) · [Хаб документации](../README.md) · [Каталог фич](../features/README.md) · [Архитектура](../architecture.md)

---

*Исходник: [`js/letters.js`](../../js/letters.js).* 
