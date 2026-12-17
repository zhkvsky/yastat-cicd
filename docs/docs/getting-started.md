---
sidebar_position: 2
title: Быстрый старт
---

# Быстрый старт

## Требования

| Инструмент | Версия | Назначение |
|---|---|---|
| Go | 1.27+ | Сборка и тестирование бэкенда |
| Docker & Compose | Актуальная | PostgreSQL и сборка контейнера |
| Node.js | 20+ | Локальная сборка документации Docusaurus |
| golangci-lint | v2 | Локальная проверка код-стайла |

## 1. Подготовка окружения

Скопируйте шаблон переменных окружения и задайте токен Яндекс 360:

```bash
cp .env.example .env
```

Запустите PostgreSQL через Docker Compose:

```bash
docker compose up -d
```

При необходимости загрузите демонстрационные данные для локальной проверки:

```bash
make seed
```

## 2. Сборка и запуск

```bash
# Собрать оба бинарника с метаданными версии (-ldflags)
make build

# Проверить встроенную версию релиза
./bin/yastat-server -version
./bin/yastat-sync -version

# Запустить веб-сервер (http://localhost:8080)
make run
```

## 3. Тестирование и линтинг

```bash
# Unit-тесты с покрытием (coverage.out и coverage.html)
make test

# Тесты с race-детектором
make test-race

# Линтер golangci-lint (.golangci.yml)
make check
```

## 4. Сборка Docker-образа

```bash
docker build \
  --build-arg APP_VERSION=v1.0.0 \
  --build-arg APP_COMMIT=$(git rev-parse --short HEAD) \
  --build-arg BUILD_TIME=$(date -u +%Y-%m-%dT%H:%M:%SZ) \
  -t yastat:local .
```
