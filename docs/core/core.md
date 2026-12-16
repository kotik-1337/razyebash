# 🧱 core.js — фундамент RZ

> Пространство имён window.RZ, канвас частиц #fx, тост, тряска экрана, кровь и конфетти. Вся остальная банда стоит на этом.

**Файл:** [`js/core.js`](../../js/core.js) · **Ядро:** [← список модулей](README.md) · **Хаб:** [← документация](../README.md)

## Что делает

- Создаёт глобальный неймспейс `window.RZ` и общие константы (`RZ.ACCENTS`, `RZ.BRIGHT`, `RZ.W`, `RZ.H`, `RZ.reduced`, `RZ.small`).
- Держит канвас `#fx` для общих пиксельных частиц: `RZ.fx.addParticle(x, y, vx, vy, g, drag, ttl, size, color)`, `RZ.fx.canAdd()`, `RZ.fx.kick()`.
- Показывает тосты через `#toast` (`RZ.toast(text)`), трясёт экран (`RZ.shakeScreen()`), мигает кровью (`RZ.bloodFlash()`), запускает конфетти (`RZ.confettiBurst()`).
- Экспортирует хелперы для 3D-наклона букв и общие утилиты, которыми пользуются почти все фичи.

## Публичный API / ключевые точки

- `RZ.fx.addParticle(...)`, `RZ.fx.canAdd()`, `RZ.fx.kick()` — общий пул частиц на `#fx`.
- `RZ.toast(text)` — всплывающее сообщение на `#toast`.
- `RZ.shakeScreen()` — CSS/transform-тряска страницы.
- `RZ.confettiBurst(n, x, y)` — залп конфетти.
- `RZ.bloodFlash(x, y)` — красная вспышка.
- `RZ.ACCENTS`, `RZ.BRIGHT`, `RZ.reduced`, `RZ.small` — палитры и флаги режимов.

## Кто использует

[Кислотный прилив](../features/acidtide.md) · [Бас-пульс](../features/bass-pulse.md) · [Кровоточащий курсор](../features/blood-trail.md) · [Кот-охотник](../features/cat-chase.md) · [Котий контекст](../features/cat-context.md) · [Котопотоп](../features/cat-stampede.md) · [Хаос-перегруз](../features/chaos-overdrive.md) · [Кошачьи царапки](../features/claw-marks.md) · [Клик-бешенка](../features/click-frenzy.md) · [«Скопировано, блять»](../features/copy-rage.md) · [Табло разъёба](../features/counter-board.md) · [Пиксельный декодер](../features/decode-text.md) · [Пьяные заголовки](../features/drunk-headings.md) · [Перегрев генератора отмазок](../features/excuse-overheat.md) · [Засыпающий сайт (храп-таймер)](../features/idle-catnap.md) · [Мяу-эквалайзер](../features/meow-eq.md) · [Режим «Тс-с-с»](../features/mute-mode.md) · [Фейерверк заявки](../features/order-fireworks.md) · [Слот-машина цен](../features/price-slot.md) · [Система пала](../features/protocol-x.md) · [Погладь 3D-кота](../features/purr-cat3d.md) · [RGB-разлом](../features/rgb-split.md) · [Котоскролл](../features/scroll-cat.md) · [Слово-пароль «РАЗЪЕБАШЬ»](../features/secret-word.md) · [Тряхни как грушу](../features/shake-it.md) · [2D-Скуфяра](../features/skufyara2d.md) · [Липкие наклейки](../features/stickers.md) · [Кот-хулиган](../features/street-cat.md) · [Переводчик с матом](../features/sweary-select.md) · [Куда блять?](../features/tab-runaway.md) · [Хвост за курсором](../features/tail-cursor.md) · [Канал-перемотка](../features/tape-seek.md) · [Прицел «Разъёб-3000»](../features/target-lock.md) · [Тикер-бунт](../features/ticker-riot.md) · [Кнопка-предатель](../features/traitor-btn.md) · [Печатная машинка-пиздец](../features/typewriter-rain.md) · [VHS-OSD](../features/vhs-osd.md) · [Буквопад](../features/word-drop.md)

## Связанные модули ядра

[ui.js](ui.md) · [audio.js](audio.md) · [letters.js](letters.md) · [cats.js](cats.md)

## Навигация

[← Ядро](README.md) · [Хаб документации](../README.md) · [Каталог фич](../features/README.md) · [Архитектура](../architecture.md)

---

*Исходник: [`js/core.js`](../../js/core.js).* 
