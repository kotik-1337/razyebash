# 🎛️ ui.js — кнопки, отмазки, заявка и reveal

> Главный диспетчер интерфейса: тумблеры звука и дождя, красная кнопка, генератор отмазок, форма заявки, появление секций и 3D-наклон заголовка.

**Файл:** [`js/ui.js`](../../js/ui.js) · **Ядро:** [← список модулей](README.md) · **Хаб:** [← документация](../README.md)

## Что делает

- Кнопки «Звук» (`#soundToggle`) и «Дождь» (`#rainToggle`): синхронизация подписи, `aria-pressed`, вызовы `RZ.audio` и `RZ.rain`.
- Красная кнопка `#redBtn`: четыре состояния `RED_STATES` (статус `#redStatus`, текст `#redText`, подпись кнопки), взрыв частиц, звук `boom`/`splatter`, тряска.
- Генератор отмазок: массив `EXCUSES`, кнопка `#excuseBtn`, вывод `#excuseText`, копирование `#excuseCopy` с fallback через `textarea` и тостами.
- Форма заявки `#orderForm`: валидация `#orderInput` (минимум 2 символа), ошибка `#orderError`, успешный блок `#orderDone` с `#orderDoneText`, кнопка `#orderAgain`, конфетти.
- Кнопка «Не нажимай, блять» `#noBtn` запускает `RZ.rain.burst()` и тост.
- Появление секций `.reveal` через `IntersectionObserver`, 3D-наклон `#heroTitle` за курсором (`pointermove`/`pointerleave`).

## Публичный API / ключевые точки

- Никаких экспортов наружу — модуль вешает обработчики на DOM при загрузке.
- Редактируемые массивы: `RED_STATES` (4 состояния красной кнопки), `EXCUSES` (34 отмазки).

## Кто использует

[Бас-пульс](../features/bass-pulse.md) · [«Скопировано, блять»](../features/copy-rage.md) · [Пиксельный декодер](../features/decode-text.md) · [Перегрев генератора отмазок](../features/excuse-overheat.md) · [Засыпающий сайт (храп-таймер)](../features/idle-catnap.md) · [Режим «Тс-с-с»](../features/mute-mode.md) · [Фейерверк заявки](../features/order-fireworks.md) · [Система пала](../features/protocol-x.md) · [Тряхни как грушу](../features/shake-it.md) · [Кнопка-предатель](../features/traitor-btn.md) · [Печатная машинка-пиздец](../features/typewriter-rain.md)

## Связанные модули ядра

[core.js](core.md) · [audio.js](audio.md) · [noise.js](noise.md) · [letters.js](letters.md)

## Навигация

[← Ядро](README.md) · [Хаб документации](../README.md) · [Каталог фич](../features/README.md) · [Архитектура](../architecture.md)

---

*Исходник: [`js/ui.js`](../../js/ui.js).* 
