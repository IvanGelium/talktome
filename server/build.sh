#!/bin/bash
set -e

# 1. Собираем актуальный фронтенд
cd .. && bun run build

# 2. Копируем dist внутрь server/ для go:embed
rm -rf server/dist
cp -r dist server/dist

# 3. Компилируем бинарник под Linux (x86_64)
cd server
env GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -mod=vendor -ldflags="-s -w" -o bin/relay .

# 4. Удаляем временную копию dist
rm -rf dist

echo "Готово! Бинарник собран в server/bin/relay"