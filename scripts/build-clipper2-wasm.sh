#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLIPPER_DIR="$ROOT_DIR/vendor/Clipper2-Clipper2_3.0.0/CPP/Clipper2Lib"
WRAPPER="$ROOT_DIR/src/features/tabletop/native/clipper/clipper2_wasm.cpp"
OUT_DIR="$ROOT_DIR/src/features/tabletop/wasm"

if ! command -v em++ >/dev/null 2>&1; then
  echo "em++ not found. Install Emscripten and make it available in PATH." >&2
  exit 1
fi

export EM_CACHE="${TTMP_EM_CACHE:-$ROOT_DIR/node_modules/.cache/emscripten}"
mkdir -p "$EM_CACHE" "$OUT_DIR"

em++ -O3 -std=c++17 \
  -I"$CLIPPER_DIR/include" \
  "$CLIPPER_DIR/src/clipper.engine.cpp" \
  "$CLIPPER_DIR/src/clipper.offset.cpp" \
  "$CLIPPER_DIR/src/clipper.rectclip.cpp" \
  "$WRAPPER" \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sEXPORT_NAME=createClipper2Module \
  -sENVIRONMENT=web,worker,node \
  -sALLOW_MEMORY_GROWTH=1 \
  -sFILESYSTEM=0 \
  -sNO_EXIT_RUNTIME=1 \
  -sEXPORTED_FUNCTIONS='["_tt_clip_boolean","_tt_clip_inflate","_tt_clip_simplify","_tt_clip_result_ptr","_tt_clip_result_size","_malloc","_free"]' \
  -sEXPORTED_RUNTIME_METHODS='["HEAP32","HEAPU8"]' \
  -o "$OUT_DIR/clipper2.mjs"

echo "Built:"
ls -lh "$OUT_DIR/clipper2.mjs" "$OUT_DIR/clipper2.wasm"
