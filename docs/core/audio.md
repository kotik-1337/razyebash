# 🔊 audio.js — процедурный звук на Web Audio API

> Ноль аудиофайлов и библиотек: мяу, мурчание, взрывы, клики, печать, динь, отрыжка и пердёж синтезируются осцилляторами, шумом и фильтрами.

**Файл:** [`js/audio.js`](../../js/audio.js) · **Ядро:** [← список модулей](README.md) · **Хаб:** [← документация](../README.md)

## Что делает

- Лениво создаёт `AudioContext` по первому жесту (`ensure()`), мастер-цепочка: `GainNode(0.9)` → `DynamicsCompressor` (threshold −10, ratio 12) → `destination`.
- Патчит/использует белый шум из буфера (2 с), умеет `throttle(key, ms)` для защиты от спама и `setEnabled/toggle` с suspend/resume.
- Экспортирует `RZ.audio`: `click`, `pop`, `tick`, `meow`, `purr`, `hiss`, `growl`, `thump`, `explosion`, `splatter`, `noiseBurst`, `boom`, `whoosh`, `success`, `error`, `print`, `ding`, `sparkle`, `burp`, `fart`.
- `burp()` и `fart()` — процедурные звуки Петровича, настроенные по спектральному анализу реальных записей (см. `../burp-fart-audio-research.md`): форманты «у→ээээ», нерегулярная дрожь, высокие гармоники + лёгкий LPF у отрыжки; низкочастотный LPF, пульсация и плавный уход вниз у пердежа. Оба звука опущены на октаву вниз (`PETR_OCTAVE = 0.5`).
- Старый общий ресерч по процедурному аудио — `../audio-research.md`.

## Публичный API / ключевые точки

- `RZ.audio.ensure()` — создать/разбудить контекст.
- `RZ.audio.enabled()`, `setEnabled(on)`, `toggle()`, `unavailable()` — управление звуком.
- `RZ.audio.click()`, `pop()`, `tick()`, `meow(pitch)`, `purr()`, `hiss()`, `growl()`, `thump()`, `explosion()`, `splatter()`, `noiseBurst()`, `boom()`, `whoosh()`, `success()`, `error()`, `print(sec)`, `ding()`, `sparkle()`, `burp()`, `fart()`.

## Кто использует

[Бас-пульс](../features/bass-pulse.md) · [Кот-охотник](../features/cat-chase.md) · [Котопотоп](../features/cat-stampede.md) · [Хаос-перегруз](../features/chaos-overdrive.md) · [Кошачьи царапки](../features/claw-marks.md) · [Клик-бешенка](../features/click-frenzy.md) · [«Скопировано, блять»](../features/copy-rage.md) · [Перегрев генератора отмазок](../features/excuse-overheat.md) · [Засыпающий сайт (храп-таймер)](../features/idle-catnap.md) · [Мяу-эквалайзер](../features/meow-eq.md) · [Режим «Тс-с-с»](../features/mute-mode.md) · [Фейерверк заявки](../features/order-fireworks.md) · [Слот-машина цен](../features/price-slot.md) · [Система пала](../features/protocol-x.md) · [Погладь 3D-кота](../features/purr-cat3d.md) · [Котоскролл](../features/scroll-cat.md) · [Слово-пароль «РАЗЪЕБАШЬ»](../features/secret-word.md) · [Тряхни как грушу](../features/shake-it.md) · [2D-Скуфяра](../features/skufyara2d.md) · [Липкие наклейки](../features/stickers.md) · [Кот-хулиган](../features/street-cat.md) · [Канал-перемотка](../features/tape-seek.md) · [Прицел «Разъёб-3000»](../features/target-lock.md) · [Тикер-бунт](../features/ticker-riot.md) · [Кнопка-предатель](../features/traitor-btn.md) · [Печатная машинка-пиздец](../features/typewriter-rain.md) · [VHS-OSD](../features/vhs-osd.md) · [Буквопад](../features/word-drop.md)

## Связанные модули ядра

[core.js](core.md) · [ui.js](ui.md) · [cats.js](cats.md) · [petrovich3d.js](petrovich3d.md)

## Исследования и приложения

- [Спектральный анализ отрыжки и пердежа + графики/сэмплы](../burp-fart-audio-research.md)
- [Старый ресерч по процедурному аудио (мяу, взрывы, клики, шум)](../audio-research.md)
- [Папка аудио-приложений](../audio-research/)

## Навигация

[← Ядро](README.md) · [Хаб документации](../README.md) · [Каталог фич](../features/README.md) · [Архитектура](../architecture.md)

---

*Исходник: [`js/audio.js`](../../js/audio.js).* 
