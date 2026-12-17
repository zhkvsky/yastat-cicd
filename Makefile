.PHONY: format build test test-race check sync seed reset-db run

VERSION ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)
COMMIT  ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo unknown)
BUILT   ?= $(shell date -u +%Y-%m-%dT%H:%M:%SZ)
LDFLAGS := -s -w -X yastat/internal/version.Version=$(VERSION) -X yastat/internal/version.Commit=$(COMMIT) -X yastat/internal/version.BuildTime=$(BUILT)

# Build server and sync binaries with embedded version metadata
build:
	mkdir -p bin
	go build -trimpath -ldflags "$(LDFLAGS)" -o bin/yastat-server ./cmd/server
	go build -trimpath -ldflags "$(LDFLAGS)" -o bin/yastat-sync ./cmd/sync

# Format all Go files in the project
format:
	gofmt -s -w .

# Run unit tests with function-level and HTML coverage reports
test:
	go test -coverprofile=coverage.out ./...
	go tool cover -func=coverage.out
	go tool cover -html=coverage.out -o coverage.html

# Run tests with race condition detector enabled
test-race:
	go test -race -v ./...

# Run golangci-lint with configured rules (including wsl_v5)
check:
	golangci-lint run ./...

# Run one-off data sync for the last 2 days from Yandex 360 API
sync:
	go run ./cmd/sync -days 2

# Populate PostgreSQL with lightweight demo dataset for local UI testing
seed:
	docker exec -i yastat_db psql -U admin -d yastat < seed.sql

# Clear all tables in PostgreSQL
reset-db:
	docker exec -i yastat_db psql -U admin -d yastat -c "TRUNCATE TABLE user_daily_stats, audit_logs, users RESTART IDENTITY CASCADE;"

# Start the web server
run:
	go run ./cmd/server