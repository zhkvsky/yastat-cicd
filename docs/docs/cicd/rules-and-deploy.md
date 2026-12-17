---
sidebar_position: 2
title: Правила запуска и деплой
---

# Сложные правила запуска и Matrix-деплой

## 1. Ограничения по имени ветки

| Стадия / Джоба | Правило ветки | Поведение |
|---|---|---|
| `unit-tests` | `github.ref != 'refs/heads/main' && github.ref != 'refs/heads/master'` | Запускается при коммитах на **всех ветках, кроме `main`/`master`**, и на всех Pull Request |
| `docker` push в GHCR | `github.ref == 'refs/heads/main' \|\| startsWith(github.ref, 'refs/tags/v')` | На feature-ветках и PR выполняется только тестовая сборка без публикации |
| `deploy` → `dev` | `develop`, `feature/*`, `main` | Автоматический деплой в dev-контур |
| `deploy` → `test` | `main`, `release/*` | Деплой в тестовый контур |
| `deploy` → `prod` | Теги `v*` или ручной `workflow_dispatch` | Деплой в production-контур |

## 2. Ограничения по изменённым файлам и директориям

В `ci-cd.yml` джоба `changes` (`dorny/paths-filter`) анализирует diff:

- **`go_code`** (`cmd/**`, `internal/**`, `go.mod`, `go.sum`, `.golangci.yml`, `Makefile`) — запускает линтинг, unit-тесты, SAST и сборку бинарников.
- **`container`** (`Dockerfile`, `docker-compose.yaml`, `web/**`, `cmd/**`, `internal/**`) — запускает сборку Docker-образа и Trivy-сканирование.
- **`docs`** (`docs/**`) — обрабатывается отдельным пайплайном `docs.yml` с триггером `paths: ['docs/**', '.github/workflows/docs.yml']`.

Если коммит затрагивает только `docs/**` или `README.md`, тяжёлые этапы сборки Go и деплоя пропускаются.

## 3. Управление через переменные окружения и секреты

| Переменная / Секрет | Тип | Назначение |
|---|---|---|
| `ENABLE_DEPLOY` | Repository Variable (`vars`) | Включение/отключение стадии деплоя (`'false'` отключает деплой) |
| `ENABLE_SECURITY_SCAN` | Repository Variable (`vars`) | Включение/отключение SAST и Secret Detection |
| `DEPLOY_TARGETS_OVERRIDE` | Repository Variable (`vars`) | Переопределение JSON-массива контуров деплоя (например `["dev","test"]`) |
| `TELEGRAM_BOT_TOKEN` | Repository Secret | Токен Telegram-бота для webhook-уведомлений |
| `TELEGRAM_CHAT_ID` | Repository Secret | ID чата/канала для получения отчётов |
| `GITHUB_SHA`, `GITHUB_REF_NAME`, `GITHUB_RUN_NUMBER`, `GITHUB_ACTOR` | Predefined variables | Версия, метаданные сборки, ссылки в отчётах |

## 4. Matrix-деплой по контурам (`dev` / `test` / `prod`)

В `_reusable-deploy.yml` целевые окружения передаются динамически в `strategy.matrix`:

```yaml
strategy:
  fail-fast: false
  matrix:
    environment: ${{ fromJSON(inputs.environments) }}
```

Каждый элемент матрицы:
1. Регистрирует деплой в **GitHub Environments** (`dev`, `test`, `prod`) с отображением статуса в разделе **Deployments**.
2. Скачивает бинарный артефакт из стадии `build` и проверяет `SHA256SUMS.txt`.
3. Выполняет smoke-проверку (`./yastat-server -version`).
4. Генерирует и загружает артефакт `deploy-status-<env>.json` и сводку в `$GITHUB_STEP_SUMMARY`.

## 5. Запланированный пайплайн (Scheduled Pipeline)

Файл `.github/workflows/scheduled.yml` запускается автоматически по cron-расписанию (`0 3 * * *` — ежедневно в 03:00 UTC) и вручную через `workflow_dispatch`:
- полный прогон `go test -race ./...`;
- аудит безопасности (`gosec`, `govulncheck`, `gitleaks`, `Trivy`);
- проверка устаревших Go-зависимостей (`go list -m -u all`);
- отправка ночной сводки в Telegram.
