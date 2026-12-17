---
sidebar_position: 3
title: Справочник REST API
---

# Справочник REST API

Сервер `yastat-server` предоставляет JSON API по префиксу `/api/` и отдаёт статический дашборд по корневому пути `/`.

## Служебные эндпоинты

### `GET /api/health`

Проверка жизнеспособности контейнера (используется в Docker `HEALTHCHECK` и smoke-проверках деплоя).

```json
{
  "status": "ok",
  "version": "v1.0.0"
}
```

### `GET /api/version`

Возвращает метаданные релиза и сборки, внедрённые на этапе CI/CD через `-ldflags`.

```json
{
  "version": "v1.0.0",
  "commit": "a1b2c3d",
  "build_time": "2026-12-17T10:00:00Z",
  "environment": "prod"
}
```

## Аналитические эндпоинты

| Метод и путь | Параметры запроса | Описание |
|---|---|---|
| `GET /api/kpi` | `from`, `to` (`YYYY-MM-DD`) | Сводные KPI по активности сотрудников и сервисам |
| `GET /api/charts/daily` | `from`, `to`, `user_id` | Посуточная динамика активности для графиков ApexCharts |
| `GET /api/users` | `from`, `to`, `search`, `limit`, `offset` | Список сотрудников с агрегированной статистикой |
| `GET /api/users/{id}/stats` | `from`, `to` | Детальные 21 метрика и даты последних входов по сотруднику |
| `GET /api/audit-logs` | `from`, `to`, `user_id`, `event_type`, `limit`, `offset` | Журнал событий безопасности Диска и Почты |
