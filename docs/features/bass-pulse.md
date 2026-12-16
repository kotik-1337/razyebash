# 🔊 Бас-пульс

> Лендинг дышит на басах: оборачивает громкие звуки RZ.audio, зажигает неоновую рамку по периметру и мини-саб «BASS N%» из 12 столбиков.

**Категория:** Звук и реакция на звук · **Файл:** [`js/feat/bass-pulse.js`](../../js/feat/bass-pulse.js) · **Хаб:** [← документация](../README.md)

## Что делает

- Проксирует `RZ.audio.boom/explosion/thump/whoosh/noiseBurst`: вызывает оригинал и поднимает импульс 0..1, который гаснет за ~700 мс.
- `requestAnimationFrame` ~30 fps двигает неоновую рамку по периметру (`z-index: 34`, `pointer-events: none`) — яркость/толщина зависят от импульса.
- В правом нижнем углу рисует мини-саб `BASS N%` из 12 столбиков; на `RZ.small` саб скрыт, остаётся только рамка.
- Отключается при `RZ.reduced`.

## Как триггерится

- Любой басовый звук через `RZ.audio` (`boom`, `explosion`, `thump`, `whoosh`, `noiseBurst`).

## Зависимости и DOM

Ядро и модули: [audio.js](../core/audio.md), [core.js](../core/core.md), [ui.js](../core/ui.md).

DOM-хуки и селекторы смотри в коде [`js/feat/bass-pulse.js`](../../js/feat/bass-pulse.js): фича сама создаёт свои узлы/канвасы и вешает обработчики, не требуя правок разметки (если не указано иное).

Звук: [audio.js](../core/audio.md), [исследование burp/fart](../burp-fart-audio-research.md).

## Связанные фичи

[Мяу-эквалайзер](meow-eq.md) · [Режим «Тс-с-с»](mute-mode.md) · [Хаос-перегруз](chaos-overdrive.md)

## Навигация

[← Каталог фич](README.md) · [Хаб документации](../README.md) · [Ядро](../core/README.md) · [Архитектура](../architecture.md)

---

*Файл: [`js/feat/bass-pulse.js`](../../js/feat/bass-pulse.js). Смотри также [исследование звуков Петровича](../burp-fart-audio-research.md), если фича звучит, и [архитектуру](../architecture.md), если она падает.*
