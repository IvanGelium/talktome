# HANDOFF — TalkToMe / Tabletop

**Снимок на:** 20.12.2026  
**Рабочая копия:** `/Users/leonid/reps/talktome`  
**Ветка:** `main`  
**HEAD кода:** `f1e7052` — `feat(tabletop): add context default packs and D&D theme stamps`; сам HANDOFF добавлен следующим docs-коммитом.  
**Состояние:** рабочее дерево чистое; `main` опережает `origin/main` на 26 коммитов, **не запушено**.

Этот файл — краткая карта проекта для следующего агента. Подробный список возможностей и планов лежит в
[ROADMAP.md](/Users/leonid/reps/talktome/ROADMAP.md); общее описание приложения — в
[README.md](/Users/leonid/reps/talktome/README.md). У ROADMAP в шапке ещё стоит старая дата и ветка `ds` — фактически актуальны дата и ветка из этого файла.

## 1. Снимок состояния

- Проект — **TalkToMe**: локальное P2P-приложение (Vue 3 Vapor + TypeScript + Vite) для звонков,
  экрана, чата, групп и встроенного виртуального стола **Tabletop**.
- Tabletop развивался последние сессии и сейчас является основной рабочей зоной. Изменения за эти сессии
  в основном лежат в `src/features/tabletop/*` и тестах `tests/app/tabletop/*`.
- Последняя подтверждённая валидация на HEAD:
  - `bun run type-check` — OK;
  - `bun run test` — **44 test files / 186 tests passed**;
  - `bun run build` — OK;
  - `bun run build:native` — OK.
- `dist/` и `dist-native/` — результаты сборки, руками не редактировать.
- Сеть/бэкенда для Tabletop нет: источник истины — хост-авторитетная сессия и P2P-репликация.

## 2. Быстрый старт и проверка

Используется Bun (в README могут встречаться устаревшие `npm`-команды).

```bash
cd /Users/leonid/reps/talktome
bun run dev              # Vite dev server
bun run type-check       # vue-tsc --build
bun run test             # vitest run
bun run build            # production web/PWA
bun run build:native     # vite build --mode native
bunx eslint --fix <файлы> # ESLint правит импорты/форматирование
```

- `bun run build:native` — это **Vite-сборка в native-режиме**, а не полная сборка Tauri-приложения.
- `bun run build:drawing-wasm` — пересборка libmypaint WASM; без изменения drawing-движка не нужна.
- Перед коммитом полезно прогнать ESLint по изменённым файлам, type-check, полный `bun run test`,
  `bun run build` и `bun run build:native`.
- В тестах `vitest` окружение `node`, алиас `@` указывает на `src` (см. `vitest.config.ts`).

## 3. Карта репозитория

- `src/features/tabletop/engine/` — Tabletop-логика и рендер:
  - `app.ts` — singleton `TtApp`, состояние приложения, `dispatch`, undo/redo, сборка команд,
    ассеты, колбэки для UI.
  - `commands.ts` — типы `TabletopCommand` и `applyCommandToSession` / `buildInverseCommand`.
  - `authority.ts` — проверка прав команд (`validateTabletopCommand`).
  - `hostIntents.ts` — превращение клиентских `request_*` в детерминированные команды хоста
    (кубики, shuffle, draw-to-hand, merge и др.).
  - `sessionActions.ts` — спавн, руки, команды/join/teams, вспомогательные действия.
  - `renderer.ts` — WebGL2-рендер, текстуры, поля, фишки, фреймы, свет/тени, оверлеи.
  - `animationDirector.ts` — визуальные анимации и звуки, не меняющие авторитетное состояние.
  - `inputController.ts`, `hitTest.ts`, `gestureMath.ts`, `ghostMove.ts`, `camera2d.ts` — ввод/камера.
  - `chipBaker.ts` — SVG → текстура фишки/карты; `chipsDefaults.ts` — дефолтные конфиги.
  - `shapesRegistry.ts` — встроенная библиотека форм/штампов (сейчас 132 формы).
  - `defaultPacks.ts` / `contextPacks.ts` — встроенные игровые паки и их первичное заполнение.
  - `packEditor.ts` — контроллер редактора паков.
- `src/features/tabletop/model/` — чистые/почти чистые хелперы:
  `defaultSession.ts`, `selectors.ts`, `stackActions.ts`, `handActions.ts`, `playerSlots.ts`,
  `lighting.ts`, `frame.ts`, `staging.ts`, `ruler.ts`, `handSize.ts`, `cardMotion.ts`,
  `diceActions.ts`, `appState.ts`.
- `src/features/tabletop/types/` — `session.ts` (вся игровая сессия), `chipEditor.ts`,
  `gamepack.ts`, `dice.ts`.
- `src/features/tabletop/net/` — P2P-протокол и сериализация/снимки Tabletop.
- `src/features/tabletop/audio/tabletopSounds.ts` — процедурные Web Audio звуки стола.
- `src/features/tabletop/ui/` — `tabletopStage.vue` (основной экран и панель мастера),
  `HandTray.vue`, `DicePanel.vue`, `TabletopContextMenu.vue`, `FrameEditorDialog.vue`,
  `ChipEditorPanel.vue`, `ChipBattleInspector.vue`, `GamepackEditor.vue`,
  `TabletopPlayerStrip.vue`.
- `src/features/drawing/` — отдельный WASM-движок рисования (libmypaint), используется Tabletop.
- `src/components/ui/` — общие UI-компоненты (`UiDialog`, `UiButton`, `UiToggle`, `UiSelect`, `UiSlider`).
- `src/i18n/locales/{ru,en}.json` — переводы; интерфейсные подписи всегда через `t('...')`.
- `tests/app/tabletop/` — unit-тесты Tabletop; `tests/app/tabletop/fixtures.ts` — фабрики сессии/чипов.

В основном приложении вне Tabletop: `src/features/{call,chat,direct,groups}`, `src/network/*`,
`src/services/*`, `src/store/*`, `src/core/*`.

## 4. Как устроен Tabletop

### Состояние

- **`TabletopSession`** (`types/session.ts`) — авторитетное синхронизируемое состояние:
  `worldSize`, `baseColor`, `outColor`, `grid`, `staging`, `lighting`, `drawing`, `chips`, `stacks`,
  `hands`, `fields`, `frames`, `playerSlots`, `teams`, `dicePresets`, `gmDiceHistory` и др.
- **`TabletopAppState`** (`model/appState.ts`) — локальное UI-состояние: выделение, hover, ghostMove,
  контекстное меню, peek, `editingChipId`, `editingFrameId`, `isHoveringHandZone` и т.п.
  Не реплицируется целиком.
- `TtApp` (`engine/app.ts`) — singleton; хранит state, камеру, network adapter, gfx, анимации,
  undo/redo. UI-компоненты обращаются к нему напрямую (`TtApp.state`, `TtApp.dispatch(...)`,
  методы вроде `updateFrame`, `flipSelected`, `startGhostMove`).
- `PackEditorApp` (`engine/packEditor.ts`) — singleton редактора паков.

### Команды, права, сеть

- Все действия выражаются `TabletopCommand` (`engine/commands.ts`).
- Хост авторитетен:
  - локальный хост проверяет команду через `validateTabletopCommand` → применяет её через
    `applyCommandToSession` → увеличивает `session.revision` → рассылает commit;
  - клиент отправляет intent/команду через `network.submitIntent`, хост применяет и возвращает
    применённую команду;
  - `request_*` (dice/shuffle/draw/merge) разрешает только хост в `hostIntents.ts`, чтобы клиент
    не мог подделать случайность;
  - снимки состояния для клиентов собираются `net/session.ts`: в них попадает только своя рука
    (чужие руки скрыты), `gmDiceHistory` также чистится для не-хоста. **Не добавлять туда
    фильтрацию staging**: по договорённости staging не защищается на сетевом уровне, он только
    рисуется поверх у не-мастера.
- Inverse для undo строится в `buildInverseCommand`; стек хранит до 30 шагов.
  У `update_frame` теперь тоже есть inverse (цвет/размер/стороны/флаг/поворот).
- При изменении команды/полей сессии проверять оба места:
  - `validateTabletopCommand` (включая права),
  - `applyCommandToSession` (и при необходимости inverse),
  - а также normalize при загрузке снимка/session.
- При добавлении новых действий в UI помнить: первичная проверка прав должна быть в authority,
  а не только в v-if кнопок.

### Рендер и эффекты

- `render_update` в `engine/app.ts`:
  1. `gfx.renderScene(...)` — поля/сетка, фреймы, фишки/стопки, свет/тени;
  2. overlay выделения/лассо/линейки/ghost-move;
  3. **после всего** для не-хоста рисуется staging mask (`renderStagingMask`), затем для всех
     `renderStagingBorder`.
  Этот порядок важен: mask должен быть поверх теней/света/оверлеев, не внутри `renderScene`.
- В слое фишек: обычные одиночные фишки рисуются **под** стопками, анимируемые/летящие — **над**.
  `hitTestTopEntity` проверяет стопки раньше фишек — не менять без причины.
- `animationDirector.ts` хранит только визуальные transforms/ghosts и сам проигрывает звуки по
  командам; авторитетное состояние им не меняется. Новые анимации должны добавляться в
  `enqueueCommand` + `entryTransform` и не мутировать session.
- `renderStagingMask`/`renderStagingBorder` работают через `solidProgram` и `quadVao`;
  `hexToRgba(session.outColor)` — цвет фона; рамка — configurable thickness/color.

### UI стола

- `ui/tabletopStage.vue` — самый большой компонент: canvas, toolbar, правая панель мастера,
  настройки стола (стол/сетка/свет/staging/фреймы/рисование/паки/кубики) и модальные окна.
  В нём же `handleFramePaste` (Ctrl/Cmd+V для фрейма) и `handleMasterPanelKey` (Tab).
- `HandTray.vue` — рука игрока; расширяется при наведении, кидает/берёт карты.
- `TabletopContextMenu.vue` — ПКМ-меню; у фрейма есть «Редактировать фрейм» и «Перевернуть фрейм (F)».
- `FrameEditorDialog.vue` — редактор двух сторон фрейма; флаги прав видны только хосту.
- `TabletopPlayerStrip.vue` — аватары/руки/peek-панель.
- `ChipEditorPanel.vue` / `GamepackEditor.vue` — редакторы фишек и паков.
- Горячие клавиши и правила действий — в `hotkeys.ts` и `inputController.ts`.
- Reference drag/pointer обработка: canvas слушает pointerdown/move/up; `HandTray` перекрывает
  canvas, поэтому `inputController` дополнительно слушает `window.pointermove` и обновляет ghost
  через `updateGhostPointerPosition`, если `event.target !== canvas`.

### UI-конвенции

- Vue SFC пишутся с `<script setup vapor lang="ts">`.
- Стили Tabletop — через `--tt-*` CSS-переменные, см. `src/assets/css/tabletop.css`.
- Новые строки интерфейса — только в оба locale-файла (`ru.json` и `en.json`), ключи вида
  `tabletop.*`; JSON держится отсортированным.
- Названия штампа/формы: `tabletop.shape.<id>` — у каждой новой формы в `shapesRegistry.ts`
  должны быть обе переводные подписи, иначе в селекте будет ключ.

## 5. Что сейчас есть в Tabletop

Полный перечень — в ROADMAP, здесь важное для контекста:

- Canvas-стол: камера/зум/поворот, сетка, поля (в т.ч. паттерны/картинки), фишки,
  стопки, руки, кубики с пресетами, общая история бросков, скрытые броски мастера.
- Хост-авторитетная P2P-синхронизация, revision/snapshots, undo/redo; ленивая загрузка ассетов.
- До 10 слотов игроков (хост = мастер), команды, назначение слотов мастером.
- Подглядывание рук, инверсия видимости руки и кражи карт; peek-сигналы и live-обновление.
- Рисование: libmypaint WASM, кисти, ластик, smudge, fill, слои, лассо и undo по автору.
- Свет: до 3 ламп, цветные тени (мировая shadow-маска до 2048 px по длинной стороне,
  не зависит от камеры и кэшируется; стол — полная с полями, поверхности на поле —
  маска без полей; сэмплирование instanced, один draw на кастера/лампу; culling мелких
  и вне мира; длина тени зависит от мощности лампы, ambient стирает хвост тени,
  мягкое сжатие яркости), мерцание обновляется 30 Гц; отключаемый; минимум сэмплов
  тени — 48. Дефолт новой сессии
  (зафиксирован по скриншоту): мир 50×30, staging вкл (X, 10 клеток, рамка 2 px),
  ambient 10, сэмплы 48, две тёплые лампы x=4/40, y=15, высота 30, сила 80, свеча 0.2×;
  стол `#6b4b32`, фон `#161413`.
- Per-fragment освещение поверхностей (surface-шейдеры, отдельные от старых tint/overlay
  программ): стол — матовый с мелкой фактурой, поле — свой материал с фактурой, бевелом
  и высотой 3 (лёгкая тень, opacity 0.5); бумага фреймов, глянцевая бумага карт, пластик
  фишек и металлические штампы (R8-маска, диффуз печати сохраняется); GGX-lite блики,
  бевел стола/фреймов/поля по SDF (с sheen-подсветкой кромки) и фишек/карт по
  альфа-силуэту, процедурная detail-текстура. У полей две shadow-маски: полная (с полями)
  для стола и без полей для сущностей поверх поля — иначе очистка силуэта поля стирает
  чужие тени на доске.
- Бюджет рендера: внутреннее разрешение канвы ограничено ~2560×1440 (2K) для 4K/2K-
  экранов; обычный 1080p остаётся FullHD. Свет/мерцание обновляются 30 Гц (idle-цикл
  рисует только 30 fps при анимированном свете), интеракции/анимации — до 60 fps.
  Если в документе есть видимые штрихи рисования или активен инструмент paint, бюджет
  снимается и используется полный DPR-кап (как до 2K-бюджета).
- Фон при включённом свете — освещаемый «пол» по worldPos (backgroundWorldColor):
  ambient-составляющая с AO-затемнением у стола + прямой свет ламп (N·L, falloff,
  цвет/мерцание). Стол отбрасывает аналитическую мягкую тень — растянутую проекцию
  прямоугольника от каждой лампы (BACKGROUND_TABLE_HEIGHT, _SHADOW_SOFTNESS, _FLOOR_GAIN).
  При выключенном свете — прежний плоский outColor. Фон также получает аналитическую
  тень от коробки staging (u_box* в BACKGROUND_GLSL, только у игроков).
- Вокруг локального аватара (localSlotId из app → renderScene → drawPlayerTokens) рисуется
  круговая рамка цвета слота: отдельная кэшированная ring-текстура через unlit-field path.
- Аниматор: отложенные (delay) move/ghost-записи до своего startTime отдают стартовый
  кадр progress 0 — иначе после применения команды сущность на миг мигает в целевой
  точке. Локальный take_to_hand больше не отключает анимацию: карта летит к аватару;
  update_stack_items со spawnedHandItems тоже даёт ghost из стопки к аватару;
  play_from_hand летит из аватара к новой фишке (move-entry по instanceId). Контекст
  playerTarget берёт slot.worldPos.
- Разбор колоды жестом: при переносе одиночной стопки (≥2 items) удержание LMB
  включает линейный предпросмотр её элементов (`getStackSpreadLayoutItems`,
  placement id `stackId:index`, `GhostLinePreviewState.spreadStackId`). Pointermove
  до таймера не отменяет жест. На отпускании `commitGhostLineLayout` с
  `spreadStackId` создаёт `chips` по placement-ам и отправляет `ungroup_stack`
  (undo восстанавливает стопку); рендерер рисует элементы как ghost-чипсы.
- Модалка «Добавить на стол» (`TabletopAddEntitiesDialog`): каталог из
  `buildAddableEntities` (пак/поле/карта/чип), фильтр типа и поиск по name/kind,
  чекбоксы, «Выбрать все»/«Сбросить выбор», кнопка с числом выбранных и
  подтверждением вторым кликом при >100. Сверху список добавленного
  (`session.spawnedPacks`) с кнопками «Сброс» и «Удалить». Одиночные добавления
  получают уникальный `packInstanceId` и запись SpawnedPack с
  `addedKind/templateId/templateKind`; `spawnPack` тоже пишет `addedKind:'pack'`.
  «Сброс» заново спавнит шаблон/пак и удаляет старый instance.
- Привязка стопок к паку: `ChipStackItem.packInstanceId?` хранит пак элемента.
  `chipToStackItem`/`stackItemsWithPack` переносят его через сборку/слияние/разбиение;
  новая стопка получает общий пак, если все элементы из одного пака. `createDrawnChips`
  и выдача в руку берут `item.packInstanceId ?? stack.packInstanceId`. Удаление пака
  (`remove_pack_instance`) фильтрует элементы внутри стопок (legacy fallback на пак
  стопки), удаляет опустевшие стопки и пересчитывает packId частично очищенной.
- Ghost-удержание: `ghostRotate` исключён из старой ветки отмены long-press при
  движении >6px. Иначе `startGhostMove` вызывался повторно и сбрасывал точку старта
  (карта «возвращалась»). Во время 250 мс pointermove просто ведёт призрак.
- Там же: запекание SVG-текстур идёт через очередь `chipBakeQueue` с лимитом
  4 параллельных задачи и бюджетом старта 6 мс на кадр (rAF), без дублей
  (`bakingKeys`); при `destroy()` очередь очищается, in-flight проверяют
  `disposed`. Отсортированные lists сцены кэшируются в `sortedSceneCache`
  по `session + revision` с проверкой identity исходных массивов.
- Контактные тени: opacity 0.28, padding ratio 0.18 (min 0.15 / max 0.82);
  у карт/фишек/стопок внутренний SDF уменьшен на 15% (`CONTACT_SHADOW_BODY_INSET`)
  и заливается внутри — тень заходит под прозрачный зазор SVG-рамки и всегда
  стыкуется с корпусом; поля outside-only. Тень каждого поля рисуется
  непосредственно перед ним в sortedScene-порядке, поэтому верхнее поле
  перекрывает тень нижнего, но сохраняет свою тень на нижнем.
- Hero-чипы: в `TabletopHeroChipFields` (на `PlacedChip`, `ChipStackItem`, `HandItem`)
  поля `isHeroChip`, `heroSpeed`, `heroVisionBright/Dim/Dark`, `heroAllSeeing`,
  `heroBlinded`, `heroPlayerSlotId`, `heroFamiliarChipIds` (массив; legacy
  `heroFamiliarChipId` мигрируется при чтении), `heroBattleTrackerId`,
  `heroFlashlightBrightness` (0..100), `heroFlashlightEnabled`, `masterId`
  (instanceId фишки-владельца у фамильяра); копируются через
  `model/heroChips.ts:pickHeroChipFields` во все chip↔stack item↔hand переносы.
  `heroName` (отображаемое имя героя в бою; fallback — `name` фишки).
  Поле скорости `heroSpeed` остаётся в модели, но его ввод временно закомментирован
  в UI (`TabletopHeroChipDialog.vue`).
  Права: `canInteractWithChip` для героя проверяет владельца по
  `heroPlayerSlotId`, для фамильяра — владельца его hero-мастера через
  `masterId` (рекурсивно); не-владельцу и без `masterId` доступен только
  мастер. Это же правило применяется к move/rotate/flip/update_chip/
  take_to_hand; `canInteractWithStack` также блокирует чужой hero-item в
  стопке. `update_hero_chip` разрешён мастеру и владельцу героя/фамильяра
  (не-мастеру нельзя менять `isHeroChip`); `set_hero_chip_player` — мастеру
  любой слот, игроку только заявить свободного героя или снять себя.
  UI: ПКМ по чипу — мастерский toggle «Геройская фишка» + «Настройки героя»
  для мастера/владельца, «Настройки фамильяра» для его владельца; у не-владельца
  скрыты редактирование и move/flip/rotate. В диалоге фамильяры — multiple
  select; при `update_hero_chip` с `heroFamiliarChipIds` команда синхронизирует
  `masterId` выбранных фишек, новому фамильяру копирует hero-статы
  (`copyHeroStatsToFamiliar`), а дальше фамильяр можно перенастраивать отдельно.
- Пинги: `TabletopPing {id,x,y,at,peerId}`, `session.pings`, TTL 2400мс;
  команда `ping_spot` (любой игрок, валидация границ стола, хост ставит at и
  peerId). Alt+click по пустому месту в ручном инструменте (поля считаются
  пустой поверхностью; staging игрокам недоступен) → `TtApp.pingAt(world)`.
  Звук `pingSound` в `playTabletopCommandSound`; DOM-слой
  `TabletopPingLayer.vue` рисует кольцо, а для вне экрана — стрелку на краю
  (локальный TTL по времени получения, чтобы не зависеть от часов клиентов;
  `v-show` в paint сохраняет component mounted, поэтому старые пинги не
  перезажигаются). Проекция мира в экран — `Camera2D.worldToScreen` (Y вниз).
- Режимы стола: `tabletopMode` (1 — `party` «Пати-гейм», 3 — `rpg` «НРИ»), 2 — рисование.
  `TabletopModeSwitch.vue` — общий сегментный radiogroup всех трёх режимов в
  постоянно видимом топбаре; `TabletopRulerToolbar` только в НРИ (не в пати):
  лейбл «Линейка» + ряд форм-радио «Линия», «Круг», «30°…120°» (15° убран);
  клик по активной форме выключает линейку, по другой — переключает.
  Длина line-линейки в `RulerState.lineSegments` (зафиксированные Shift+click
  сегменты) + текущий `path`; `getRulerLineTotals` считает сумму. Shift+click в
  line-режиме фиксирует сегмент до клика и стартует новый от него, после pointerup
  line-линейка остаётся активной; бейдж показывает текущее и `(всего)` для
  прямого и сеточного расстояния; предыдущие сегменты рисуются вместе с текущим.
  с кнопкой-тогглом и формами; `gameInterfaceVisible = activeTool !== 'paint'`.
  В НРИ доступен батл-трекер (см. ниже); рисование подземелий и войсченджер —
  будущие расширения. HandTray перенесён вниз по центру (handle сверху, при
  раскрытии body выезжает вверх; peek-indicator поднят над рукой), помощь — в
  нижний левый угол. Таймер-dock и DicePanel — в одном правом HUD-ряду
  (`tabletop-hud-right`: таймеры слева, кубики в углу), dock остаётся mounted
  под `v-show`; стили HUD-элементов приведены к полупрозрачной кнопке Dice
  (`var(--tt-bg)`, `opacity .58`, hover .95), не пересекаются с линейкой.
- Батл-трекер: `TabletopSession.battle?: TabletopBattle|null`
  (`combatantChipIds`, `currentIndex`, `roundSeconds`, `completedRounds`,
  `elapsedSeconds`), pure `model/battle.ts`. Команды: `battle_start` (мастер;
  автоматом все `isHeroChip` на столе по zIndex, дефолт раунда 6 сек),
  `battle_next_turn` (мастер или владелец текущего героя), `battle_set_combatants`
  (мастер; add/remove/reorder с сохранением текущего чипа), `battle_set_round_seconds`
  (1..3600), `battle_end`. При переходе через последнего участника
  `completedRounds++` и `elapsedSeconds += roundSeconds`; номер хода —
  `completedRounds * len + currentIndex + 1`.
  UI (только режим НРИ; в пати-гейм боевые компоненты скрыты): `TabletopBattleTop.vue` — кнопка «Начать бой» по центру сверху (мастер) и
  карусель 9 слотов с рамкой текущего хода и стрелками окна при >9; hover с
  портрета → `battleHoveredChipId`, hover с фишки → `battleHoveredStageChipId`
  (для любого, без permission-gate). `TabletopBattleHud.vue` — внизу справа:
  ход/раунд/внутриигровое время, «Закончить ход» владельцу текущего героя,
  мастеру «Следующий ход» (когда ход не его героя/не-героя), «Настройка боя»,
  «Завершить бой». `TabletopBattleDrawer.vue` — правый drawer мастера: HTML5
  drag-n-drop переупорядочивание, добавить только выделенные на столе фишки
  (`getBattleAddableChipIds`), убрать фишки, секунды раунда и «Пропустить ход»
  (мастер передаёт ход следующему, даже если ход чужого героя).
  `TabletopChipPortrait.vue` рисует SVG-портрет через `buildChipSideSvg`;
  renderer подсвечивает `battleTurnChipId` и `battleHoverChipId` (в paint
  подсветка отключена), app state: `battleHoveredChipId`,
  `battleHoveredStageChipId`, `battleDrawerOpen`.
- Комплекты: `TabletopSession.chipKits?: TabletopChipKit[]`;
  `TabletopChipKitChip = Omit<PlacedChip,'instanceId'|'worldPos'|'zIndex'> & {sourceChipId}`
  — полный снимок состояния без позиции. `model/chipKits.ts`:
  `createChipKitFromSession` (deep clone), `createChipKitSpawnChips` (новые id,
  сетка вокруг камеры, zIndex, ремап `masterId` и `heroFamiliarChipIds` внутри
  комплекта). Команды `chip_kit_create` (мастер; name + выбранные chipIds),
  `chip_kit_delete`, `chip_kit_spawn` (мастер; kitId + готовые chips).
  UI: `TabletopChipKitsDialog.vue` — кнопка «Комплекты» в топбаре мастера;
  широкая модалка (`UiDialog` prop `width`), сохранение выделенных фишек,
  список, «Заспавнить» (TtApp.spawnChipKit), удалить.
- Таймеры: общий `TabletopSession.timers?: TabletopTimer[]`, чистый модуль
  `model/timers.ts` (normal/hidden/flip/chess/cyclic), команды
  `timer_create` / `timer_action` / `timer_delete` / `timer_tick`. Создание и
  управление — всем игрокам, `timer_tick` — только хосту; хост-таймстамп
  `timer_action.at` проставляется в dispatch/applyHostIntent до broadcast.
  Тик хоста идёт каждые 250 мс, но команда отправляется только при смене
  отображаемой секунды/интервала или alarmSerial (обычно ~1 раз/сек).
  UI: `TabletopTimerDock.vue` (кнопки всех таймеров, звук+вспышка 2 с,
  скрытый таймер маскируется для не-мастера) и `TabletopTimerCreateDialog.vue`
  (5 видов; cyclic — несколько интервалов, chess — 2 стороны). Доступ: 8 таймеров,
  длительность 1с–24ч. Звуки `playTabletopTimerSound(short)` — короткий для cyclic,
  длинный (~1.4с) для конечных. После alarmSerial++ UI ловит событие и запускает
  сигнал/вспышку; конечный таймер остаётся `finished` (серый, 0:00), cyclic переходит
  на следующий интервал.
- Доп. к визуалу: кромки стола и полей получили маленькое скругление
  `SURFACE_CORNER_RADIUS = 0.28` (surface- и unlit-шейдеры, с учётом scale поля),
  бевел считается по SDF скруглённого прямоугольника (нормаль по градиенту SDF);
  контактная тень поля использует тот же радиус, фоновая тень стола — тоже.
- Визуальная ветка `visual/tabletop-materials-contact-shadows`: стол получил
  `MATERIAL_TABLE` (roughness 0.68, умереннее wood grain / вариацию roughness,
  более жёсткий falloff бевела), `TabletopLightingConfig.ambientColor` (UI-пикер,
  normalize, uniform в surface/background шейдерах), большой мягкий контактный
  shadow стола в background (не зависит от ламп) и instanced SDF-контактные тени
  для всех столешных объектов (`renderContactShadows`, один draw call, VAO +
  per-instance buffer, формы чипов по shapeId).
- Ветка `perf/tabletop-reactive-hot-path`: `pointerScreen`/`pointerWorld` вынесены
  из reactive `TabletopAppState` в обычные поля `TtApp`/`TabletopInputHost`.
  Deep-watch всего state заменён на лёгкий tuple-watch (session/revision,
  selectedIds.join, hovered, ghostMove refs, ruler refs) + отдельный watcher
  selectedIds; live-вращение вызывает invalidateRender напрямую. `render_update`
  читает `toRaw(session)`/`toRaw(selectedIds)`. `getStackHeight` кэшируется в
  renderer по identity `stack.items` (WeakMap + проверка length).
- Фокус и хоткеи: `isTypingTarget` блокирует только текстовые поля/textarea/contenteditable
  (range, checkbox, radio, color, file, select — не блокируют). После `change` не-текстовых
  контролов в `tabletopStage` снимается фокус; pointerdown по canvas сбрасывает фокус
  активного поля. Для number-инпута пробел и Ctrl/Meta-комбинации пропускаются в игру
  (цифры продолжают работать). Это чинит Space-панораму и Ctrl+Z после UI-контролов.
- Перенос (ghost move): обычный клик ставит выбранное без слияния (даже на стопку/карту);
  Alt(Opt)+клик сохраняет прежнее слияние (armStackHold merge / mergeSelectedWithChip).
  При активном ghost `tryStackModifierAction` не перехватывает Alt. Для одиночной
  карты/фишки удержание LMB (`ghostRotate`) коммитит перенос через
  `commitGhostMove({ forRotation: true })`, который возвращает центр/угол и гасит
  move-анимацию через `animations.clearEntity`; затем включается обычный
  rotatingTarget (шаг 15°). Для гостя есть `pendingGhostRotation` до ответа хоста.
  Короткий клик до таймера просто коммитит. Линейная раскладка для нескольких
  сохранена.
- Линейка: `computeRulerArea` считает области по клеткам, а не по мировому радиусу:
  square — 5-10-5 steps, hex — cube distance; поддерживаются grid.offset/rotation
  (GhostPathPreview.rotation, отрисовка клеток с поворотом). Shapes: line, circle и
  cone15/30/45/60/90/120 (getRulerConeAngle); cube удалён. Форма выбирается верхне-левой
  панелью `TabletopRulerToolbar` в режиме линейки (контекстное меню больше не содержит
  выбор формы).
- Давление пера: `TabletopDrawingBrushSettings.pressure?: number` (0..1, default 1)
  задаётся слайдером «Нажатие пера» в левой панели (pencil/eraser/smudge). Перед
  отправкой точки в libmypaint app вызывает `applyPressureSensitivity(pressure, brush.pressure)`:
  1 — фактическое давление, 0 — постоянное полное. Поле входит в snapshot кисти штриха
  и валидируется authority.
- Анимация карты из руки: для обычного (не quick) клика по руке
  `playHandItemToTable` передаёт `animationOriginWorld` точки аватара в ghostMove;
  `commitGhostMove` прокидывает её в `move_entities` как необязательный hint.
  `enqueueMove` использует эту точку для старта чипа, не меняя его координаты и
  поворот. При `cancelGhostMove`/снапшоте/очистке поле сбрасывается.
- Производительность рисования: промежуточные `DrawingLayerUpdate` активного
  локального штриха несут `deferMipmaps: true`. Рендерер при этом обновляет только
  level 0 (`texSubImage2D`) и временно ставит `TEXTURE_MIN_FILTER = LINEAR`, не
  вызывая `generateMipmap` на каждую точку пера. После `endLocalStroke` app в
  `finally` вызывает `refreshDrawingMipmaps(layerId)`; обычные (не deferred)
  обновления пересобирают mipmap сразу, как раньше. `pixels` в onUpdate теперь
  синхронный view на память WASM без лишней копии (читать только внутри callback).
- Ввод пером/планшетом: `.tabletop-canvas` имеет `touch-action: none` и
  `-webkit-touch-callout: none` (без этого Chrome может прислать pointercancel на
  первых точках и штрих обрывается); `getDrawingPressure` для мыши даёт 0.5, для
  pen/touch — фактическое давление, но при нулевом давлении драйвера — 0.5 вместо
  почти невидимых 0.05; pointermove в активном paint-жесте делает preventDefault.
- Рука: обычный клик по карте/фишке вызывает `playHandItemToTable` с флагом quick=false:
  карта создаётся в центре вида, сразу включается ghost-move и следующий клик ставит её.
  Alt(Opt)+клик — quick: сразу в центр вида. Удержание (>360 мс) — то же рубашкой вниз
  (faceDown=true), Alt+удержание — быстро рубашкой вниз. `createPlacedChipFromHand`
  принимает faceDown. Локальные take_to_hand/добор из стопки/play_from_hand
  анимируются от/к аватару; отложенные move/ghost-анимации до старта отдают стартовый
  кадр (фикс сетевого мигания).
- Фреймы: FrameEditorDialog теперь только настройки (размер, цвет, флаги, стиль/тип
  контента, картинка), текст вынесен в FrameContentDialog (Alt+Opt+клик по фрейму,
  видимая сторона; «Очистить сторону» делает её empty). Состояние
  `AppState.editingFrameContent = { frameId, side }`; `saveFrameContent` сохраняет текст
  или очищает сторону. Числа — новый `UiNumberInput` (−/+ без нативных спиннеров),
  в диалоге добавлены недостающие grid/gap/field-label/color-picker стили; textarea
  быстрого редактора красится темой (не цветом текста фрейма).
- Справка: `TabletopHelpPanel` — полупрозрачная ? в правом нижнем углу, при клике
  открывается прокручиваемая панель с группами (инструменты, карта/фишка, стак, рука,
  игрок, фрейм, камера/выделение, рисование). Esc/клик снаружи закрывают.
- Игроки — новый вид сущностей вне chips/stacks/fields/frames: необязательные
  `PlayerSlot.worldPos`/`rotation`, нормализуются `normalizePlayerTokenLayout`.
  Круглая аватарка 8×8 (`PLAYER_TOKEN_SIZE`) рисуется lit surface-шейдером
  (MATERIAL_PLASTIC, альфа-бевел; текстура печётся из дефолтного URL или mediaDb),
  входит в shadow-кастеры. Тянуть — перетаскивание, крутить — удержание (15°).
  Не выделяется, не стакается, не флипается. Валидная позиция — снаружи столешницы
  (8×8 не перекрывает world) и не дальше PLAYER_TOKEN_MAX_GAP=12 от края; проверяется
  и в authority. Команды move_entities/rotate_entities получили kind 'player' (только
  сам игрок или мастер); при pointerup позиция сбрасывается к исходной перед dispatch
  для корректного undo. Короткий клик по аватару → `handlePlayerAvatarClick` →
  `requestTabletopPeek`; рука — прежний `TabletopPlayerStrip` (низ удалён), плавает
  над аватаром через rAF + `getPlayerTokenScreenState`. Анимации карт к игроку и
  кражи используют slot.worldPos через `getPlayerSlotWorldTarget`.
- Рамка staging рисуется только мастеру. В настройках есть borderOpacity (0..100,
  дефолт 20%); старое поле borderWidth тоже участвует. Игроки рамку не видят.
- Звуки Web Audio (клик, шелест, thud поля, стопки, рука, кубики и т.д.).
- Анимации: move, стопки, перевороты, shuffle, раздача/сбор, полёт карты в чужую руку,
  переворот фрейма.
- Редактор паков и редактор фишек; встроенная библиотека форм/штампов.
- Сохранение/загрузка сессий через IndexedDB.

### Staging-зона (коммиты `9a60869`, `8cb2f8e`)

- Для игроков staging-полоса — непрозрачная коробка: `renderStagingBox` рисует
  canvas-текстуру (цвет `boxColor`, дефолт `#3b4652`; надпись `label`, дефолт
  «Зона мастера»; линии/уголки и текст цветом `borderColor`) через lit surface-шейдер.
  При `isStagingBoxDecorVisible` false (сторона < 2 world-единицы) остаётся только
  заливка. Коробка — shadow-кастер (elevation 4) для стола/полей/карт и аналитически
  затемняет «пол» в фоне; мастер видит содержимое и только свою рамку. Туман удалён.
- `TabletopSession.staging`: `{ enabled, axis: 'x' | 'y', cells, borderWidth, borderOpacity, borderColor, boxColor, label }`.
- `model/staging.ts`:
  - `getStagingRect(session)` — **X = правая полоса**, **Y = нижняя полоса**; ширина
    `cells * grid.cellUnits`, ограничивается размером мира;
  - `isPointInStaging`, `normalizeStagingConfig`.
- UI: аккордеон «Staging-зона мастера» в настройках стола (`tabletopStage.vue`):
  включение, ось, ширина в клетках, толщина рамки (px, 0..12), цвет.
- Рендер: для всех кроме мастера после всей сцены и оверлеев рисуется opaquely заливка
  `outColor`; после неё для всех рисуется рамка. Мастер видит зону и рамку.
- Hit test/выделение/hover: не-мастеру staging полностью исключён из hit-test и box selection
  (`inputController.ts`); мастер может выделять/перемещать.
- Звуки не фильтруются — это осознанное решение пользователя (suspense).
- Старые сессии получают дефолтный staging при `normalizeStagingConfig` в snapshot load.
- `update_environment` поддерживает частичный patch `staging` и `grid` — при правках не затирать
  соседние поля.

### Фреймы (коммиты `609b6e4`, `c60a208`)

- Модель: `TabletopFrame` с `front: TabletopFrameSide`, `back: TabletopFrameSide`,
  `isFlipped: boolean`, `playersCanControl: boolean`, `playersCanEdit: boolean`.
- `TabletopFrameSide`: `contentType: 'empty' | 'text' | 'image'`, `text`, `imageAssetKey?`,
  `textStyle: { fontFamily, fontSize, color, align }`.
- Старые фреймы мигрируются `normalizeFrame()` (плоские `contentType`, `text`, `imageAssetKey`
  → `front`, пустой `back`, флаги `false`). Вызывается в `applyAuthoritativeSnapshot`.
- `FRAME_TEXT_MAX_LENGTH = 1000` **на сторону**; `renderFrameTextCanvas(text, style)`:
  переносы по словам, подгонка шрифта вниз (минимум 4px), выравнивание left/center/right, цвет.
  Текст печётся в отдельный asset; стиль сохраняется в сессии.
- Текст запекается под размер фрейма: `renderFrameTextCanvas(text, style, size)`
  делает canvas с тем же aspect ratio, что и `size` (64 px/юнит, любая сторона
  ≤ 2048, шрифт масштабируется вместе с canvas). `saveFrameTextAsset(..., size)`
  используют `pasteFrameText`, `saveFrameEdit` и `updateFrame` (при изменении
  size хост перепекает текстовые стороны). В `TabletopFrameSide` хранится
  `textAssetSize`; в `applyAuthoritativeSnapshot` хост вызывает
  `refreshOutdatedFrameTexts()` — старые текстуры без размера/с другим размером
  перепекаются под текущий `frame.size`. `renderer.drawFrame` снова тянет
  текстуру на весь frame rect — это корректно, т.к. aspect совпадает. Картинки
  не менялись. Тест: `getFrameTextCanvasSize` в `frame.test.ts`.
- `FrameEditorDialog.vue` открывается из ПКМ-меню (`editingFrameId` в `appState`): две вкладки
  (front/back), ширина/высота, цвет фона, тип содержимого (пусто/текст/картинка), текст,
  шрифт (4 варианта из `FRAME_FONT_FAMILIES`), размер шрифта 4..96, цвет текста, align,
  загрузка/удаление картинки, флаги прав (только хост).
- `saveFrameEdit` в `app.ts` печёт тексты и диспатчит `update_frame` одним patch’ем.
  `pasteFrameText`/`pasteFrameImage` (Ctrl/Cmd+V) работают с `sideKey` видимой стороны.
  У `update_frame` есть inverse для undo.
- Права (`authority.ts`):
  - `move_entities`/`rotate_entities` по фрейму: хост или `playersCanControl`;
  - `update_frame`, где patch состоит только из `isFlipped`: хост или `playersCanControl`;
  - остальные правки контента/размера/цвета: хост или `playersCanEdit`;
  - менять сами флаги и удалять фрейм может только хост;
  - `isHitAllowed` в `inputController` пускает игрока к фрейму при любом из флагов;
    box-selection учитывает флаги.
- Переворот: `update_frame { isFlipped }` → `TabletopAnimationDirector.enqueueFrameFlip`.
  Ось — как у карт: `flipAxisFor(size.x, size.y)` (портрет → сжимается по X/вокруг
  вертикальной оси, ландшафт → по Y). Длительность `FLIP_DURATION` (160ms), лёгкий подъём,
  начало показывает `startFlipped`, после середины — `endFlipped`. `drawFrame` получает
  `getFrameSide(frame, transform?.isFlipped ?? frame.isFlipped)` — **не потерять это**.
  Звук: `playTabletopFrameFlipSound` (слои `cardRustle` + noise) в `audio/tabletopSounds.ts`.
  `update_frame` с `isFlipped` не должен дополнительно вызывать generic звук команды.
- Контекстное меню фрейма: edit — если `TtApp.canEditFrame(item)`, flip — если
  `TtApp.canControlFrame(item)`; «переместить/повернуть» для фрейма скрыты, если нет контроля.

### Рука / зона взятия в руку (коммит `18872af`)

- `HandTray.vue`: при переносе (`ghostMove.active`) и `canAcceptDrop` показывает две
  прозрачные половины `<div role="button">` («в открытую» / «в закрытую») с `:hover`-подсветкой
  и кликом/Enter/Space по всей половине. Отдельных `<button>`-плашек больше нет.
- Пока курсор над HandTray, `pointermove` приходит уже не в canvas. `inputController.ts`
  слушает `window.pointermove` (`onWindowPointerMove`) и, если target не canvas, обновляет
  ghost через `updateGhostPointerPosition`. Обычный canvas-обработчик использует тот же helper.
  Не возвращать замерзание призрака и не ломать `pointerenter/leave` у HandTray.
- Сама зона `hand-body` остаётся полупрозрачной (`--tt-accent-soft` в drop-valid).

### Размер руки, кольца речи и войс-ченджер у аватара (сессия 22.12)

- HTML-рука и peek-рука увеличены примерно вдвое: `.hand-card` 192 px, `.peek-panel__item`
  168 px (чипы 100/96 px), peek-панель `min(1080px, 100%)`, `max-height: 372px`.
  Панель чужой руки клампится по экрану с `halfWidth` 540 и `placeBelow` порогом 430.
  `cardOverlapPx` тоже удвоен: `16` для ≤3 карт, иначе `max(-96, 16 - count*6)`.
- `HandTray.vue` при активном бою резервирует справа место через CSS-переменную `--hand-reserve`:
  `344px` под `TabletopBattleHud` (right 12 + max-width 320) и `min(406px, 94vw)` при
  открытом `TabletopBattleDrawer` (хост). `left`/`max-width` руки считаются от этой
  переменной — при изменении размеров боевых панелей обновлять reserve.
- `TabletopPlayerStrip.vue` рисует кольца речи вокруг аватаров (`.player-speech-ring`,
  rAF-цикл по `TtApp.getPlayerTokenScreenState`). Состояние берётся из
  `useCallStore().allParticipants`: `isSpeaking && !isMuted`, как в `ParticipantCard`.
  Кольцо — HTML-оверлей в `.player-dock` (z 22, pointer-events none), поэтому следует за
  камерой/зумом; при отсутствии речи элемент не создаётся.
- Клик по своему аватару: `TtApp.handlePlayerAvatarClick` для local-слота закрывает peek и
  зовёт `TtApp.onLocalAvatarClick`, который `tabletopStage.vue` ставит в onMounted и
  снимает в onUnmounted. Колбэк вызывает общий `useCallStore().openVoiceChangerModal()`;
  состояние модалки — модульный `voiceChangerOpen` (ref), его же использует `CallView`.
  Клик по чужому аватару по-прежнему делает `requestTabletopPeek(slotId, 'all')`.
  Тест: `tests/app/tabletop/appAvatarClick.test.ts` (мокает net/session и IndexedDB).

### Удаление сущностей и создание фреймов рамкой (сессия 22.12, продолжение)

- Кольцо речи уменьшено: диаметр `radius * 2 * 1.24` (было 1.4), `opacity: 0.55`, почти
  вплотную к аватару/локальному цветному кольцу.
- Короткий клик по колоде больше не добирает карту: в `inputController.onPointerUp`
  (ветка `stackHoldAction.type === 'draw'` при ещё живом `holdTimer`) теперь
  `selectedIds = [stackId]` + `startGhostMove(...)`, как для чипов/полей/фреймов.
  Удержание (колесо добора) и Alt+клик (`drawStackTopToHand`) сохранены.
- `remove_entities { ids }` в `commands.ts`: удаляет chip/stack/field/frame по id; если
  удалён боец, `battle.combatantChipIds` чистится через `setBattleCombatants`.
  Inverse — `restore_entities` (снимки сущностей + опциональный снимок боя для точного
  undo). Обе команды разрешены только хосту в `authority.ts`; `restore_entities` нужен для
  undo через `dispatch`.
- `TtApp.deleteEntities(ids)` скрывает меню, после успеха чистит `selectedIds`, `hoveredId`
  и `battleHovered*`. `deleteSelected()` берёт selection, если он не пуст, иначе
  `hoveredId`; hotkey `Delete`/`Backspace` → `delete_selected` в DEFAULT и ARTIST
  keybindings. В `TabletopContextMenu` кнопка «Удалить» (`.menu-btn--danger`) добавлена
  в inspect- и selection-режимы только при `isHostMenu`.
- Режим фрейма: `TabletopAppState.frameCreateMode`, методы
  `TtApp.setFrameCreateMode()/toggleFrameCreateMode()`. Сбрасывается при смене
  tabletopMode/activeTool (кроме hand), по Escape и правому клику. `TabletopRulerToolbar`
  теперь видна и в party, и в rpg (пока activeTool !== paint); в ней кнопка «+ Фрейм»
  (`tabletop.frame_create_tool`, подсказка `tabletop.frame_create_drag_hint`).
  `inputController` при frameCreateMode по ЛКМ рисует `selectionBox`, на pointerup зовёт
  `TtApp.createFrameFromWorldRect(start, end)`: size = round(|dx|), round(|dy|)
  (1..200), top-left округляется до 0.5 и клампится по worldSize; после создания режим
  выключается. Курсор — `.tabletop-canvas--frame-create` (crosshair).
  `TtApp.createFrame()` из мастер-панели остался и использует общий `addFrameAt`.
- Тесты: `commands.test.ts` (remove+undo, battle), `authority.test.ts` (guest rejected),
  `inputController.test.ts` (драг-бокс), `hotkeysRedo.test.ts`, `appAvatarClick.test.ts`
  (delete selection/hover/guest, createFrameFromWorldRect). Проверено в Chrome:
  «+ Фрейм» → драг 14×12 → фрейм создан и режим выключен; ПКМ по фишке → «Удалить» →
  фишка исчезла; Delete над hovered-фишкой удаляет её.

### Штампы, формы и дефолтные паки (`b4331bb`, `f1e7052`)

- `engine/shapesRegistry.ts` — 132 встроенных SVG-формы/штампа (circle/square/diamond/...,
  оружие, стихии, предметы, руны, сёги-кандзи, животные/монстры, города и т.д.). Формы
  `innerSvg` работают и как базовая форма, и как штамп; переводы — `tabletop.shape.<id>`.
- Новые иконки для D&D: `house`, `tower`, `castle`, `bridge`, `gear`, `fist`, `dragon`,
  `goblin`, `ghost`, `slime`, `bat`, `spider`, `snake`, `fish`, `frog`, `tree`, `mushroom`,
  `bird`, `horse` (некоторые силуэты стилизованы — проверяй contact sheet перед массовым
  использованием).
- Дефолтные паки добавляет `ensureDefaultGamepacks()` (`defaultPacks.ts`), она вызывается при
  mount `tabletopStage` и `GamepackEditor`. Новые паки находятся в `contextPacks.ts`:
  - `builtin-pack-go-v1` — «Го (9×9)»: поле 18×18, по 81 камню каждого цвета (два стека сбоку),
    координаты A–I/1–9, звёздные точки, `kind` камней отдельный;
  - `builtin-pack-alias-v1` — «Алиас (Русский)»: 80 карт (20×4 категории), 1 колода, 2 команды,
    рубашка, стол-табло; у карты слово + категория, размер шрифта подбирается по длине;
  - `builtin-pack-hanabi-v1` — «Ханаби»: 25 шаблонов × копии = 50 карт (счётчики 3/2/2/2/1 по
    цветам), 8 подсказок, 3 ошибки, памятка-поле, общая рубашка; `kind: hanabi-deck`;
  - `builtin-pack-dnd-heroes-v1` — 20 героев + 20 локаций, карта города, 4 d20-пресета;
  - `builtin-pack-dnd-wilds-v1` — 14 зверей + 16 монстров + 16 локаций, карта диких земель,
    4 d20-пресета.
- Ассеты паков (доска Го, стол/обложка Алиаса, памятка Ханаби, две карты D&D) рисуются
  процедурно через `OffscreenCanvas` и сохраняются в MediaDB стабильными ключами
  `tabletop-builtin-*`. `contextPacks.ts` большой, но содержит только builders и canvas-отрисовку.
- **Важно:** `ensureDefaultGamepacks()` сохраняет пак только если `getPack(packId)` пуст.
  Если уже существующий в IndexedDB пак нужно изменить, надо менять id/версию или делать миграцию —
  простого «пересохранения» нет (старые паки `builtin-pack-poker-v3` / `builtin-pack-chess-v2`
  так и версионируются).
- Структурный тест `tests/app/tabletop/contextPacks.test.ts` мокает `tabletopDb`/`mediaDb`
  и проверяет количество карт/шаблонов, ссылки, bounding box, dice presets, формы.
  Canvas-генерация им не исполняется.

### Взятие/вставка карт: полезные договорённости последних сессий

- Alt/Opt+клик по фишке — взять в руку **открытой**; по колоде — добрать верхнюю карту в руку
  открытой (атомарная `request_draw_to_hand`).
- Ctrl/Cmd+клик по фишке — взять **закрытой**; по колоде — перемешать (не делить).
- В руке: `isFlipped=true` — владелец видит рубашку, другие значение (Ханаби); `isFlipped=false` —
  владелец видит лицо, другие рубашку (Алиас). Это основа новых паков.
- Карта в руке кликом выкладывается в центр текущей камеры.
- `HandTray.vue` / `inputController.ts` имеют тонкие event-контракты, описанные выше.
- `update_stack_items`: draw-to-hand со `spawnedHandItems` не должен считаться shuffle —
  `animationDirector.isShuffleCommand` и звук shuffle это проверяют; не сломать при правках.
- Новые карточные колоды для паков группируются при спавне по `kind` + точной `worldPos`;
  для одной колоды все карты должны иметь одинаковый `kind` и одну позицию.

## 6. Известные ограничения / открытые вопросы

- Правила и победа не автоматизируются — Tabletop это свободный стол. Туман войны тоже не
  реализован (в ROADMAP в планах).
- Мультивидовая группировка в стопку: undo пошаговый, не один шаг (пользователь принял).
- Автоцентрирование камеры у края не нужно — пользователь решил не делать.
- В ROADMAP открытые пункты: часть хоткеев — заглушки; тесты кубиков/сетевых команд/руки/стопок
  неполны (хотя базовые есть); есть вопросы по применению cursor/retry к личным и комнатным чатам;
  туман войны и автоматизация правил.
- Документация: `ROADMAP.md` обновлён по функциональности, но его шапка (18.12.2026, ветка `ds`)
  устарела; данный HANDOFF — фактический снимок на 20.12.2026, `main`.
- Не пушить без явной просьбы. Сейчас `origin/main` отстаёт на 26 коммитов; новые изменения
  сессии уже в `main` локально.

## 7. Последние важные коммиты

| Коммит | Что |
|---|---|
| `f1e7052` | Пять новых дефолтных паков + 19 D&D-штампов, тесты паков |
| `b4331bb` | Библиотека штампов с 37 до 113 форм |
| `18872af` | Прозрачные две половины HandTray, pointermove над рукой |
| `c60a208` | Анимация переворота фреймов, бумажный шелест, флаги прав |
| `609b6e4` | Двусторонние фреймы, редактор текста/картинок, шрифты |
| `8cb2f8e` | Настраиваемая рамка staging |
| `9a60869` | Staging-зона с маской для не-мастера |
| `f1dcbd2` | Alt/Ctrl-модификаторы колоды, слой одиночных фишек под стопками |

Перед работой полезно посмотреть `git show --stat <commit>` и соответствующие тесты.

## 8. С чего начинать следующему агенту

1. Прочитать этот файл, `ROADMAP.md` и последние 5–8 коммитов.
2. Проверить `git status --short --branch`: если чисто — ветка `main`; поверх кодовой базы `f1e7052` добавлен только docs-коммит этого HANDOFF.
3. Для задачи по Tabletop открыть:
   - состояние и права: `types/session.ts`, `engine/authority.ts`, `engine/commands.ts`, `engine/app.ts`;
   - рендер/ввод: `engine/renderer.ts`, `engine/inputController.ts`, `ui/tabletopStage.vue`;
   - соответствующую модель в `model/` и тесты в `tests/app/tabletop/`.
4. Делать минимальные изменения по существующим паттернам, не нарушая порядок слоёв рендера,
   проверку прав в authority и порядок normalize при загрузке.
5. После изменений: ESLint изменённых файлов → `bun run type-check` → `bun run test` →
   `bun run build` → `bun run build:native`. Коммитить в текущую ветку, не пушить.

## 9. Практические подсказки по коду

- `TabletopSession.staging`, `front/back`, `isFlipped`, `playersCanControl/Edit` — обязательные
  поля; при добавлении session-литералов в тестах/превью учитывать.
- `normalizeLightingConfig`, `normalizeStagingConfig`, `normalizeDrawingDocument`,
  `normalizeFrame` вызываются при снимке; новые поля старых сессий лучше нормализовать там же.
- Для сложных фич с большим количеством готовых данных (packs) держи builders отдельно от
  `defaultPacks.ts`, как сделано в `contextPacks.ts`; UI-слой не должен знать про seed.
- Где лежат UI-общие компоненты: `src/components/ui/UiDialog.vue`, `UiButton.vue`,
  `UiToggle.vue`, `UiSelect.vue`, `UiSlider.vue` — все поддерживают `theme="tabletop"`.
- Иконки интерфейса: `AppIcon` (локальные SVG), `IdbImage` (ассеты из MediaDB).
- В i18n ключи не типизированы: опечатка не будет ошибкой TS, проверяй наличие ключа в обоих
  locale JSON. Интерполяция — `{name}`; плюрализация — через `Intl.PluralRules` в helpers.
- Небольшой визуальный чек формы/штампов удобно делать через временный SVG contact sheet
  (rsvg-convert/Chrome), но временные файлы держать вне репозитория.
- `git log` — линейная история; ветки `input-system`, `ds`, `main` и др. могут содержать старые
  линии, но текущая работа — в `main`. Проверяй `git log --oneline --decorate -5` перед слиянием.

## 10. Войс-ченджер (звонок)

- Пакет: `signalsmith-stretch@1.3.2` (MIT, ESM+WASM). Импортируется **только динамически**
  внутри `src/services/audio.ts:ensureVoiceChangerNode()` при первом включении эффекта.
- Настройки профиля: `AudioSettings.voiceChangerEnabled`, `voicePitchSemitones` (-12..12),
  `voiceFormantSemitones` (-8..8); дефолты добавлены в `generateDefaultProfile` и
  `normalizeUserProfile` подхватывает их для старых профилей. UI:
  `src/features/call/ui/VoiceChangerModal.vue` (кнопка «Войс-ченджер» в футере `CallView`);
  два режима «Обычный голос» / «Изменённый голос» + слайдеры тона/форманта.
  Доп. эффекты: reverb, muffle, radio, chorus, ring-mod, psycho echo — у каждого
  поля `voice…Enabled` / `voice…Strength` (0..100, дефолт 60), у `voiceRingModFrequency`
  диапазон 30..300 Гц (дефолт 80); UI-секция «Эффекты» с флагами и ползунками силы.
- Тракт: mic source → RNNoise → highpass → [Signalsmith Stretch | bypassGain] → gain →
  **voiceEffectsGraph** → compressor → analyser + MediaStreamDestination; soundpad
  по-прежнему подмешивается в destination. Эффект-цепочка (все узлы создаются на графе):
  reverb (Convolver с 1.8 с синтетическим импульсом, dry + wet≤55%), muffle/бочка
  (lowpass 700 Гц + peaking 320 Гц +6 дБ), radio (HP 320, LP 3200, peaking 1800 +4 дБ,
  WaveShaper tanh, oversample 2x). Далее: chorus/удвоение — 4 delay-голоса
  12/21/32/47 мс с независимыми LFO 0.27/0.43/0.61/0.83 Гц, глубиной ±4.5..9 мс и pan
  −0.75/+0.65/−0.35/+0.45; `chorusDry = 1 − amount×0.5`, `chorusWet = amount×0.85` (на 100%
  wet преобладает, звучит явно). ring-mod — sine 30..300 Гц в AudioParam.gain (dry/wet
  0..100%). psycho echo — HP280/LP3200, короткий comb delay 6.3 мс с feedback 0.42 и два
  независимых feedback-эха 155/235 мс (feedback 0.42/0.34, LFO 0.17/0.23 Гц, глубины
  ±4/3.5 мс, pan −0.7/+0.7); **без convolver**. Telephone/граммофон удалён. Каждая стадия
  имеет dry/wet gain; сила — смесь 0..100%; reverb/chorus/psycho добавляются к dry.
  `setVoiceEffects()` плавно обновляет gain-параметры; вызывается из `syncAudioSettings`;
  `buildMicrophoneGraph` читает те же поля из `MicrophoneOptions`. При выключенных флагах
  dry=1/wet=0. Осцилляторы стартуют при сборке графа и останавливаются в dispose.
  Stretch создаётся строго mono: `numberOfInputs:1, numberOfOutputs:1, outputChannelCount:[1],
  channelCount:1, channelCountMode:'explicit'`; сразу `configure({blockMs:40, intervalMs:10,
  splitComputation:true})`. `schedule()` получает `output: audioContext.currentTime + latency()`,
  `semitones`, `formantSemitones`, `formantCompensation:false`.
- Bypass: постоянный лёгкий тракт highpass → bypassGain → gain (Gain 1/0). При
  `voiceChangerEnabled=false` («Обычный голос») тяжёлая Stretch-нода отключена и освобождена
  (`disconnect` + `port.close`), bypassGain=1; при включении нода создаётся/подключается
  highpass → Stretch → gain, bypassGain=0. **Не рвать/переподключать bypass-провод**: именно
  disconnect/reconnect прямого highpass→gain ломал микрофон после возврата на обычный голос.
  При смене тона/форманта внутри включённого режима узлы не пересоздаются:
  `setVoiceChangerSettings` ставит schedule-задачи в очередь, `syncAudioSettings` вызывает его
  без `reconfigureMicrophone`. При смене устройства/RNNoise/компрессора граф пересобирается и
  учитывает текущие voice-настройки.
- Тесты: `tests/call/audioSession.test.ts` (ленивая загрузка, mono-опции, configure 40/10/split,
  bypassGain 1/0 без разрыва bypass-провода, освобождение/пересоздание ноды, schedule
  output=currentTime+latency, отсутствие rebuild микрофона при смене тона, а также
  начальные/живые dry-wet параметры reverb/muffle/radio и освобождение эффект-узлов;
  отдельные тесты на новый chorus/ring/psycho, частоту ринга и остановку LFO).
  Production-проверка:
  `vite build` выносит `SignalsmithStretch-*.js` отдельным ~99 КБ
  lazy-чанком; в обычном Chrome через `vite preview` (headless Chrome не запускает AudioWorklet)
  worklet загрузился, latency 0.05 с, audio context running.
- Исправление бага «после любого изменения параметров собеседник перестаёт слышать,
  а после перезахода всё снова работает»:
  - снимок `appliedMicId/appliedRnnoise/appliedCompressor/appliedVoice*` в
    `useCallStore` теперь модульный (общий для всех экземпляров стора). Раньше он
    был локальным для каждого `useCallStore()`, поэтому первое же изменение из
    `VoiceChangerModal` (или `SettingsView`) считало устройство/RNNoise/компрессор
    изменившимися и зря вызывало `reconfigureMicrophone`;
  - локальный поток меняется только через `PeerMesh.replaceStream(old, new)`
    (replaceTrack на тех же sender'ах). Нельзя делать `removeStream()+addStream()`
    в одном тике: в Chrome `sender.replaceTrack(null)` применяется асинхронно,
    `addStream` ещё видит старый `sender.track` и вызывает `pc.addTrack()` —
    создаётся новый transceiver с пересогласованием и новый поток у собеседника,
    а его Web Audio-граф остаётся на старом (уже остановленном) потоке.
    `rtc.ts` и direct-сессия теперь переподключают `MediaStreamAudioSourceNode`
    при смене входящего потока;
  - регрессионные тесты: `tests/call/callStoreAudio.test.ts` (свежий экземпляр
    стора не пересобирает микрофон при смене только voice-настроек, но
    пересобирает при реальной смене устройства) и `tests/network/peerMesh.test.ts`
    (`replaceStream` не создаёт transceiver'ов). Проверено в Chrome 159 (CDP,
    fake-mic + AudioWorklet): после смены тона/форманта и эффектов RMS потока
    остаётся ~0.4.


## 11. Dungeons / Clipper2 (этап 1 — ядро)

- `vendor/Clipper2-Clipper2_3.0.0` (C++17, Boost Software License). Сборка:
  `bun run build:clipper2-wasm` (`scripts/build-clipper2-wasm.sh`, em++):
  `src/features/tabletop/wasm/clipper2.mjs` + `.wasm` + `.d.mts`.
  C++ обвязка `src/features/tabletop/native/clipper/clipper2_wasm.cpp`:
  `tt_clip_boolean` (PolyTree64 → `{outer, holes}`-полигоны), `tt_clip_inflate`,
  `tt_clip_simplify`; вход/выход — packed Int32, координаты = мир × `CLIPPER_SCALE` (1024).
  Обвязка использует EvenOdd fill при вводе, `NonZero` при нормализации результата.
  Ленивый TS-модуль: `src/features/tabletop/geometry/clipper.ts`
  (`clipperBoolean`, `clipperInflate`, `clipperSimplify`). Тесты: `tests/app/tabletop/clipper2.test.ts`.
- Модель: `TabletopDungeon { id, bounds: Vec2[], walls: TabletopDungeonPolygon[],
  baseLight: 0|1|2, cleanThreshold?, material? }`, `session.dungeons: TabletopDungeon[]`
  (`normalizeDungeons` в `applyAuthoritativeSnapshot`, пустой массив в `createDefaultSession`
  и `packEditor`). `TabletopChipConfig.light?: ChipLightSettings { enabled, level:'bright'|'dim',
  radius, intensity, color }` — пока только тип/`normalizeChipLight` (UI и расчёт света — дальше).
- `model/dungeon.ts`: point-in-polygon по кольцам (EvenOdd), `createDungeonFromBounds`
  (walls = сам bounds — монолит), `applyDungeonShape` (intersection с bounds → difference/union,
  затем `cleanDungeonWalls` = морфологическое ОТКРЫТИЕ: Inflate(-T) → Inflate(+T) → Simplify;
  для твёрдого монолита стен именно -T/+T удаляет тонкие перемычки и островки),
  `clipDungeonWallsToBounds`, `translateDungeonClamped`, footprint фишки (OBB по
  `aspectW*scale/aspectH*scale/rotation`), `isFootprintPositionValid`,
  `findNearestFloorPosition`.
- Команды: `set_dungeon { dungeon }` / `remove_dungeon { id }` — только хост (authority
  проверяет finite-координаты в пределах мира, bounds≥3, baseLight 0..2); inverse/undo
  через снимок предыдущего `TabletopDungeon`. Тесты: `tests/app/tabletop/dungeon.test.ts`.
- Ещё НЕ сделано (следующий этап): UI-редактор (кисти rect/20-gon/free polygon, вершины,
  move), рендер стен/тумана, light field + heroVision B, explored memory, GM-вид от фишки,
  коллизия при драге/перемещении чипов, UI света в редакторе фишки/героя, визуальный
  light mesh и интеграция с inputController/undo.

### Этан 2: редактор, стены, туман, свет фишек

- `model/dungeonEditor.ts` — локальное reactive-состояние: active, targetId, tool (rect/circle/polygon/move),
  mode (carve/fill), snap, cleanThreshold, draft, preview.
- `engine/app.ts`: `setDungeonEditActive`, `setDungeonTool/Mode`, `selectDungeon`,
  `snapDungeonPoint`, `applyDungeonBox` (новый данж = bounds; иначе кисть),
  `addDungeonDraftPoint`/`commitDungeonDraft` (free polygon; замыкание кликом у первой точки),
  `commitDungeonPreview` (после move/vertex drag: clip walls to bounds → `set_dungeon`),
  `updateDungeonBaseLight`, `setDungeonCleanThreshold`, `resolveDungeonChipCollisions`
  (выталкивает чипы/стопки из стен после правки данжа).
- `inputController.ts`: при `dungeonEditor.active` перехват pointerdown раньше фишек/фреймов;
  rect/circle драг через `selectionBox`; tool 'move' — вершина bounds по близости (12/zoom)
  либо перемещение всего данжа clamped по worldSize; right click — снять draft/выйти; Escape.
  В `commitGhostMove` финальные позиции chip/stack клампятся `clampChipTargetToDungeon`.
- `ui/dungeonOverlay.ts`: 2D canvas поверх WebGL (`.tabletop-dungeon-overlay`, pointer-events:none,
  z=4). Рисует заливку стен (EvenOdd), bounds, вершины при активном редакторе, draft-полигон,
  preview; поверх — туман (offscreen canvas, 8px/юнит, blur 1.5px): visible → чисто,
  explored → 45% затемнение, unseen → 86%. При `gmViewChipId === null` у мастера тумана нет.
- `model/dungeonVision.ts`: световое поле и зрение типа B. `getLightLevelAt` вычисляет
  уровень по принципу: `baseLight` данжа + источники (только внутри своего данжа):
  `level = sourceLevel - (dist > radius/2 ? 1 : 0)`, по стенам есть LOS-проверка; свет
  складывается через max. Для точки: `level 2 → heroVisionBright`, `1 → heroVisionDim`,
  `0 → heroVisionDark`; `heroAllSeeing` — все клетки bounds, `heroBlinded` — 0. Сетка 0.5 юнита;
  маска кешируется по `session.revision` + позициям/статам зрителей; explored-биты копятся
  в module-level `exploredCache` по ключу `sessionId:slotId`.
- `TabletopDungeonPanel.vue` — панель в режиме RPG (кнопка «Данж» в `TabletopRulerToolbar`):
  выбор/новый данж, 4 инструмента, carve/fill, snap, cleanThreshold, baseLight (0/1/2),
  «Замкнуть полигон», «Готово». `TabletopRulerToolbar` скрывается на время редактора.
- Свет фишек: `ChipLightSettings` уже в типах; `ChipEditorPanel.vue` — секция «Свет фишки»
  (toggle, level bright/dim, radius, intensity, color) в шаблоне пака. `TabletopHeroChipDialog.vue`
  — те же поля (только мастер), сохраняются через `update_chip { config.light }`; старые
  `heroFlashlight*` пока остаются в данных для миграции, `getChipLight` в vision использует
  конфиг, а при его отсутствии — fallback на heroFlashlight. `authority.update_chip` запрещает
  не-хосту менять `config.light`. `gmViewChipId` в `TabletopAppState` + пункт ПКМ «Смотреть
  от фишки» у hero-чипа (только хост), сбрасывается при новом snapshot.
- Этап 3: explored-память стала слепком — `exploredTerrain` (overlay) хранит по клеткам
  последнее реально увиденное (0 пусто / 1 пол / 2 стена) и рисует его Ч/Б непрозрачно
  (фишки под слепком не видны; тайно добавленная стена не появится до пересмотра).
  Визуальный свет: `getChipLightVisibilityPolygon` (raycast по рёбрам стен, 48 сэмплов
  окружности + углы вершин) + additive radial gradient в overlay (clip по полигону); кеш
  по `session.revision`. `playHandItemToTable({quick:true})` клампится по стенам.
  Ограничения: световой слой — Canvas2D clip-градиенты, не буквальный TRIANGLE_FAN-меш;
  линейная раскладка (`commitGhostLineLayout`) всё ещё не клампится; нет отдельного
  unit-теста editor-взаимодействия (проверено смоуком в браузере).

### Этап 4: правки по скриншоту

- Коллайдер фишек/стопок = 80% визуального размера (`DUNGEON_COLLIDER_SCALE=0.8` в `getChipFootprint`/`getStackFootprint`):
  фишка 1×1 проходит коридор шириной 1 клетка. Тест в `dungeon.test.ts`.
- Свет данжа перенесён из 2D-overlay в WebGL: `renderer.renderDungeonLightLayer` строит
  world-space canvas (12 px/юнит) с additive-градиентами по visibility-полигонам и рисует
  его через `fieldProgram` (blend `SRC_ALPHA, ONE`) между полями/сеткой/рисованием и фреймами/фишками.
  Overlay-версия света удалена; туман остаётся поверх сцены.
- Туман переписан: `FOG_SCALE=12`, непрозрачная база (alpha 1 — фишки в тумане не видны),
  explored-слепок рисуется в отдельный canvas и накладывается с `filter: blur(2.4 клетки)`
  (мягкая бесформенная память), видимая зона вырезается `destination-out` с blur и
  дилатацией на 1 соседнюю клетку (без зубцов на стенах). Память — rgba ~0.13–0.14 альфы,
  едва светлее тумана; тёмные стены памяти — 0.12.
- Инструмент «Круг»: `TtApp.getDungeonDragBox()` + `drawDungeonCirclePreview` в overlay —
  пунктирная окружность по факту снапа, заливка по режиму, центр и подпись радиуса.

## 12. Редактор паков V2: шаблоны → варианты → колоды

### Модель (`types/gamepack.ts`, `model/packTemplates.ts`)
- `TabletopGamepack.schemaVersion = 2`, без миграции: `DB_VERSION = 2` в `tabletopDb.ts`,
  upgrade удаляет старый `gamepacks` store (сессии остаются), после чего сидинг создаёт новый эталон.
- Новые поля пака: `meta { locale: string|null; players?: {min,max}|null; tags: string[] }`,
  `templates: ChipTemplateDef[]`, `variants: CardVariant[]`, `decks: GamepackDeck[]`,
  `palettes: GamepackPalette[]`. Старые `chips`/`chipBacks`/`flippable` в шаблоне удалены.
- `ChipTemplateDef`: `parentId?`, обязательный `kind`, `entityType`, `isTwoSided`, `canTakeToHand`,
  `recommendedHandSize`, `abstract`, `config: ChipTemplateConfigPatch` (sparse override, включая
  `front`/`back`), `variables: PackVariableDef[]` (key/type/defaultValue).
- `CardVariant`: `templateId`, `values: Record<key, string|number|boolean|LocalizedPackValue>`,
  `sortOrder: number`, `paletteId?`, `name?`, `overrides?`.
- `LocalizedPackValue { universal?, byLocale?: Record<locale,string> }` — подстановки по локали;
  `selectLocalizedText` (override → universal → любой).
- `packTemplates.ts`: `getTemplateChain`, `mergeTemplateConfig` (объекты глубоко, массивы с id
  (штампы) мержатся по id), `resolveTemplate(pack, id, {values,paletteId,locale,overrides})`,
  `resolveVariant`, `resolveDeck`, `getSortedDeckVariants`, `resolvePackTemplateForSpawn`,
  `getPackSpawnableTemplates` (неабстрактные шаблоны + все варианты), `hasPackChipTemplate`.
  Переменные: defaults → палитра → значения варианта; строки `$token` и `{{var}}` резолвятся
  (включая цепочки токенов и локализованные значения).
- `GamepackChipTemplate` теперь resolved-объект (`isTwoSided`, `backConfig`, `config`, `kind`,
  `templateId`, `variantId`, `variableValues`). Рантайм (app.ts/sessionActions.ts/addEntitiesCatalog)
  переведён с `pack.chips.find`/`pack.chipBacks` на `resolvePackTemplateForSpawn`; рубашка берётся
  из `backConfig`; `flippable` в PlacedChip всё ещё есть, но = `isTwoSided` (при false переворот запрещён).
- `selectors.ts` и `stackActions.ts`: снято ограничение `kind === kind` — в стопку можно класть
  любые фишки; `kind` стал обязательным у шаблонов (в рантайме — через resolved).

### Сидинг и эталонный покер (`model/referencePoker.ts`, `engine/referencePacks.ts`)
- Удалены `defaultPacks.ts`, `contextPacks.ts`, старые шахматы/го/ханнаби и т.д.
- `ensureReferenceGamepacks` (вызывается в tabletopStage вместо ensureDefaultGamepacks) создаёт
  сукно в mediaDb и пак `reference-poker-v2`, если его нет.
- Пак: 8 шаблонов: `poker-card` (abstract, 2×3, 2 sides, `{{rank}}`, `$suitShape`/`$suitColor`,
  back pattern), 4 suit-шаблона (heart/club/spade/diamond, abstract), 3 фишки 5/25/100.
- 52 `CardVariant`: id `poker-${suit}-${rank}`, rank localized (ru: В/Д/К/Т; en J/Q/K/A),
  `sortOrder = suitIndex*100 + rankIndex+1` (2 = 1, ... A = 13), `paletteId:'classic'`.
- Колода `poker-deck` (52 variantIds), палитры `classic`/`vintage` (paper, ink, suit colors,
  backColor/backAccent). Смена `deck.paletteId` меняет resolve без новых вариантов
  (runtime-спавн смотрит `variant.paletteId`, у сида classic).
- Сцена: сукно 24×15, 52 карты рубашкой вверх в одну стопку (kind/position bucket), 6 мест × 3
  номинала × 10 фишек. В `sceneChips.templateId` теперь может лежать id варианта.

### Новый редактор (`ui/GamepackEditor.vue`, старый удалён вместе с packEditor/ChipEditorPanel)
- Explorer: паки + добавление; дерево шаблонов с вложенностью и микропревью (SVG из
  `buildChipSideSvg` через resolved-конфиг), колоды, палитры; создание пустых колод/палитр/шаблонов;
  инспектор шаблона: name/kind/parent/entityType/isTwoSided/canTakeToHand/abstract, таблица
  переменных (key/type/default), удаление с подтверждением; инспектор колоды: имя, палитра,
  таблица вариантов с превью, sortOrder/name; инспектор палитры: key/value.
- Метаданные пака: name/description/version/locale (из localeState.locales)/players min-max/
  tags/maxActivePlayers; сохранение в tabletopDbService, создание/удаление пака, подтверждение.
- i18n: новые ключи `tabletop.pack_*` в ru/en.
- Проверено смоуком в браузере: сид, explorer, превью «Карта · Черви» (2♥), колода 52 строки.
- Ещё НЕ сделано: UI-генератор вариантов (создание 52 из таблицы значений), полноценный
  редактор сторон/штампов для V2-шаблонов (старый ChipEditorPanel удалён), UI локализованных
  значений/редактор палитр с добавлением переменных, кросс-паковые ассеты, новый scene-editor,
  общий enum 100 локалей, пресеты дайсов/сцена в новом редакторе.

### Этап 5: генератор вариантов и будущие заметки
- `packTemplates.generateVariantsForDeck` — чистая генерация: оси значений переменных через запятую,
  декартово произведение, автоматический name (шаблон `{{template}} {{values}} {{key}}`),
  `sortOrder = start + i*step`, палитра; существующие варианты с тем же template+values
  переиспользуются (идемпотентно), добавляются в deck.variantIds. Покрыто тестом.
- В инспекторе колоды — кнопка «Сгенерировать варианты»: выбор шаблона, поля значений переменных
  (placeholder = default), start/step sortOrder, шаблон имени, палитра, счётчик комбинаций.
- ROADMAP: на будущее — обложка пака из выбранной фишки/карты, селекторы палитры и локали
  в explorer пака (дефолт — первая палитра и локаль приложения), общий enum локалей.

## 13. Редактор сторон V2-шаблона (завершение редактора)

- `ui/TemplateSideEditor.vue` — восстановлен из старого ChipEditorPanel (адаптирован):
  редактирует одну `ChipSideConfig` (base shape/pattern/color/stroke, doubleStroke, anchorBox,
  stamps: slot/shape/text/font/colors/scale/rotation add/remove, cardLayout). Пропсы
  `side`, `aspectW`, `aspectH`; без metadata/back-полей/выбора рубашки.
- В `GamepackEditor.vue`: при выборе шаблона строится `sideDraft` = resolved-template с
  палитрой первого палитра пака; вкладки «Лицо»/«Оборот» (вторая только при isTwoSided),
  поля aspectW/H/scale, правка света (`sideDraft.config.light`) и side-editor.
  «Применить вид» → `diffTemplatePatch(sideDraftBaseView, draftView)` → `mergeTemplateConfig`
  в `template.config`. Unchanged fields/переменные (включая `$suitColor`, `{{rank}}` и
  наследуемые штампы) остаются нетронутыми. Удалённый штамп кодируется `{id,$delete:true}`;
  `mergeTemplateConfig` его применяет (в т.ч. к унаследованному массиву).
- Авто-применение черновика при смене шаблона (к предыдущему шаблону) и перед сохранением
  пака; сброс черновика; индикатор несохранённых правок. Diff покрыт тестами.
- Палитра: добавление/удаление переменных (ввод ключа + значение). Шаблон: переменные
  key/type/default уже были.
- Проверено смоуком в браузере: side-editor показывает 2♥, «Оборот» показывает рубашку;
  ширина 2→2.5 применяется, сохраняется и остаётся после перезагрузки.
- Остается: UI локализованных значений по локалям (модель есть), выбор палитры/локали
  в explorer пака (future), обложка пака (future), сцена/дайсы в V2-редакторе, кросс-паковые
  ассеты; общий enum локалей.

## 14. Сцена в V2-редакторе и финиш UI

- `ui/PackSceneEditor.vue`: превью сцены на настоящем `GraphicsContext`/`Camera2D` через
  `createDefaultSession` (поля + chips). `buildPreviewSession`: собирает PlacedField и PlacedChip
  через `resolvePackTemplateForSpawn` (варианты и шаблоны), worldSize = реальные bounds
  (fallback 24×15), world — без лишнего поля.
- Добавление: select поля из fieldTemplates → `+ Поле`; select из
  `getPackSpawnableTemplates` → `+ Фишка`. Удаление выбранного. Drag фишки/поля (шаг 0.5),
  pan пустого места или средней кнопкой, wheel zoom. Для выбранного — X/Y/rotation/isFlipped,
  для поля — X/Y/ширина/высота. Свойства привязаны прямо к placement.
- В explorer пак теперь имеет узлы: Обзор, **Сцена**, Шаблоны, Колоды, Палитры.
- Палитра: добавление/удаление переменных.
- Проверено смоуком: сцена покера (1 поле / 232 объекта) рисуется, drag карты
  (poker-diamond-A: 12→13, 7.5→8.5), выбор показывает свойства.
- Ещё не сделано: UI локализованных значений (byLocale) в вариантах/переменных; пресеты
  дайсов в новом редакторе (их модель ещё в паке); обложка пака и explorer-палитра/локаль
  (future-заметки в ROADMAP); редактор ассетов/штампов одним списком (пока штампы — built-in
  shape registry).

## 15. Команды и пресеты кубиков в V2-редакторе

- Explorer: узлы «Команды · N» и «Пресеты кубиков · N».
- Команды: add/remove, name, color, canDraw.
- Пресеты кубиков: add/remove, выбор, name, modifier, группы count/die, кнопки STANDARD_DICE_TYPES
  для добавления кубиков, удаление группы, formula preview, создание через createDicePreset.
- i18n ключи pack_teams/pack_dice_presets (ru/en).
- Остается: UI локализованных значений, загрузка собственных полей/fieldTemplates в редакторе
  (сейчас можно добавлять только уже существующие шаблоны полей), обложка пака и селекторы
  палитры/локали в explorer пака (ROADMAP future), общий enum локалей.

## 16. UX-чистка V2-редактора после фидбэка

- «Колода/Колоды» в UI переименованы в «Стопка/Стопки» (i18n ru/en), «Карты стопки».
- Генератор вариантов очищен: убраны «Первый sortOrder», «Шаг sortOrder» и выбор палитры
  у генератора. sortOrder теперь выставляется автоматически: следующий = max(сортировки
  в стопке)+1, шаг 1; в таблице вместо input-поля просто № (read-only индекс). Палитра
  выбирается один раз в шапке стопки; при её смене paletteId проставляется всем вариантам
  этой стопки. Генератор по умолчанию выбирает дочерний шаблон (масть), а не корень.
- В генераторе показаны примеры первых 4 карт (имя + значения), счётчик комбинаций;
  подсказка объясняет, что пустое поле = default, генерируются все комбинации,
  последнее поле меняется быстрее. Оставлено поле шаблона имени.
- «Как применяются значения»: для выбранного шаблона показываются итоговые значения
  переменных с учётом наследования и первой палитры (rank → 2, suitShape → spade,
  suitColor → #1e293b), рядом — собственные переменные шаблона.
- Side-черновик автоматически пересобирается при изменении effective-переменных,
  первой палитры или parentId, если нет неприменённых правок стороны. Теперь значения
  переменных реально видны в форме/штампах/цветах редактора стороны.
- `getVariantCombinations` / `formatVariantName` вынесены в packTemplates; тесты зелёные.

## 17. Пересборка редактора: строки данных, привязки, shape-переменные

- Вместо скрытого генератора комбинаций — **таблица строк стопки** (`deckVariantRows`):
  колонки = effective-переменные выбранного «шаблона таблицы», строка = CardVariant,
  порядок строк = sortOrder (номера read-only). Ячейки типизированы: text/number,
  color (color input), shape (text + datalist из shapesRegistry).
- `+ Добавить строку`, `Вставить строки` (TSV/CSV, заголовки по ключам переменных
  или порядок колонок), `Размножить по дочерним шаблонам` (строки выбранного шаблона
  заменяются копиями для каждого child-шаблона; для 4 мастей). Правится templateId,
  name строки; удаление строки; выбор строки открывает детали.
- **Override света варианта**: панель «Свет этой карты» в деталях строки — enabled,
  level, radius, intensity, color; пишет `variant.overrides.light` (резолвится поверх
  шаблона), не трогая сам шаблон.
- **Привязки к переменным**: в инспекторе шаблона секция «Привязки к переменным» по
  свойствам: base shape/primary/stroke, для каждого штампа shape/text/color/textColor.
  Значение select — «Константа» или переменная/токен палитры; записывает `$var` для
  shape/color и `{{var}}` для text в sparse `template.config`. В списке видны и
  переменные типа переменной, и подходящие по типу значения палитры (colors для color,
  shape ids для shape, и т.д.). Уже существующие привязки из покерного сида читаются
  через `getMergedTemplateConfig` (raw config, без подстановки).
- Тип переменной `shape` добавлен (PackVariableDef), suitShape в сиде — типа shape;
  default value для shape в таблице переменных — select из shapesRegistry.
- Палитра показывает типизированные редакторы значений: color picker / select формы /
  число / текст (тип берётся из одноимённой переменной, иначе по виду значения).
- i18n: pack_deck_data/table_hint/table_template/row_* /rows_paste*/rows_multiply*/
  row_details/variant_light*/binding* (ru/en).
- Смоук в браузере: 52 строки и колонки rank/suitShape/suitColor, 15 binding target,
  «Форма штампа 1 = suitShape», добавление строки (53), вставка/datalist-редактор.
