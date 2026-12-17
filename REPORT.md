# Отчёт по практической работе «CI/CD»

- **Проект:** YaStat — веб-сервис аналитики и аудита сервисов Яндекс 360 (Go 1.27 + PostgreSQL + Docker)
- **Платформа CI/CD:** GitHub Actions
- **Открытый репозиторий:** https://github.com/zhkvsky/yastat-cicd
- **Документация (Docusaurus на GitHub Pages):** https://zhkvsky.github.io/yastat-cicd/
- **Релиз с Release Notes и артефактами:** https://github.com/zhkvsky/yastat-cicd/releases/tag/v1.0.0
- **Контейнерный реестр (GHCR):** https://github.com/zhkvsky/yastat-cicd/pkgs/container/yastat-cicd
- **История запусков CI/CD:** https://github.com/zhkvsky/yastat-cicd/actions

---

## Сводная таблица выполнения пунктов задания

| Раздел | Подпункты | Статус | Где реализовано / доказательство |
|---|---|---|---|
| **1. Выбор платформы и CI/CD пайплайн** | 1.1, 1.2, 1.3, 1.4 | Выполнено | `.github/workflows/ci-cd.yml`, сборка Go с `-ldflags`, `upload-artifact` / `download-artifact`, DAG (`needs`), predefined + `vars` + `secrets` |
| **2. Настройка деплоя** | 2.1 | Выполнено | `.github/workflows/_reusable-deploy.yml` — matrix-деплой на `dev` / `test` / `prod` с GitHub Environments, проверкой SHA-256 и smoke-тестом бинарника |
| **3. Нотификации и отчётность** | 3.1, 3.2 | Выполнено | `.github/actions/notify-telegram/action.yml` — Telegram Bot API webhook (`parse_mode: Markdown`), вывод версии релиза и статуса деплоя + `/api/version` и `-version` |
| **4. Шаблоны и расширяемость** | 4.1, 4.2, 4.4 | Выполнено | 2 Composite Actions + 3 Reusable Workflows + 4 верхнеуровневых workflow + `strategy.matrix` для контуров деплоя |
| **5. Анализ качества кода** | 5.1, 5.2, 5.3 | Выполнено | `golangci-lint` v2 (`.golangci.yml`), `go vet`, `gofmt`; unit-тесты на всех ветках кроме `main`/`master`; sticky Code Quality Report в Pull Request |
| **6. Безопасность и уязвимости** | 6.1, 6.2 | Выполнено | SAST (`gosec` → SARIF в GitHub Security), Secret Detection (`gitleaks` по всей истории Git → SARIF), SCA (`govulncheck`), Container Scan (`Trivy` → SARIF) |
| **7. Сложные правила запуска** | 7.1, 7.2, 7.3, 7.4 | Выполнено | Правила по веткам/тегам, фильтрация по изменённым файлам (`dorny/paths-filter` + `paths`), правила по переменным (`vars.*`), scheduled cron (`0 3 * * *`) |
| **8. Релизы и документация** | 8.1, 8.2, 8.3, 8.4 | Выполнено | Теги `v*.*.*`, автогенерация Release Notes из коммитов, публикация в GitHub Releases (`v1.0.0`), сайт документации на **Docusaurus** на **GitHub Pages** |
| **9. Бонусные интеграции** | 9.1, 9.2 | Выполнено | Multi-stage `Dockerfile` + публикация в GHCR, `Trivy` CVE-скан образа, `govulncheck`, единый GitHub Security Code Scanning (SARIF), Dependabot, бейджи в README, Mermaid-диаграммы в Docusaurus |

---

## Подробное описание по каждому разделу

### 1. Выбор платформы и создание CI/CD пайплайна (1.1–1.4)

- **1.1 Сборка приложения:** в джобе `build` (`.github/workflows/ci-cd.yml`) собираются два бинарных файла — веб-сервер `yastat-server` (`./cmd/server`) и ETL-воркер `yastat-sync` (`./cmd/sync`) с внедрением метаданных сборки (`Version`, `Commit`, `BuildTime`, `Environment`) через Go `-ldflags` в пакет `internal/version`.
- **1.2 Передача артефактов между стадиями:** джоба `build` сохраняет бинарники, `SHA256SUMS.txt` и `build-metadata.json` в артефакт `yastat-binaries` через `actions/upload-artifact@v4`. Стадия `deploy` скачивает этот артефакт через `actions/download-artifact@v4`, сверяет контрольные суммы (`sha256sum -c`) и выполняет smoke-тест (`./yastat-server -version`). Дополнительно сохраняются артефакты `lint-report`, `coverage-report` (включая `coverage.html`), `sast-gosec-report`, `gitleaks-secret-report`, `govulncheck-report`, `trivy-container-report` и `deploy-status-<env>`.
- **1.3 Структура пайплайна (steps и `needs`):** выстроен граф зависимостей:
  `prepare` → параллельно `quality` и `security` → `build` (`needs: [prepare, quality, security]`) → `docker` (`needs: [prepare, build]`) → `deploy` (`needs: [prepare, build, docker]`) → `notify` (`needs: [prepare, quality, security, build, docker, deploy]`, `if: always()`).
- **1.4 Переменные окружения и секреты:**
  - **Predefined variables:** `GITHUB_SHA`, `GITHUB_REF_NAME`, `GITHUB_REF`, `GITHUB_RUN_NUMBER`, `GITHUB_RUN_ID`, `GITHUB_ACTOR`, `GITHUB_REPOSITORY`, `GITHUB_EVENT_NAME`, `GITHUB_SERVER_URL`, `GITHUB_STEP_SUMMARY`.
  - **Repository Variables (`vars.*`):** `ENABLE_DEPLOY`, `ENABLE_SECURITY_SCAN`, `DEPLOY_TARGETS_OVERRIDE`.
  - **Repository Secrets (`secrets.*`):** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `GITHUB_TOKEN`.
  - **Workflow/Job `env`:** `APP_NAME`, `REGISTRY`, `CGO_ENABLED`, `GOOS`, `GOARCH`, `APP_VERSION`.

---

### 2. Настройка деплоя (2.1)

В файле `.github/workflows/_reusable-deploy.yml` реализована джоба-заглушка деплоя на три контура — **`dev`**, **`test`** и **`prod`**:
- Используются нативные **GitHub Environments** (`dev`, `test`, `prod`), благодаря чему история всех выкладок отображается в интерфейсе репозитория во вкладке **Deployments**.
- Для каждого контура заданы отдельные параметры окружения (количество реплик, уровень логирования, целевой URL `https://<env>.yastat.example.com`).
- Джоба скачивает артефакт сборки из стадии `build`, проверяет SHA-256 контрольные суммы, запускает `./yastat-server -version` и `./yastat-sync -version`, формирует JSON-манифест `deploy-status-<env>.json` (сохраняется как артефакт) и публикует сводную таблицу деплоя в Job Summary.

Подтверждённые запуски деплоя:
- `dev` и `test` при пуше в `main`: https://github.com/zhkvsky/yastat-cicd/actions/runs/50029110575
- `dev` на ветке `feature/ci-demo`: https://github.com/zhkvsky/yastat-cicd/actions/runs/50031164538
- `prod` при релизном теге `v1.0.0`: https://github.com/zhkvsky/yastat-cicd/actions/runs/50031191310

---

### 3. Нотификации и отчётность (3.1–3.2)

- **3.1 Webhook-уведомления в Telegram (Markdown):** реализован переиспользуемый Composite Action `.github/actions/notify-telegram/action.yml`, отправляющий POST-запрос на Telegram Bot API (`https://api.telegram.org/bot<TOKEN>/sendMessage`) с `parse_mode: "Markdown"`. Сообщение содержит статус пайплайна, репозиторий, ветку/тег, короткий SHA коммита, автора, статусы каждой стадии и кликабельную ссылку на запуск.
- **3.2 Отображение версии релиза и статуса деплоя:**
  - Внутри самого приложения добавлен пакет `internal/version`, CLI-флаг `-version` для обоих бинарников и REST-эндпоинты `GET /api/version` и `GET /api/health` (покрыты unit-тестами).
  - Версия релиза и статусы контуров деплоя отображаются в Telegram-уведомлениях, в `$GITHUB_STEP_SUMMARY`, в **GitHub Deployments** и через бейджи в `README.md`.

Пример успешной доставки уведомления о релизе в Telegram:
https://github.com/zhkvsky/yastat-cicd/actions/runs/50031191332

---

### 4. Шаблоны и расширяемость (4.1, 4.2, 4.4)

- **4.1 Шаблоны для джоб (Composite Actions и Reusable Workflows):**
  - `.github/actions/setup-go-env/action.yml` — единый шаблон настройки Go 1.27.x с кэшированием модулей.
  - `.github/actions/notify-telegram/action.yml` — шаблон форматирования и отправки Markdown-уведомлений в Telegram.
  - `.github/workflows/_reusable-quality.yml` — шаблон качества кода, unit-тестов и PR-отчёта.
  - `.github/workflows/_reusable-security.yml` — шаблон SAST, SCA и Secret Detection.
  - `.github/workflows/_reusable-deploy.yml` — шаблон matrix-деплоя.
- **4.2 Многофайловый пайплайн:**
  Главный оркестратор `.github/workflows/ci-cd.yml` подключает и вызывает 3 переиспользуемых workflow-файла (`uses: ./.github/workflows/_reusable-*.yml`), а специализированные задачи вынесены в `.github/workflows/release.yml`, `.github/workflows/scheduled.yml` и `.github/workflows/docs.yml`.
- **4.4 Использование `matrix` для выбора контура деплоя:**
  В `_reusable-deploy.yml` используется динамическая матрица `strategy.matrix.environment: ${{ fromJSON(inputs.environments) }}`. Набор контуров (`["dev"]`, `["dev","test"]`, `["prod"]`, `["dev","test","prod"]`) вычисляется в джобе `prepare` и передаётся в матрицу деплоя.

---

### 5. Интеграция инструментов для анализа качества кода (5.1–5.3)

- **5.1 Линтер:** в `_reusable-quality.yml` запускаются `gofmt -l .`, `go vet ./...` и **`golangci-lint` v2** по проектному `.golangci.yml` (включая строгие правила `wsl_v5`, `revive`, `misspell`). Отчёт сохраняется в `golangci-lint-report.json` и прикладывается как артефакт.
- **5.2 Unit-тесты на всех ветках, кроме `main`/`master`:** джоба `unit-tests` имеет явное условие:
  `if: ${{ inputs.run_tests && (inputs.allow_main_tests || (github.ref != 'refs/heads/main' && github.ref != 'refs/heads/master')) }}`
  - На ветке `main` (`push`) джоба **пропускается (`skipped`)** — видно в запуске [#10](https://github.com/zhkvsky/yastat-cicd/actions/runs/50029110575).
  - На ветке `feature/ci-demo` (`push`) и в Pull Request джоба **запускается** (`go test -race -coverprofile=coverage.out ./...`, покрытие **63.0%+**, генерируется HTML-отчёт `coverage.html`) — видно в запуске [#12](https://github.com/zhkvsky/yastat-cicd/actions/runs/50031164538).
- **5.3 Отображение Code Quality анализа в Pull Request:** джоба `pr-code-quality-report` в `_reusable-quality.yml` автоматически публикует и обновляет sticky-комментарий в Pull Request с таблицей статусов `golangci-lint` / `go vet` / `gofmt`, общим покрытием тестами и разбивкой покрытия по пакетам Go.

---

### 6. Безопасность и анализ уязвимостей (6.1–6.2)

Все проверки вынесены в `.github/workflows/_reusable-security.yml`:
- **6.1 SAST:** интегрирован **`gosec`** (`github.com/securego/gosec/v2`) — статический анализатор безопасности Go-кода. Генерируются отчёты `gosec.sarif` и `gosec.json`, SARIF автоматически загружается в **GitHub Security → Code Scanning** через `github/codeql-action/upload-sarif@v3`.
- **6.2 Secret Detection:** интегрирован **`gitleaks`** (v8.24.2) с полной проверкой истории Git (`fetch-depth: 0`) и конфигурацией `.gitleaks.toml`. Результаты выгружаются в формате SARIF в GitHub Security и как артефакт пайплайна.
- Дополнительно подключены **`govulncheck`** (SCA-анализ уязвимостей Go-зависимостей на уровне графа вызовов) и **Trivy** (`aquasecurity/trivy-action@v0.36.0`) для сканирования собранного Docker-образа на HIGH/CRITICAL CVE.

---

### 7. Сложные правила для сборки и деплоя (7.1–7.4)

- **7.1 Ограничения по имени ветки:**
  - `unit-tests` не запускаются при коммите в `main`/`master`, но запускаются на всех остальных ветках и в PR.
  - Публикация Docker-образа в GHCR выполняется только для `main` и тегов `v*.*.*` (на feature-ветках и PR выполняется только сборка и Trivy-скан без push).
  - Распределение контуров деплоя: `feature/*` и `develop` → `dev`; `main` → `dev` + `test`; `release/*` → `test`; теги `v*.*.*` → `prod`.
- **7.2 Ограничения по изменённым файлам/директориям:**
  - В `ci-cd.yml` используется `dorny/paths-filter@v3` (`go_code`, `container`, `docs`): изменения только в `docs/**` или `README.md` пропускают сборку Go, Docker и деплой (подтверждено, например, запуском [#9](https://github.com/zhkvsky/yastat-cicd/actions/runs/50028324321)).
  - В `docs.yml` используется нативный фильтр `paths: ['docs/**', '.github/workflows/docs.yml']` — документация пересобирается только при правках в `docs/`.
- **7.3 Правила по переменным окружения:**
  - `vars.ENABLE_DEPLOY != 'false'` (или `inputs.force_deploy == true`) управляет запуском стадии деплоя.
  - `vars.ENABLE_SECURITY_SCAN != 'false'` управляет запуском блока безопасности.
  - `vars.DEPLOY_TARGETS_OVERRIDE` позволяет переопределить целевой JSON-массив контуров деплоя без правки кода пайплайна.
- **7.4 Scheduled pipelines:**
  - `.github/workflows/scheduled.yml` запускается автоматически по cron-расписанию `0 3 * * *` (ежедневно в 03:00 UTC) и вручную через `workflow_dispatch`: прогоняет полный набор unit-тестов (`allow_main_tests: true`), аудит безопасности (`gosec`, `govulncheck`, `gitleaks`), проверку устаревших зависимостей (`go list -m -u all`) и отправляет ночную сводку в Telegram.

---

### 8. Релизы и документация (8.1–8.4)

- **8.1 Теги и генерация Release Notes по коммитам:** `.github/workflows/release.yml` срабатывает на пуш тегов `v*.*.*`, собирает историю коммитов с предыдущего тега, группирует их по категориям Conventional Commits (`Features`, `Bug Fixes`, `CI/CD & DevOps`, `Documentation`, `Other Changes`) и формирует `RELEASE_NOTES.md`.
- **8.2 Публикация Release Notes в интерфейсе GitHub:** джоба `publish-github-release` кросс-компилирует архивы под `linux/amd64`, `linux/arm64` и `darwin/arm64`, вычисляет `SHA256SUMS.txt` и публикует полноценный релиз в GitHub Releases:
  👉 https://github.com/zhkvsky/yastat-cicd/releases/tag/v1.0.0
- **8.3 и 8.4 Документация на Pages на фреймворке Docusaurus:**
  В папке `docs/` развёрнута документация на **Docusaurus v3** с поддержкой Mermaid-диаграмм (`@docusaurus/theme-mermaid`), описывающая архитектуру YaStat, REST API и все CI/CD пайплайны. Workflow `.github/workflows/docs.yml` автоматически собирает сайт и деплоит его на **GitHub Pages**:
  👉 https://zhkvsky.github.io/yastat-cicd/

---

### 9. Дополнительные (бонусные) интеграции (9.1–9.2)

1. **Multi-stage `Dockerfile` + GitHub Container Registry (GHCR):** сборка минимального non-root контейнера на `alpine:3.23` с `HEALTHCHECK` и автоматическая публикация с OCI-метками и семантическими тегами (`latest`, `1.0.0`, `sha-...`) в `ghcr.io/zhkvsky/yastat-cicd`.
2. **Trivy Container Security Scan:** сканирование Docker-образа до публикации в реестр с выгрузкой SARIF в GitHub Security.
3. **`govulncheck`:** официальный инструмент команды Go для поиска уязвимостей в зависимостях на уровне достижимых вызовов функций.
4. **Единая панель GitHub Security → Code Scanning:** агрегация SARIF-отчётов сразу от трёх сканеров (`gosec`, `gitleaks`, `trivy`).
5. **Dependabot (`.github/dependabot.yml`):** автоматический мониторинг обновлений для Go-модулей, npm-зависимостей Docusaurus, базовых Docker-образов и версий GitHub Actions.
6. **Интерактивная документация с Mermaid-диаграммами** и статус-бейджами в `README.md`.
