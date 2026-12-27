#!/bin/sh
set -eu
# A fresh project name isolates the test DB and ensures cleanup touches only test volumes.
project="hn-test-$(openssl rand -hex 8)"
dc() { docker compose -p "$project" "$@"; }
cleanup() { dc down -v; }
trap cleanup EXIT
dc up -d --wait db
dc run --rm --no-deps migrate
dc run --rm --no-deps migrate alembic downgrade base
dc run --rm --no-deps migrate
dc exec -T db psql -v ON_ERROR_STOP=1 -U postgres -d knowledge \
  -c "INSERT INTO tenant(code,name) VALUES ('test','隔离测试')"
dc run --rm --no-deps -v /run/enterprise -e MODEL_BASE_URL= -e RERANK_URL= -e REPOSITORY_URL= -e MCP_TEST_URL= api python -m unittest discover -s tests -v
