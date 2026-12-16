# 🎪 Каталог фич — 38 штук, блять

[← В хаб документации](../README.md) · [Архитектура](../architecture.md) · [Ядро](../core/README.md)

Каждая фича — отдельный модуль в `js/feat/`. Подключаются классическими `<script>` в конце `index.html` после `js/ui.js` и работают через общее пространство `window.RZ`. Ниже — все 38, сгруппированные по настроению.

## Звук и реакция на звук

Фичи, которые слушают Web Audio API, мигают от басов, строят спектр и наказывают за выключенный звук.

### 🔊 Бас-пульс

[Бас-пульс](bass-pulse.md) · файл [`js/feat/bass-pulse.js`](../../js/feat/bass-pulse.js)

Лендинг дышит на басах: оборачивает громкие звуки RZ.audio, зажигает неоновую рамку по периметру и мини-саб «BASS N%» из 12 столбиков.

Зависимости: [audio.js](../core/audio.md), [core.js](../core/core.md), [ui.js](../core/ui.md)

### 📊 Мяу-эквалайзер

[Мяу-эквалайзер](meow-eq.md) · файл [`js/feat/meow-eq.js`](../../js/feat/meow-eq.js)

Пиксельные столбики-спектр в левом нижнем углу: честный анализатор Web Audio или синтетический фолбэк от вызовов RZ.audio.

Зависимости: [audio.js](../core/audio.md), [core.js](../core/core.md)

### 🔇 Режим «Тс-с-с»

[Режим «Тс-с-с»](mute-mode.md) · файл [`js/feat/mute-mode.js`](../../js/feat/mute-mode.js)

Выключил звук — сайт теряет краски: `#main/.top/.foot` уходят в чёрно-белое, под шапкой появляется траурная табличка «[ ТИШО, БЛЯТЬ ] · ЗВУК ВЫКЛЮЧЕН».

Зависимости: [audio.js](../core/audio.md), [ui.js](../core/ui.md), [core.js](../core/core.md)

## Коты и Петрович-Скуфяра

Пиксельные коты, воксельные статуи, кошачьи меню и интерактивный 2D-Петрович.

### 🐾 Кот-охотник

[Кот-охотник](cat-chase.md) · файл [`js/feat/cat-chase.js`](../../js/feat/cat-chase.js)

Пять кликов по 3D-коту или кодовое слово «кис-кис» выпускают пиксельного котёнка, который 12 секунд гоняется за курсором.

Зависимости: [cat-model.js](../core/cat-model.md), [voxel3d.js](../core/voxel3d.md), [cats.js](../core/cats.md), [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🖱️ Котий контекст

[Котий контекст](cat-context.md) · файл [`js/feat/cat-context.js`](../../js/feat/cat-context.js)

Правый клик открывает кошачье меню вместо браузерного: пункты с котами, мемами и фирменным тоном.

Зависимости: [cats.js](../core/cats.md), [core.js](../core/core.md)

### 🐈‍⬛ Котопотоп

[Котопотоп](cat-stampede.md) · файл [`js/feat/cat-stampede.js`](../../js/feat/cat-stampede.js)

Секретное слово «мяу» или «meow» — и по экрану несётся стадо из 14 пиксельных котов.

Зависимости: [cats.js](../core/cats.md), [core.js](../core/core.md), [audio.js](../core/audio.md)

### 😴 Засыпающий сайт (храп-таймер)

[Засыпающий сайт (храп-таймер)](idle-catnap.md) · файл [`js/feat/idle-catnap.js`](../../js/feat/idle-catnap.js)

28 секунд без активности — и сайту насрать: он засыпает, храпит и видит сны из пиксельных котов.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md), [ui.js](../core/ui.md)

### 🐱 Погладь 3D-кота

[Погладь 3D-кота](purr-cat3d.md) · файл [`js/feat/purr-cat3d.js`](../../js/feat/purr-cat3d.js)

Гладишь воксельного кота на `#cat3d` — поверх летят мур-волны, сердечки и нотки, включается тёплое свечение, счётчик мурчания и `RZ.audio.purr()`.

Зависимости: [voxel3d.js](../core/voxel3d.md), [cat-model.js](../core/cat-model.md), [audio.js](../core/audio.md), [core.js](../core/core.md), [cats.js](../core/cats.md)

### 🖱️ Котоскролл

[Котоскролл](scroll-cat.md) · файл [`js/feat/scroll-cat.js`](../../js/feat/scroll-cat.js)

Вертикальный скроллбар-радуга справа с котом на конце радуги; кот развёрнут мордой к центру, помещается в экран, а клик/тач/драг по полосе мотает страницу.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🍻 2D-Скуфяра

[2D-Скуфяра](skufyara2d.md) · файл [`js/feat/skufyara2d.js`](../../js/feat/skufyara2d.js)

Интерактивный пиксельный Петрович на canvas: клик по голове/бутылке — отрыжка, по пузу/ниже — пердёж, плюс дым сигареты, облачка и подсказки.

Зависимости: [petrovich-model.js](../core/petrovich-model.md), [audio.js](../core/audio.md), [core.js](../core/core.md), [petrovich3d.js](../core/petrovich3d.md)

### 😼 Кот-хулиган

[Кот-хулиган](street-cat.md) · файл [`js/feat/street-cat.js`](../../js/feat/street-cat.js)

8-битный кот 48×36 в правом нижнем углу: сидит, умывается, зевает, бежит за курсором по нижней кромке; клик — мяу, кувырок и сердечки.

Зависимости: [cats.js](../core/cats.md), [core.js](../core/core.md), [audio.js](../core/audio.md)

## Текст, заголовки и секреты

Фичи, которые издеваются над буквами, заголовками, выделенным текстом и клавиатурой.

### 📋 «Скопировано, блять»

[«Скопировано, блять»](copy-rage.md) · файл [`js/feat/copy-rage.js`](../../js/feat/copy-rage.js)

Копируешь текст — рядом с выделением вылетает конфетти и тост; для отмазки из `#excuseText` — отдельный довольный звук.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md), [ui.js](../core/ui.md)

### 📟 Табло разъёба

[Табло разъёба](counter-board.md) · файл [`js/feat/counter-board.js`](../../js/feat/counter-board.js)

Электронное табло из счётчика разъебанных букв: цифры мигают и щёлкают, как на настоящем лендинге-казино.

Зависимости: [letters.js](../core/letters.md), [core.js](../core/core.md)

### 🧩 Пиксельный декодер

[Пиксельный декодер](decode-text.md) · файл [`js/feat/decode-text.js`](../../js/feat/decode-text.js)

Буквы под курсором на миг «расшифровываются» из мусорных символов, как в старом компьютере, а потом собираются в слово.

Зависимости: [core.js](../core/core.md), [ui.js](../core/ui.md)

### 🍻 Пьяные заголовки

[Пьяные заголовки](drunk-headings.md) · файл [`js/feat/drunk-headings.js`](../../js/feat/drunk-headings.js)

Буквы `h2` пьяно шатаются под курсором, а потом с бодуна выравниваются обратно.

Зависимости: [core.js](../core/core.md)

### 🔑 Слово-пароль «РАЗЪЕБАШЬ»

[Слово-пароль «РАЗЪЕБАШЬ»](secret-word.md) · файл [`js/feat/secret-word.js`](../../js/feat/secret-word.js)

Набрал кодовое слово вне поля ввода — и всё разъебалось: буквы, конфетти, звук, тост.

Зависимости: [core.js](../core/core.md), [letters.js](../core/letters.md), [audio.js](../core/audio.md)

### 🤬 Переводчик с матом

[Переводчик с матом](sweary-select.md) · файл [`js/feat/sweary-select.js`](../../js/feat/sweary-select.js)

Выделил текст в статье — рядом всплывает матерный «перевод» и сам тает, как стыд после корпоратива.

Зависимости: [core.js](../core/core.md)

### 🏃 Куда блять?

[Куда блять?](tab-runaway.md) · файл [`js/feat/tab-runaway.js`](../../js/feat/tab-runaway.js)

Уходишь со вкладки — она переименовывается в «КУДА БЛЯТЬ? ВЕРНИСЬ» и подменяет иконку на пиксельного кота.

Зависимости: [core.js](../core/core.md), [cats.js](../core/cats.md)

### 📰 Тикер-бунт

[Тикер-бунт](ticker-riot.md) · файл [`js/feat/ticker-riot.js`](../../js/feat/ticker-riot.js)

Клик по бегущей строке `.ticker` взбешивает её: скорость ×2, конфетти из центра, «БЕГИ, БЛЯТЬ!»; 5 кликов — тикер кренится, дёргается и едет назад 3 секунды.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### ⌨️ Печатная машинка-пиздец

[Печатная машинка-пиздец](typewriter-rain.md) · файл [`js/feat/typewriter-rain.js`](../../js/feat/typewriter-rain.js)

Печатаешь в поле «Что разъебать?» — из-под букв вылетают неоновые пиксельные искры, ввод щёлкает, а каждые 20 символов звенит возврат каретки.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md), [ui.js](../core/ui.md)

## Кнопки, формы и цены

Красная кнопка, генератор отмазок, слот-машина цен, заявка и прочая интерактивная хуйня.

### 🔥 Перегрев генератора отмазок

[Перегрев генератора отмазок](excuse-overheat.md) · файл [`js/feat/excuse-overheat.js`](../../js/feat/excuse-overheat.js)

Пять кликов за три секунды раскаляют кнопку `#excuseBtn`: она краснеет, дымится, и генератор выдаёт перегретую отмазку.

Зависимости: [ui.js](../core/ui.md), [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🎆 Фейерверк заявки

[Фейерверк заявки](order-fireworks.md) · файл [`js/feat/order-fireworks.js`](../../js/feat/order-fireworks.js)

Заявка принята — бабах! Пять салютов конфетти при появлении блока «Готово?».

Зависимости: [core.js](../core/core.md), [ui.js](../core/ui.md), [audio.js](../core/audio.md)

### 🎰 Слот-машина цен

[Слот-машина цен](price-slot.md) · файл [`js/feat/price-slot.js`](../../js/feat/price-slot.js)

Клик по цене `.price__val` крутит барабан: значения мелькают, иногда выпадает приз.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🚨 Система пала

[Система пала](protocol-x.md) · файл [`js/feat/protocol-x.js`](../../js/feat/protocol-x.js)

Секрет красной кнопки: 5 быстрых кликов — сирена, виньетка, отсчёт 3…2…1, чёрная шторка, конфетти и тост. Кулдаун 15 секунд.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md), [ui.js](../core/ui.md)

### 🏳️ Кнопка-предатель

[Кнопка-предатель](traitor-btn.md) · файл [`js/feat/traitor-btn.js`](../../js/feat/traitor-btn.js)

Кнопка «Мне страшно» трусливо убегает от курсора, но через несколько попыток сдаётся и даёт себя нажать.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md), [ui.js](../core/ui.md)

## Визуальный хаос и канвас

Курсоры, хвосты, кислотные волны, VHS, глитчи, наклейки, хаос-перегруз и падающие слова.

### 🌊 Кислотный прилив

[Кислотный прилив](acidtide.md) · файл [`js/feat/acidtide.js`](../../js/feat/acidtide.js)

Неоновая кислота ползёт по нижней кромке экрана: три слоя волн, пузыри-пиксели, горб под курсором и брызги на резком скролле.

Зависимости: [core.js](../core/core.md)

### 🩸 Кровоточащий курсор

[Кровоточащий курсор](blood-trail.md) · файл [`js/feat/blood-trail.js`](../../js/feat/blood-trail.js)

Из-под курсора капает кровь, на «полу» остаются кляксы, а клик выбрасывает брызги.

Зависимости: [core.js](../core/core.md)

### 💥 Хаос-перегруз

[Хаос-перегруз](chaos-overdrive.md) · файл [`js/feat/chaos-overdrive.js`](../../js/feat/chaos-overdrive.js)

8 секунд тотального пиздеца: двойной клик по «Всё, блять, конец страницы.» или Shift+X запускает «перезагрузку реальности» с инверсией, разрывами, котами, буквами, конфетти и салютом.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md), [cats.js](../core/cats.md), [letters.js](../core/letters.md), [noise.js](../core/noise.md)

### 🐾 Кошачьи царапки

[Кошачьи царапки](claw-marks.md) · файл [`js/feat/claw-marks.js`](../../js/feat/claw-marks.js)

Невидимый кот раз в 15–25 секунд царапает экран — на стекле остаются следы когтей.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🌀 Клик-бешенка

[Клик-бешенка](click-frenzy.md) · файл [`js/feat/click-frenzy.js`](../../js/feat/click-frenzy.js)

10 быстрых кликов за 2 секунды — и экран уходит в радужный вертёж с тряской.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🌈 RGB-разлом

[RGB-разлом](rgb-split.md) · файл [`js/feat/rgb-split.js`](../../js/feat/rgb-split.js)

На 0.16 секунды экран «расстраивается»: текст двоится, поперёк едет цветная полоса, реальность даёт сбой.

Зависимости: [core.js](../core/core.md)

### 📳 Тряхни как грушу

[Тряхни как грушу](shake-it.md) · файл [`js/feat/shake-it.js`](../../js/feat/shake-it.js)

Тряхни устройство или мышку туда-сюда — страница вздрогнет, посыплется пиксельный горох, звук «тум» и счётчик в `sessionStorage`.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md), [ui.js](../core/ui.md)

### 🏷️ Липкие наклейки

[Липкие наклейки](stickers.md) · файл [`js/feat/stickers.js`](../../js/feat/stickers.js)

Клик по `h2` или тикеру отклеивает стикер с матерной фразой; его можно таскать, а клик/тап по нему разъёбывает наклейку на пиксели.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🐈 Хвост за курсором

[Хвост за курсором](tail-cursor.md) · файл [`js/feat/tail-cursor.js`](../../js/feat/tail-cursor.js)

Пиксельный кошачий хвост из 9 сегментов на пружинной инерции тянется за курсором; клик — рывок кончику и горсть искр.

Зависимости: [core.js](../core/core.md)

### 📼 Канал-перемотка

[Канал-перемотка](tape-seek.md) · файл [`js/feat/tape-seek.js`](../../js/feat/tape-seek.js)

Клик по якорной ссылке запускает VHS-перемотку: экран накрывает шумная полоса, как при переключении канала на старом видаке.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🎯 Прицел «Разъёб-3000»

[Прицел «Разъёб-3000»](target-lock.md) · файл [`js/feat/target-lock.js`](../../js/feat/target-lock.js)

Неоновый прицел-курсор с координатами захватывает ссылки, кнопки, буквы, строки прайса и тикеры, щёлкает и стреляет.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 📺 VHS-OSD

[VHS-OSD](vhs-osd.md) · файл [`js/feat/vhs-osd.js`](../../js/feat/vhs-osd.js)

Экранное меню видеомагнитофора в правом верхнем углу: `SP`, дата, время, перемотка и прочая ламповая нетленка.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

### 🔠 Буквопад

[Буквопад](word-drop.md) · файл [`js/feat/word-drop.js`](../../js/feat/word-drop.js)

С неба падает огромное неоновое слово, шлёпается о нижнюю кромку, подпрыгивает, выбрасывает пиксельный «бум» и тает.

Зависимости: [core.js](../core/core.md), [audio.js](../core/audio.md)

---

[← В хаб документации](../README.md) · [Архитектура](../architecture.md) · [Ядро](../core/README.md)
