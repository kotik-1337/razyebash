# 🧔 petrovich3d.js — 3D-Петрович на 2D-canvas

> Воксельный Скуфяра на `#petr3d`, по аналогии с 3D-котом: вращение мышкой/стрелками/инерцией и клики с отрыжкой или пердежом.

**Файл:** [`js/petrovich3d.js`](../../js/petrovich3d.js) · **Ядро:** [← список модулей](README.md) · **Хаб:** [← документация](../README.md)

## Что делает

- Парсит `RZ.petrovichModel`, строит грани и сортирует их по глубине; камера и масштаб как у кота.
- Управление: drag мышкой/пальцем, инерция, стрелки на канвасе, кнопка «Крутануть» `#spinPetr` (whoosh + burp + случайная реплика), счётчик `#petrSpinCount`, статус `#petr3dSay`.
- Клик без перетаскивания: верхняя половина фигуры (`py < 0.52 * height`, а также чередование при неоднозначности) — `RZ.audio.burp()`, нижняя — `RZ.audio.fart()`; кнопки `#petrBurpBtn` и `#petrFartBtn` делают то же явно; клавиши `Enter` и `Space` на канвасе.
- Экспортирует `RZ.petrovichStats` (faces 4418, voxels 5672, w/h/d, scale); `IntersectionObserver`/`visibilitychange` останавливают цикл вне экрана; `RZ.reduced` — статичный рендер.

## Публичный API / ключевые точки

- DOM: `#petr3d`, `#spinPetr`, `#petrSpinCount`, `#petr3dSay`, `#petrBurpBtn`, `#petrFartBtn`.
- Экспорт: `RZ.petrovichStats`.

## Кто использует

[2D-Скуфяра](../features/skufyara2d.md)

## Связанные модули ядра

[petrovich-model.js](petrovich-model.md) · [audio.js](audio.md) · [voxel3d.js](voxel3d.md) · [core.js](core.md)

## Навигация

[← Ядро](README.md) · [Хаб документации](../README.md) · [Каталог фич](../features/README.md) · [Архитектура](../architecture.md)

---

*Исходник: [`js/petrovich3d.js`](../../js/petrovich3d.js).* 
