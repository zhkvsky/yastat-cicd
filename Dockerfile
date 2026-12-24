# syntax=docker/dockerfile:1

ARG GO_VERSION=1.27

FROM golang:${GO_VERSION}-alpine AS builder

WORKDIR /src

RUN apk add --no-cache git ca-certificates

COPY go.mod go.sum ./
RUN go mod download

COPY . .

ARG APP_VERSION=dev
ARG APP_COMMIT=unknown
ARG BUILD_TIME=unknown
ARG APP_ENV=production

ENV CGO_ENABLED=0 GOOS=linux

RUN go build -trimpath \
    -ldflags="-s -w -X yastat/internal/version.Version=${APP_VERSION} -X yastat/internal/version.Commit=${APP_COMMIT} -X yastat/internal/version.BuildTime=${BUILD_TIME} -X yastat/internal/version.Environment=${APP_ENV}" \
    -o /out/yastat-server ./cmd/server && \
    go build -trimpath \
    -ldflags="-s -w -X yastat/internal/version.Version=${APP_VERSION} -X yastat/internal/version.Commit=${APP_COMMIT} -X yastat/internal/version.BuildTime=${BUILD_TIME} -X yastat/internal/version.Environment=${APP_ENV}" \
    -o /out/yastat-sync ./cmd/sync

FROM alpine:3.25 AS runtime

RUN apk add --no-cache ca-certificates tzdata && \
    addgroup -S yastat && adduser -S -G yastat yastat

WORKDIR /app

COPY --from=builder /out/yastat-server /app/yastat-server
COPY --from=builder /out/yastat-sync /app/yastat-sync
COPY --from=builder /src/web /app/web
COPY --from=builder /src/init.sql /app/init.sql

RUN chown -R yastat:yastat /app

USER yastat

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1

ENTRYPOINT ["/app/yastat-server"]
