# 🐱 voxel3d.js — 3D-кот на 2D-canvas без WebGL

> Рисует воксельного кота из `RZ.catModel` на `#cat3d`: сортировка видимых граней по глубине, вращение мышкой/стрелками/инерцией, кнопка «Крутануть» и мяуканье.

**Файл:** [`js/voxel3d.js`](../../js/voxel3d.js) · **Ядро:** [← список модулей](README.md) · **Хаб:** [← документация](../README.md)

## Что делает

- Строит словарь вокселей из `RZ.catModel` (или legacy-кубиков, если модель не загрузилась), отбрасывает невидимые грани и масштабирует модель под высоту 11 условных единиц.
- Рендер на 2D-canvas: проекция вершин, сортировка граней по средней глубине, заливка + обводка; `requestAnimationFrame` с ограничением ~30 fps.
- Управление: drag мышкой/пальцем (вращение + инерция), стрелки на `#cat3d`, кнопка `#spin3d` (случайный импульс + whoosh + meow), счётчик оборотов `#spinCount`, статус `#cat3dSay`.
- Клик без перетаскивания — `RZ.audio.meow()` и реплика кота; при `RZ.reduced` — статичный рендер без анимации; `IntersectionObserver` и `visibilitychange` останавливают цикл вне экрана.

## Публичный API / ключевые точки

- DOM: `#cat3d`, `#spin3d`, `#spinCount`, `#cat3dSay`.
- Экспортирует `RZ.catModelStats` (faces, voxels, w, h, d, scale).

## Кто использует

[Кот-охотник](../features/cat-chase.md) · [Погладь 3D-кота](../features/purr-cat3d.md)

## Связанные модули ядра

[cat-model.js](cat-model.md) · [audio.js](audio.md) · [core.js](core.md) · [petrovich3d.js](petrovich3d.md)

## Навигация

[← Ядро](README.md) · [Хаб документации](../README.md) · [Каталог фич](../features/README.md) · [Архитектура](../architecture.md)

---

*Исходник: [`js/voxel3d.js`](../../js/voxel3d.js).* 
