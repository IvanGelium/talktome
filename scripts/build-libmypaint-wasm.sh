#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NATIVE_DIR="$ROOT_DIR/src/features/drawing/native"
BUILD_DIR="$ROOT_DIR/node_modules/.cache/libmypaint-wasm-build"

if ! command -v emcmake >/dev/null 2>&1; then
  echo "emcmake not found. Install Emscripten and make it available in PATH." >&2
  exit 1
fi

# Homebrew's Emscripten sysroot cache is read-only; keep Emscripten's generated
# cache in the gitignored dependency cache instead.
export EM_CACHE="${TTMP_EM_CACHE:-$ROOT_DIR/node_modules/.cache/emscripten}"
mkdir -p "$EM_CACHE"

emcmake cmake -S "$NATIVE_DIR" -B "$BUILD_DIR" -DCMAKE_BUILD_TYPE=Release
cmake --build "$BUILD_DIR" --target talktome_mypaint_wasm

echo "Built:"
ls -lh "$ROOT_DIR/src/features/drawing/wasm/libmypaint.mjs" \
       "$ROOT_DIR/src/features/drawing/wasm/libmypaint.wasm"
