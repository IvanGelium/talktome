# libmypaint WASM bridge

Собственная сборка кистевого ядра для рисовалки. В репозиторий положены
исходники libmypaint, поэтому сборка не зависит от системного libmypaint.

## Состав

- `vendor/libmypaint-1.6.1` — upstream libmypaint 1.6.1.
- `vendor/json-c-0.17` — зависимость libmypaint для чтения `.myb`-кистей.
- `talktome_mypaint_wasm.c/.h` — небольшой C-мост между движком и TypeScript.
- `CMakeLists.txt` — сборка libmypaint, json-c и моста в ES-модуль WASM.
- `config.h` — конфигурация libmypaint без GLib/GObject.

В libmypaint добавлена одна функция публичного API:
`mypaint_brush_set_rng_seed()`. Она нужна для детерминированного реплея
штрихов с общим seed на всех клиентах. Изменены только
`mypaint-brush.c` и `mypaint-brush.h`.

## Сборка

Нужны CMake, Python 3 и установленный Emscripten (`emcmake`, `emcc`).

```bash
bun run build:drawing-wasm
bun run test:drawing-wasm
```

Скрипт сборки сам задаёт `EM_CACHE` внутри `node_modules/.cache/emscripten`,
потому что Homebrew-кэш Emscripten может быть недоступен для записи.
Компиляция идёт с `-O2 -ffp-contract=off -fno-fast-math`: без
недетерминированной FMA-контрактации и fast-math.

Результат:

- `src/features/drawing/wasm/libmypaint.mjs`
- `src/features/drawing/wasm/libmypaint.wasm`

`.mjs` — ES-модуль (default export `createLibMyPaintModule`), а не
глобальный скрипт. Он подходит для Web Worker и Node (Node используется в
smoke-тесте).

## API моста

Движок и поверхность — непрозрачные указатели, памятью управляет JS через
`ttmp_brush_create/destroy` и `ttmp_surface_create/destroy`.

- `ttmp_brush_load_json` — загрузить `.myb`.
- `ttmp_brush_set_setting` / `ttmp_brush_get_setting` — по canonical name
  (`radius_logarithmic`, `opaque`, `color_h`, `color_s`, `color_v`, `eraser`,
  `hardness`, ...). Полный список из 64 настроек и 18 входов доступен через
  `ttmp_brush_setting_count`, `ttmp_brush_setting_name` и т.п.
- `ttmp_brush_set_rng_seed` — seed генератора случайности на штрих.
- `ttmp_brush_new_stroke`, `ttmp_brush_stroke_to` — события пера.
- `ttmp_surface_read_rgba8` / `ttmp_surface_write_rgba8` — обмен
  прямоугольниками в обычном straight-alpha RGBA8.
- `ttmp_surface_take_dirty_rect` — накопленный прямоугольник изменений с
  последнего вызова (учитывает все вызовы `stroke_to`).

Внутри libmypaint поверхность 15-битная premultiplied RGBA. Мост
конвертирует её в 8-битный straight RGBA для загрузки в WebGL/Canvas и
обратно. Новый слой после `ttmp_surface_create` прозрачный.

`ttmp_brush_stroke_to` сам оборачивает вызов в atomic begin/end: без этого
libmypaint оставляет dabs в очереди и пиксели не появляются.

## Детерминизм

Для одинакового результата все клиенты должны использовать этот один
`libmypaint.wasm`, одинаковые параметры кисти и seed из сетевого штриха, а
также передавать `dtime` из события, а не локальные часы. Квантование
координат/давления и протокол совместных штрихов появятся на следующем шаге
в TypeScript. Патч RNG-seed уже готов для этого.

## Ограничения текущего шага

Сейчас используется `MyPaintFixedTiledSurface`: один плотный буфер
фиксированного размера, разбитый на тайлы 64×64. Он прост и подходит для
первой проверки рисования. Разреженные тайлы, настраиваемые callbacks и
отдельные документы слоёв — следующий уровень интеграции.
