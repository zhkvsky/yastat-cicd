---
slug: /
sidebar_position: 1
title: Введение в YaStat
---

# YaStat

**YaStat** — модуль аналитики и аудита корпоративных сервисов **Яндекс 360** (Почта, Диск, Мессенджер, Телемост), написанный на **Go** и **PostgreSQL**, с полным автоматизированным циклом **CI/CD на GitHub Actions**.

## Основные возможности

- **ETL-сборщик данных (`cmd/sync`)** — инкрементальная выгрузка статистики сотрудников и журналов аудита безопасности через Яндекс 360 API с курсорной пагинацией и пакетной записью (`pgx.Batch`).
- **Веб-сервер и дашборд (`cmd/server`)** — REST API + одностраничный интерфейс (`web/`) с KPI-карточками, графиками ApexCharts, поиском сотрудников и фильтрацией аудит-логов.
- **Контейнеризация** — multi-stage `Dockerfile` (Go 1.27 Alpine → Alpine 3.21, non-root пользователь `yastat`, встроенный `HEALTHCHECK`).
- **Модульный CI/CD** — линтинг, unit-тесты с race-детектором и отчётом качества в Pull Request, SAST (`gosec`), Secret Detection (`gitleaks`), сканирование зависимостей (`govulncheck`) и контейнеров (`Trivy`), матричный деплой на `dev`/`test`/`prod`, автоматические релизы по тегам и уведомления в Telegram.

## Архитектура проекта

```text
yastat-cicd/
├── cmd/
│   ├── server/main.go        # Веб-сервер (REST API + статика + планировщик)
│   └── sync/main.go          # CLI-воркер синхронизации Яндекс 360
├── internal/
│   ├── config/               # Конфигурация из окружения и .env
│   ├── handler/              # HTTP-обработчики REST API (/api/*)
│   ├── model/                # Доменные модели
│   ├── repository/           # Слой PostgreSQL (pgxpool)
│   ├── syncer/               # Оркестратор загрузки данных
│   ├── version/              # Метаданные версии сборки (-ldflags)
│   └── yandex/               # Клиент API Яндекс 360
├── web/                      # Frontend (Tailwind CSS + ApexCharts)
├── docs/                     # Документация проекта на Docusaurus
├── .github/
│   ├── actions/              # Composite Actions (setup-go-env, notify-telegram)
│   └── workflows/            # Главный CI/CD, reusable-шаблоны, release, scheduled, docs
├── Dockerfile                # Multi-stage сборка контейнера
└── docker-compose.yaml       # Локальный PostgreSQL
```

## Быстрая навигация

- [Быстрый старт](/getting-started) — запуск локально и в Docker
- [Справочник REST API](/api-reference) — все эндпоинты сервиса
- [Архитектура CI/CD](/cicd/overview) — схема стадий и шаблоны джоб
- [Правила и деплой](/cicd/rules-and-deploy) — ветки, пути, переменные и matrix-деплой
- [Качество и безопасность](/cicd/security-and-quality) — линтеры, PR-отчёты, SAST и Gitleaks
- [Релизы и уведомления](/cicd/releases-and-notifications) — теги, Release Notes и Telegram webhook
