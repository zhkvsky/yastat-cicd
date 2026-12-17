---
sidebar_position: 4
title: Релизы и уведомления
---

# Релизы, Release Notes и уведомления

## Релизы по тегам (`.github/workflows/release.yml`)

При пуше семантического тега формата `v*.*.*` (например, `v1.0.0`):

1. **Генерация Release Notes по коммитам** — скрипт собирает коммиты с предыдущего тега, группирует их по категориям Conventional Commits (`Features`, `Bug Fixes`, `CI/CD & DevOps`, `Documentation`, `Other`) и формирует ссылку на сравнение изменений.
2. **Кросс-компиляция релизных артефактов** — собираются бинарники `yastat-server` и `yastat-sync` с внедрённой версией тега (`-ldflags`) под `linux/amd64`, `linux/arm64` и `darwin/arm64`, упаковываются в `.tar.gz` с контрольными суммами `SHA256SUMS.txt`.
3. **Публикация в GitHub Releases** — создаётся релиз в интерфейсе GitHub с прикреплёнными архивами и сгенерированными Release Notes.
4. **Публикация контейнера в GHCR** — образ `ghcr.io/zhkvsky/yastat-cicd` помечается тегом релиза и `latest`.
5. **Уведомление в Telegram** — отправляется Markdown-сообщение с версией релиза и ссылкой на страницу релиза.

## Уведомления в Telegram (`.github/actions/notify-telegram`)

В конце каждого прогона (`if: always()`) отправляется webhook-запрос к Telegram Bot API (`parse_mode: Markdown`) со следующей информацией:

- статус пайплайна (`SUCCESS` / `FAILURE` / `CANCELLED`);
- репозиторий, ветка/тег, автор и короткий SHA коммита;
- **версия релиза** (`APP_VERSION`);
- статусы всех стадий (`Quality`, `Security`, `Build`, `Docker`, `Deploy`) и перечень контуров деплоя (`dev` / `test` / `prod`);
- прямая ссылка на запуск в GitHub Actions.

Для включения уведомлений достаточно задать два секрета в **Settings → Secrets and variables → Actions**:
- `TELEGRAM_BOT_TOKEN` — токен от `@BotFather`;
- `TELEGRAM_CHAT_ID` — идентификатор чата или канала.
