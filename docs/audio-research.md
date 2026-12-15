# Процедурный звук для «РАЗЪЕБАШЬ»: ресерч и рецепты

Контекст: в `razyebash/index.html` сейчас `meow()` (один sawtooth + один bandpass, 0.5 с) и `noiseBurst()` (новый буфер на каждый вызов). Ниже — как поднять достоверность на чистом Web Audio API: классические скрипты, без библиотек, файлов и сети (`file://`, GitHub Pages, мобильные).
Единая шина: `голос → master (GainNode, 0.9) → limiter (DynamicsCompressorNode) → destination`.

## 1. Ключевые техники

- **Осцилляторы.** `sine` — тоны, саб, колокол; `triangle` — мягкие блипы; `square`/`sawtooth` — богатый гармониками источник для формантных фильтров (мяу, рык, ретро). Всегда `osc.start(t)` и `osc.stop(t + длит + 0.05)`.
- **Шум через `AudioBuffer`.** Один раз на контекст заполнить `Float32Array` длиной `2*sampleRate` значениями `Math.random()*2-1`; каждый звук — `AudioBufferSourceNode` со случайным смещением `start(t, Math.random()*1.5)` и `stop(t + dur + 0.02)`. Ноль аллокаций в горячем пути; `playbackRate` 0.5–2 даёт «низкий» и «высокий» шум.
- **`BiquadFilterNode`.** `bandpass` + `Q` (безразмерная добротность): 1–1.5 — размытые шумовые полосы (whoosh, печать), 4–8 — «мокрые» резонансы (шлёпок), 6–12 — узкие форманты гласных. `lowpass` — саб, срез верха; `highpass` — шипение, щелчок, убрать гул. У lowpass/highpass Web Audio трактует `Q` как резонанс в дБ (≈0.7–1 — без пика, больше — «звон»). `frequency` — AudioParam: свип `setValueAtTime` + `exponentialRampToValueAtTime` (4 кГц → 200 Гц).
- **Огибающие.** Атака линейно или экспонентой, спад — экспонентой: `setValueAtTime(0.0001, t)` → `exponentialRampToValueAtTime(peak, t + a)` → `exponentialRampToValueAtTime(0.0001, t + a + d)`. Экспонента не принимает 0 и смену знака (RangeError) — минимум `0.0001`. Плато — `setTargetAtTime(v, t, τ)` (τ ≈ 0.05–0.1). Никаких `gain.value = 0` посреди звука — это щелчок.
- **LFO / АМ.** Второй осциллятор (1–30 Гц) через `GainNode` в `gain`-параметр другого `GainNode`: мурчание (глубина 0.2–0.4), дрожание ленты, стрекот принтера. Глубину LFO считать от базовой громкости, а не 1.0; LFO тоже останавливать.
- **`WaveShaperNode`.** `curve` — `Float32Array(1024..2048)` по `x∈[-1,1]`: софт-клип `(1+k)*x / (1 + k*|x|)` при `k=5..30`; `oversample='2x'`. Вход ослаблять до 0.3–0.5 — грязи меньше, пиков тоже; ставить на рык, «бум» и ретро-блипы, не на весь мастер.
- **Мастер и лимитер.** `GainNode` (0.9, мьют плавно через `setTargetAtTime(0, t, 0.02)`) → `DynamicsCompressorNode`: `threshold=-10`, `knee=6`, `ratio=12`, `attack=0.003`, `release=0.2`. Это не настоящий brickwall: пики голосов держать ≤ 0.6–0.9, одновременно ≤ 24 голосов, `reduction` в DevTools — не ниже −10 дБ в пике.
- **Планирование.** Всё от `ctx.currentTime`: `const t = ctx.currentTime + 0.005` (запас на первый кадр после `resume()`), отложенное — `start(t + dt)`. `setTimeout` — только для длинных циклов с lookahead (25 мс / 100 мс вперёд), как в секундомере MDN. `currentTime` монотонен и точен.
- **Клиппинг при частых звуках.** (1) троттлинг по имени: таблица `last[name]` в секундах `ctx.currentTime`; (2) лимит активных голосов; (3) джиттер питча/фильтра ±8–12 % и громкости ±20 %, чтобы одинаковые звуки не складывались в фазе; (4) экспоненциальный спад, а не обрыв; (5) амплитуда суммы N источников растёт как √N — 10 мяу разом ≈ ×3.2 по напряжению. Лучше «прореживать», чем поднимать лимитер. Кэш: белый шум и кривые `WaveShaper` — по одному разу на контекст; `createBuffer` в обработчиках не вызывать.
- **Жизненный цикл `AudioContext`.** Создавать лениво и возобновлять из жеста: `ensure()` вызывать в `pointerdown` / `keydown` / `click`; `if (ctx.state === 'suspended') ctx.resume()`. До жеста `state === 'suspended'`, звук молча пропускаем без ошибок (Chrome с 71-й версии, autoplay policy; Chrome 66 — для медиаэлементов). Обработчик `ctx.onstatechange` — для синхронизации кнопки «Звук».
- **Мобильные.** `new (window.AudioContext || window.webkitAudioContext)()`; жест — `pointerdown`/`touchend` (не `mouseover`); `resume()` возвращает Promise — дождаться (`.then`) либо планировать с запасом 0.02 с; iOS/Safari могут оставить контекст `suspended` даже при создании в клике, и прерывают звук при сворачивании/звонке — проверять `state` перед каждым стартом; `interrupted` тоже будить. Звуки короткие (< 1 с), без 15.6 кГц пищалки и десятков осцилляторов; `navigator.vibrate` — только как добавка к `thump`/`boom`.

## 2. Рецепты

Прелюдия: функции принимают `c` (AudioContext) и `M` (вход мастера); один раз на контекст.
```js
let nbuf;
function noiseBuf(c){ if(!nbuf){ const n=(c.sampleRate*2)|0; nbuf=c.createBuffer(1,n,c.sampleRate);
  const d=nbuf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; } return nbuf; }
const T = c => c.currentTime + 0.005;
const G = (c,v,dst)=>{ const g=c.createGain(); g.gain.value=v; if(dst) g.connect(dst); return g; };
const F = (c,type,f,q)=>{ const b=c.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=q||1; return b; };
const O = (c,type,f,t)=>{ const o=c.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); o.start(t); return o; };
const N = (c,t,dur)=>{ const s=c.createBufferSource(); s.buffer=noiseBuf(c); s.start(t,Math.random()*1.5); s.stop(t+dur+0.02); return s; };
function AD(p,t,a,peak,d){ p.setValueAtTime(0.0001,t); p.exponentialRampToValueAtTime(peak,t+a); p.exponentialRampToValueAtTime(0.0001,t+a+d); }
function curve(k){ const n=1024,a=new Float32Array(n); for(let i=0;i<n;i++){ const x=i*2/(n-1)-1; a[i]=(1+k)*x/(1+k*Math.abs(x)); } return a; }
```
**Мяу (формантный синтез).** Источник — sawtooth 380 Гц × pitch; питч-контур 0.78 → 1.22 (35 % длины) → 0.60. Три параллельных bandpass (Q 4 / 7 / 10, веса 1 / 0.65 / 0.35) ползут по формантам гласных m→e→a→o→u: F1 280→620→900→560→360, F2 900→2100→1500→1050→820, F3 2300→2900→3100→2700→2400 Гц (умножить на `k = pitch*1.1`). Длительность `0.78/√pitch` (0.47–1.0 с), затухание с 74 % длины, придыхание на «м» (шум 1800 Гц, 0.12 с, вес 0.08). Выше pitch — короче и выше питч, как у котят.
```js
const FV={m:[280,900,2300],e:[620,2100,2900],a:[900,1500,3100],o:[560,1050,2700],u:[360,820,2400]};
const SEQ=[['m',0],['e',.14],['a',.30],['o',.50],['u',.72],['u',1]];
function meow(c,M,pitch=1){
  pitch=Math.max(.55,Math.min(1.8,pitch)); const t=T(c), d=.78/Math.sqrt(pitch), k=pitch*1.1, f0=380*pitch;
  const src=O(c,'sawtooth',f0*.78,t), g=G(c,0,M);
  src.frequency.exponentialRampToValueAtTime(f0*1.22,t+d*.35); src.frequency.exponentialRampToValueAtTime(f0*.60,t+d);
  g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.5,t+.05);       // «м»: прикрытая атака
  g.gain.setTargetAtTime(.3,t+.07,.09); g.gain.setTargetAtTime(.0001,t+d*.74,.05);     // плато «е-а» → спад «о-у»
  [[0,4,1],[1,7,.65],[2,10,.35]].forEach(([i,q,w])=>{
    const bp=F(c,'bandpass',FV.m[i]*k,q);
    for(let j=1;j<SEQ.length;j++) bp.frequency.linearRampToValueAtTime(FV[SEQ[j][0]][i]*k,t+SEQ[j][1]*d);
    bp.connect(G(c,w)).connect(g); src.connect(bp); });
  N(c,t,.12).connect(F(c,'bandpass',1800*k,2)).connect(G(c,.08,g));                     // придыхание
  src.stop(t+d+.1);
}
```
**Мурчание (пульсации 24–29 Гц).** Sawtooth `rate` (24–29 Гц) → lowpass 480 Гц, Q 0.7 (даёт ряд гармоник 24, 48, 72… ≈ «мотор»); плавная огибающая 0.25 с вверх / 0.35 с вниз; АМ ±30 % синусом 1.4 Гц (вдох-выдох); шум 300 Гц bandpass, Q 1.2 — дыхание. Длительность 1–6 с, громкость 0.2–0.3.
```js
function purr(c,M,sec=2.5,vol=.28){
  const t=T(c), d=Math.max(.5,Math.min(6,sec)), rate=24+Math.random()*5, am=G(c,0,M);
  am.gain.setValueAtTime(.0001,t); am.gain.linearRampToValueAtTime(vol,t+.25); am.gain.setValueAtTime(vol,t+d-.35); am.gain.linearRampToValueAtTime(.0001,t+d);
  const body=O(c,'sawtooth',rate,t); body.connect(F(c,'lowpass',480,.7)).connect(am); body.stop(t+d);
  const lfo=O(c,'sine',1.4,t); lfo.connect(G(c,vol*.3,am.gain)); lfo.stop(t+d);          // вдох-выдох
  const n=N(c,t,d); n.loop=true; n.connect(F(c,'bandpass',300,1.2)).connect(G(c,vol*.3,am));
}
```
**Мягкий удар лап (приземление).** Синус 120 → 48 Гц за 0.11 с + шум lowpass 320 Гц (0.05 с, 0.5 веса), атака 8 мс, спад 0.16 с, громкость 0.35:
`function thump(c,M,vol=.35){ const t=T(c), o=O(c,'sine',120,t), g=G(c,0,M), ng=G(c,0,M); o.frequency.exponentialRampToValueAtTime(48,t+.11); o.stop(t+.18); AD(g.gain,t,.008,vol,.16); AD(ng.gain,t,.004,vol*.5,.05); o.connect(g); N(c,t,.05).connect(F(c,'lowpass',320,1)).connect(ng); }`
**Взрыв/разлёт на пиксели.** (1) Шумовой burst 0.55 с: white → lowpass Q 1.1, свип 5200 → 180 Гц за 0.45 с, атака 6 мс до `0.5*power`, спад 0.58 с. (2) Саб: sine 95 → 34 Гц за 0.36 с, `0.7*min(power,1.2)`, 0.42 с. (3) Обломки: 8–13 щелчков через 0.04–0.38 с, длиной 12–32 мс, bandpass 1.2–5 кГц Q 3, пик `0.14*power*(1-dt)`. `power` зажимать в 0.3–1.5.
```js
function explosion(c,M,power=1){
  const t=T(c), p=Math.max(.3,Math.min(1.5,power)), lp=F(c,'lowpass',5200,1.1), n=N(c,t,.55);
  lp.frequency.setValueAtTime(5200,t); lp.frequency.exponentialRampToValueAtTime(180,t+.45);
  const g=G(c,0,M); AD(g.gain,t,.006,.5*p,.58); n.connect(lp).connect(g);                         // шумовой burst
  const sub=O(c,'sine',95,t), sg=G(c,0,M); sub.frequency.exponentialRampToValueAtTime(34,t+.36); sub.stop(t+.5);
  AD(sg.gain,t,.008,.7*Math.min(p,1.2),.42); sub.connect(sg);                                    // саб-удар
  for(let i=0,k=8+Math.random()*6|0;i<k;i++){ const dt=.04+Math.random()*.34, len=.012+Math.random()*.02, cg=G(c,0,M);
    AD(cg.gain,t+dt,.002,.14*p*(1-dt),len); N(c,t+dt,len).connect(F(c,'bandpass',1200+Math.random()*3800,3)).connect(cg); }
}
```
**«Кровавый» шлёпок.** Шум 0.25 с → bandpass Q 6, свип 1900 → 240 Гц за 0.2 с, атака 12 мс, спад 0.24 с, громкость 0.4; сверху 3 «капли» — sine 380 → 700–1200 Гц за 35 мс, пик 0.12, через 0.10 / 0.16 / 0.22 с.
```js
function splatter(c,M,vol=.4){
  const t=T(c), f=F(c,'bandpass',1900,6), g=G(c,0,M); f.frequency.setValueAtTime(1900,t); f.frequency.exponentialRampToValueAtTime(240,t+.2);
  AD(g.gain,t,.012,vol,.24); N(c,t,.25).connect(f).connect(g);
  for(let i=0;i<3;i++){ const dt=.1+i*.06+Math.random()*.04, dg=G(c,0,M), o=O(c,'sine',380,t+dt);
    o.frequency.exponentialRampToValueAtTime(700+Math.random()*500,t+dt+.035); o.stop(t+dt+.07); AD(dg.gain,t+dt,.004,.12,.05); o.connect(dg); }
}
```
**Остальные эффекты** (собираются из тех же `G/F/O/N/AD`):
- **Шипение.** Шум → highpass 2400 Гц (Q 0.7) → bandpass 4500 Гц (Q 1.2); атака 0.06 с, спад экспонентой к 0.5–1.0 с, громкость 0.28–0.34; «фырканье» — sawtooth 250 → 900 Гц через тот же bandpass.
- **Рык.** Sawtooth 70–95 Гц (подъём 0.9 → 1.15) → lowpass 520 Гц → `WaveShaper` `curve(18)` → gain; АМ 28 Гц (±35 %), шум bandpass 400 Гц (Q 1, вес 0.25); 0.5–0.9 с, громкость 0.35.
- **UI-клик.** Square 1800 Гц → highpass 900 Гц, 0.03 с, пик 0.15 + шум 20 мс: `const t=T(c), g=G(c,0,M), o=O(c,'square',1800,t); AD(g.gain,t,.002,.15,.03); o.stop(t+.05); o.connect(F(c,'highpass',900,1)).connect(g); N(c,t,.02).connect(g);`
- **Whoosh при вращении 3D-кота.** Шум → bandpass Q 1.4: 380·s → 1600·s (середина) → 600·s Гц, `d = 0.42/s` (s = скорость, 0.5–2); линейно вверх до `0.16·min(1.2,s)` к 55 % длины, экспонента вниз; громкость 0.12–0.2. Вызывать при `|Δx| > 8 px` и не чаще 8 раз/с — получается «ш-ш-вух» за мышью.
- **Тяжёлый «бум» красной кнопки.** Sine 90 → 36 Гц за 0.45 с, пик 0.85, спад 0.62 с; параллельно square 60 → 28 Гц → `WaveShaper` `curve(12)` → lowpass 220 Гц (0.35 громкости, 0.5 с) — «перегруженный динамик»; шум lowpass 180 Гц, 0.3 с (вес 0.4). Троттлинг 150 мс.
- **Валидация формы (ретро-блип).** Helper: осциллятор → lowpass 3200 Гц → gain с `AD(t, .005, vol, dur)`. Успех: square 523 → 659 → 784 → 1047 Гц (C-E-G-C) по 65 мс, нота 0.14 с, громкость 0.22. Ошибка: square 196 Гц (0.16 с), затем 147 Гц (0.22 с) через 0.12 с — малая терция вниз; для «злости» — `WaveShaper` `curve(8)` после lowpass.
- **Печать/бумага для отмазки.** Шум длиной `d` (0.25–1.6 с) → highpass 900 Гц → bandpass 2600 Гц (Q 0.8); огибающая 0.05 с вверх / 0.12 с вниз, громкость 0.14; АМ square 42 Гц (±60 %) — стрекот принтера; каждые 70 мс — щелчок: шум 12 мс → bandpass 1500–3000 Гц (Q 4), пик 0.07.
- **«Динь» при копировании.** Синусы 1318 / 2637 / 3951 Гц (E6 и гармоники 2×, 3×), веса 1 / 0.45 / 0.2, спады 0.9 / 0.45 / 0.22 с, атака 4 мс, громкость 0.22; короткий triangle-«цок» 2637 Гц, 0.05 с (0.08) — атака. Нецелые гармоники (2.76×, 5.4×) дают «колокольчик», но осторожно с пиками.
- **Фоновый гул VHS/аналогового ТВ.** Синусы 50 / 100 / 150 Гц (веса 1 / 0.6 / 0.3, рассинхрон ±0.4 %) + шум → highpass 300 → lowpass 5200 (Q 0.7, вес 0.7) + LFO 0.35 Гц ±25 % на шипение; суммарно 0.05–0.08. Один запуск (`startAmbient`) возвращает функцию остановки; 15.6 кГц не добавлять (мобильные не слышат, батарея садится).
```js
function startAmbient(c,M,vol=.06){
  const nodes=[], t=T(c), hiss=G(c,vol*.7,M);
  [50,100,150].forEach((f,i)=>{ const o=O(c,'sine',f*(1+(Math.random()-.5)*.004),t); nodes.push(o); o.connect(G(c,vol*[1,.6,.3][i],M)); });
  const n=c.createBufferSource(); n.buffer=noiseBuf(c); n.loop=true; n.start(t); nodes.push(n);
  const fl=O(c,'sine',.35,t); nodes.push(fl); fl.connect(G(c,vol*.25,hiss.gain));
  n.connect(F(c,'highpass',300,1)).connect(F(c,'lowpass',5200,.7)).connect(hiss);
  return ()=>{ nodes.forEach(x=>{ try{ x.stop(c.currentTime); }catch(e){} }); hiss.gain.setTargetAtTime(0,c.currentTime,.03); };
}
```

## 3. Рекомендуемый API `RZ.audio`

Классический IIFE-скрипт, кладёт методы в `window.RZ.audio`; контекст создаётся лениво, в `suspended` все методы — тихие no-op (никогда не бросают). Громкость 0..1, длительность в секундах.

| Метод | Параметры | Длит., с | Громк. | Троттлинг |
|---|---|---|---|---|
| `ensure()` | — | — | — | `new AudioContext()` + `resume()`; вызывать в каждом жесте; вернуть `ctx`/`null` |
| `setEnabled(bool)` | — | — | — | плавный master 0/0.9 (`setTargetAtTime` 0.02); при `false` `ok()` = `false` |
| `meow(pitch=1)` | pitch 0.55–1.8 | 0.47–1.0 | 0.3–0.5 | 90 мс (≤ 11/с); при 12 котах — джиттер питча ±10 %, лишние отбрасывать |
| `purr(sec=2.5)` | sec 1–6 | sec | 0.2–0.3 | 600 мс; не перезапускать поверх |
| `hiss(sec=0.7)` | sec 0.3–1.2 | sec | 0.3 | 250 мс |
| `growl(sec=0.6)` | sec 0.3–1.0 | sec | 0.35 | 250 мс |
| `thump(vol=0.35)` | vol ≤ 0.35 | 0.16 | 0.2–0.35 | 60 мс |
| `explosion(power=1)` | power 0.3–1.5 | 0.6–0.8 | 0.5–0.9 | 90 мс |
| `splatter(vol=0.4)` | vol ≤ 0.4 | 0.3 | 0.3–0.4 | 120 мс |
| `click()` | — | 0.04 | 0.15 | 40 мс |
| `whoosh(speed=1)` | speed 0.5–2 | 0.2–0.9 | 0.12–0.2 | 120 мс; на вращение — порог 8 px и ≤ 8/с |
| `boom()` | — | 0.7 | 0.8–0.9 | 150 мс |
| `success()` / `error()` | — | 0.3 / 0.35 | 0.22 | 150 мс |
| `print(sec=0.8)` | sec 0.25–1.6 | sec | 0.14 | 200 мс; «строка» → sec = min(1.6, 0.1 + символов/20) |
| `ding()` | — | 1.0 | 0.22 | 80 мс |
| `startAmbient()` | — | ∞ | 0.05–0.08 | идемпотентно (повторный вызов — no-op); вернуть `stop()` |

Общие требования: `master` 0.9; `limiter`: threshold −10 дБ, knee 6, ratio 12, attack 0.003, release 0.2; глобально ≤ 24 активных голоса; `ok(name, ms)` проверяет `enabled && ctx && ctx.state === 'running'`. Совместимость с текущей страницей: `meow`, `soundOn`/`soundToggle` и `ensureAudio()` в `index.html` (строки ~613–702) заменяются на тонкую обёртку `RZ.audio`; вызовы `meow(cat.pitch)` уже совпадают по смыслу (pitch — множитель).

## 4. Что важно проверить

- **Клиппинг.** 10–12 мяу в одном кадре + `boom` + `explosion(1.5)`: смотреть `limiter.reduction` (пик не ниже −10 дБ) и суммарный пик; в автотесте рендерить каждый голос через `OfflineAudioContext(1, sr*len, sr)` и проверять `max|sample| ≤ 0.9`. Помнить: сумма N голосов растёт как √N.
- **Щелчки при обрыве.** Громкость стартует с 0.0001 и заканчивается 0.0001; `stop()` — позже конца спада; `exponentialRampToValueAtTime(0, …)` бросает `RangeError`; не перезаписывать `gain.value` во время автоматизации (использовать `cancelScheduledValues` + `setValueAtTime`).
- **Утечки узлов.** `OscillatorNode`/`AudioBufferSourceNode` освобождаются после `stop()`/`onended`; не забывать `stop()` у LFO (`lfo.stop(t+d)`); не оставлять `loop`-источники; `setInterval`/`requestAnimationFrame` не плодить при каждом звуке. Проверка: 2–3 минуты «пылесошения» (клики по буквам, коты, вращение) — Performance не растёт по узлам/памяти, в консоли нет ошибок.
- **Троттлинг 10+ мяу.** Сценарий «бегство котов»: 12–20 вызовов `meow()` за <200 мс. Ожидаемо: ≤ 11 звуков/с, ни «стены», ни перегруза; при 30+/с визуальный отклик есть, звук прорежен. `last[name]` хранить в секундах `ctx.currentTime`, а не в `Date.now()` (до `resume()` время «утекает»).
- **Без жеста пользователя.** Загрузка: `ctx.state === 'suspended'` (или контекста ещё нет), ни одного звука и ни одного исключения; первый `pointerdown`/`keydown` → `resume()` (Promise дождаться), следующий звук звучит; на iOS после сворачивания — снова `resume()`. Переключатель «Звук: выкл» доступен с клавиатуры и синхронизирован с `ctx.onstatechange`.
- **`file://` и GitHub Pages, Safari.** Только классические `<script src="...">` (не `type="module"`), без `fetch`/`XMLHttpRequest` аудиофайлов и внешних библиотек; `AudioContext` создавать в обработчике жеста, а не при загрузке; `webkitAudioContext`, `createBuffer(1, n, sr)`; при `state === 'interrupted'` (iOS) не планировать звуки, а будить контекст.

## Источники

1. MDN. Advanced techniques: Creating and sequencing audio (осцилляторы, `PeriodicWave`, огибающие `linearRampToValueAtTime`, LFO в `gain`, шум через `AudioBuffer` + `BiquadFilterNode`, планирование по `currentTime`) — https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques
2. MDN. Web Audio API best practices (autoplay policy, `resume()` в жесте, приоритет методов `AudioParam` над `.value`, пользовательский контроль звука) — https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices
3. MDN. `DynamicsCompressorNode` (`threshold`, `knee`, `ratio`, `attack`, `release`, `reduction`; помогает предотвращать клиппинг при объединении звуков) — https://developer.mozilla.org/en-US/docs/Web/API/DynamicsCompressorNode
4. MDN. `WaveShaperNode` (`curve` — `Float32Array`, `oversample`, нелинейный дисторшн) — https://developer.mozilla.org/en-US/docs/Web/API/WaveShaperNode
5. Chrome for Developers. Autoplay policy in Chrome (Chrome 66 — медиаэлементы, Chrome 71 — Web Audio; жест = click/tap) — https://developer.chrome.com/blog/autoplay
6. Wikipedia. Purr (основная частота ~25 Гц; 20–30 пульсаций/с) — https://en.wikipedia.org/wiki/Purr
7. CatAll. Cat Vocal Range (мяу F0 300–600 Гц, шипение до 8 кГц, мурчание 25–150 Гц) — https://catall.com/science/science-cat-vocalization-range
8. ResearchGate. Phonetic Characteristics of Domestic Cat Vocalisations (мяу как [miau]/[waʊ] — сочетание гласных i-a-u, что и воспроизводит морфинг формант) — https://www.researchgate.net/publication/319814201_Phonetic_Characteristics_of_Domestic_Cat_Vocalisations
