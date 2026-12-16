# 🐈 cats.js — 8-битные коты на кошачьем дворе

> Орава пиксельных котов в `#catsStage`: ходят, бегают, прыгают, монтируются друг на дружку, мяукают и разлетаются на пиксели с кровью.

**Файл:** [`js/cats.js`](../../js/cats.js) · **Ядро:** [← список модулей](README.md) · **Хаб:** [← документация](../README.md)

## Что делает

- Создаёт `#catsStage` (или находит в разметке), рисует котов на отдельных канвасах 64×48 в 8-битной палитре (`CAT_PALETTES`).
- Количество котов уменьшено вдвое: **6 на десктопе**, **3 на мобильном** (`setupCats(): var want = catsSmall ? 3 : 6`).
- Состояния: `walk`, `run`, `idle`, `jump`, `leap`, `mount`, `mounted`; прыжки, погоня, монтаж пары с сердечками и обрывом пары; случайные «мур?» и мяуканье (`RZ.audio.meow`).
- Клик по коту вызывает `shatterCat(cat, x, y)`: частицы через `RZ.fx.addParticle`, примерно в половине случаев кровавый разлёт, счётчик `#catsDestroyed`, респавн через таймер.
- Активность только когда `#catsStage` в зоне видимости (`IntersectionObserver`), пауза при скрытой вкладке, перерасчёт при ресайзе; при `RZ.reduced` — статичные коты.

## Публичный API / ключевые точки

- DOM: `#catsStage`, `#catsDestroyed`.
- Классы: `.cat`, `.cat__say`, `.cat__sprite`.
- Палитры: `CAT_PALETTES`; фразы: `SAY_TOP`, `SAY_BOT` и др.

## Кто использует

[Кот-охотник](../features/cat-chase.md) · [Котий контекст](../features/cat-context.md) · [Котопотоп](../features/cat-stampede.md) · [Хаос-перегруз](../features/chaos-overdrive.md) · [Погладь 3D-кота](../features/purr-cat3d.md) · [Кот-хулиган](../features/street-cat.md) · [Куда блять?](../features/tab-runaway.md)

## Связанные модули ядра

[core.js](core.md) · [audio.js](audio.md) · [cat-model.js](cat-model.md) · [voxel3d.js](voxel3d.md)

## Навигация

[← Ядро](README.md) · [Хаб документации](../README.md) · [Каталог фич](../features/README.md) · [Архитектура](../architecture.md)

---

*Исходник: [`js/cats.js`](../../js/cats.js).* 
