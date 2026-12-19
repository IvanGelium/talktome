#!/bin/bash
set -e

SERVER="root@209.161.106.134"

# Определяем корень проекта относительно самого скрипта (чтобы не зависеть от того, откуда он запущен)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "1. Собираем актуальный фронтенд..."
cd "$ROOT_DIR"
if command -v emcmake >/dev/null 2>&1; then
  bun run build:drawing-wasm
else
  echo "  emcmake не найден — используем закоммиченный libmypaint.wasm"
fi
bun run build

# Vite кладёт libmypaint wasm в dist/assets с хешем в имени. Go-сервер
# встраивает весь dist, но без этого файла рисование на проде молча не стартует.
MYPaint_WASM="$(find "$ROOT_DIR/dist/assets" -maxdepth 1 -type f -name 'libmypaint-*.wasm' -print -quit)"
if [ -z "$MYPaint_WASM" ]; then
  echo "libmypaint wasm не найден в dist/assets — пересобираем." >&2
  bun run build:drawing-wasm
  bun run build
  MYPaint_WASM="$(find "$ROOT_DIR/dist/assets" -maxdepth 1 -type f -name 'libmypaint-*.wasm' -print -quit)"
fi
if [ -z "$MYPaint_WASM" ]; then
  echo "Ошибка: libmypaint wasm всё ещё отсутствует в dist/assets." >&2
  exit 1
fi
echo "  Найден $MYPaint_WASM"

echo "2. Копируем dist внутрь server/ для go:embed..."
rm -rf "$ROOT_DIR/server/dist"
cp -r "$ROOT_DIR/dist" "$ROOT_DIR/server/dist"
mkdir -p "$ROOT_DIR/server/dist/assets"
cp "$MYPaint_WASM" "$ROOT_DIR/server/dist/assets/$(basename "$MYPaint_WASM")"
test -s "$ROOT_DIR/server/dist/assets/$(basename "$MYPaint_WASM")"

echo "3. Компилируем бинарник под Linux (x86_64)..."
cd "$ROOT_DIR/server"
env GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -mod=vendor -ldflags="-s -w" -o bin/relay .

echo "4. Удаляем временную копию dist..."
rm -rf "$ROOT_DIR/server/dist"

echo "5. Отправляем бинарник и deploy.sh на сервер..."
scp "$ROOT_DIR/server/bin/relay" "$SERVER:~/relay.new"
scp "$SCRIPT_DIR/deploy.sh" "$SERVER:~/deploy.sh"

echo "6. Запускаем deploy.sh на сервере..."
ssh "$SERVER" "chmod +x ~/deploy.sh && ~/deploy.sh"

echo "Деплой успешно завершен!"
