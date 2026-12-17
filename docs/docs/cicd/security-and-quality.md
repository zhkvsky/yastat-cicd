---
sidebar_position: 3
title: Качество кода и безопасность
---

# Анализ качества кода и безопасность (DevSecOps)

## Анализ качества кода (`_reusable-quality.yml`)

### Линтинг и форматирование
- **`golangci-lint` v2** запускается с проектной конфигурацией `.golangci.yml` (включая строгие линтеры `wsl_v5`, `revive`, `misspell`).
- **`gofmt -l`** и **`go vet ./...`** проверяют форматирование и базовые статические дефекты.
- Результаты сохраняются в артефакт (`golangci-lint-report.json`) и отображаются как inline-аннотации на строках diff в Pull Request.

### Unit-тесты и покрытие
- Запускаются на всех ветках, кроме `main`/`master`, и во всех Pull Request:
  ```bash
  go test -race -coverprofile=coverage.out -covermode=atomic ./...
  go tool cover -func=coverage.out
  go tool cover -html=coverage.out -o coverage.html
  ```
- Отчёты `coverage.out` и `coverage.html` загружаются как артефакты пайплайна.

### Отображение Code Quality в Pull Request
На каждом Pull Request выполняется шаг публикации обновляемого (**sticky**) комментария со сводной таблицей:
- статус `golangci-lint` и `go vet`;
- итоговый процент покрытия unit-тестами и разбивка по пакетам;
- ссылки на артефакты и результаты проверок безопасности.

## Безопасность и анализ уязвимостей (`_reusable-security.yml`)

| Инструмент | Категория | Что проверяет | Формат отчёта |
|---|---|---|---|
| **Gosec** | SAST (Go) | SQL-инъекции, небезопасная криптография, права файлов, утечки ошибок | SARIF → GitHub Security + JSON artifact |
| **Gitleaks** | Secret Detection | Поиск случайно закоммиченных ключей, токенов и паролей по всей истории Git (`fetch-depth: 0`) | SARIF → GitHub Security + artifact |
| **govulncheck** | SCA / CVE (Go) | Уязвимости в зависимостях Go на уровне графа вызовов | Текстовый отчёт + Step Summary |
| **Trivy** | Container & FS Scan | Уязвимости ОС и библиотек в собранном Docker-образе | SARIF → GitHub Security |

Все SARIF-отчёты автоматически загружаются в **GitHub Security → Code Scanning** через `github/codeql-action/upload-sarif`.
