#!/bin/bash
set -e

SERVER="root@209.161.106.134"

# Определяем корень проекта относительно самого скрипта (чтобы не зависеть от того, откуда он запущен)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "1. Собираем актуальный фронтенд..."
cd "$ROOT_DIR"
bun run build

echo "2. Копируем dist внутрь server/ для go:embed..."
rm -rf "$ROOT_DIR/server/dist"
cp -r "$ROOT_DIR/dist" "$ROOT_DIR/server/dist"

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
