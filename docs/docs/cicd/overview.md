---
sidebar_position: 1
title: Архитектура CI/CD
---

# Архитектура CI/CD пайплайна

Вся автоматизация построена на **GitHub Actions** с модульной структурой: главный оркестратор делегирует задачи переиспользуемым шаблонам (**Reusable Workflows** и **Composite Actions**), а вспомогательные процессы вынесены в отдельные workflow-файлы.

## Граф зависимостей стадий (`needs`)

```mermaid
flowchart LR
    C["changes\n(paths-filter)"] --> Q["quality\n(_reusable-quality.yml)\nlint + unit-tests + PR report"]
    C --> S["security\n(_reusable-security.yml)\ngosec + govulncheck + gitleaks"]
    Q --> B["build\nGo binaries + checksums\n(upload-artifact)"]
    S --> B
    B --> D["docker\nGHCR build/push +\nTrivy CVE scan"]
    B --> DP["deploy\n(_reusable-deploy.yml)\nmatrix: dev / test / prod"]
    D --> DP
    Q --> N["notify\nTelegram Markdown webhook\n(if: always())"]
    S --> N
    B --> N
    D --> N
    DP --> N
```

## Многофайловая структура пайплайна

| Файл | Назначение | Триггеры |
|---|---|---|
| `.github/workflows/ci-cd.yml` | Главный оркестратор CI/CD | `push`, `pull_request`, `workflow_dispatch` |
| `.github/workflows/_reusable-quality.yml` | Переиспользуемый шаблон качества кода и тестов | `workflow_call` |
| `.github/workflows/_reusable-security.yml` | Переиспользуемый шаблон SAST и Secret Detection | `workflow_call` |
| `.github/workflows/_reusable-deploy.yml` | Переиспользуемый шаблон matrix-деплоя на контура | `workflow_call` |
| `.github/workflows/scheduled.yml` | Ночной аудит безопасности, тесты и проверка зависимостей | `schedule` (`0 3 * * *`), `workflow_dispatch` |
| `.github/workflows/release.yml` | Кросс-компиляция, Release Notes и GitHub Release | `push` тегов `v*.*.*` |
| `.github/workflows/docs.yml` | Сборка Docusaurus и деплой на GitHub Pages | `push` в `main` при изменениях в `docs/**` |

## Переиспользуемые Composite Actions

- `.github/actions/setup-go-env/action.yml` — единая настройка Go по `go.mod` с кэшированием модулей; используется во всех Go-джобах без дублирования шагов.
- `.github/actions/notify-telegram/action.yml` — формирование Markdown-отчёта (статусы всех джоб, версия релиза, контура деплоя) и отправка webhook-уведомления в Telegram API.

## Передача артефактов между стадиями

1. Джоба `build` собирает бинарники `yastat-server` и `yastat-sync` с `-ldflags`, вычисляет `SHA256SUMS.txt` и формирует `build-metadata.json`, после чего сохраняет всё через `actions/upload-artifact`.
2. Джоба `deploy` скачивает артефакты через `actions/download-artifact`, проверяет целостность контрольных сумм (`sha256sum -c`), запускает smoke-тест (`./yastat-server -version`) и публикует артефакт статуса деплоя `deploy-status-<env>.json`.
