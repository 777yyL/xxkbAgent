#!/bin/sh
# Restore only into a NEW, named Compose project. Never overwrite an existing data volume.
set -eu
dir=${1:?Specify backup directory}
name=${COMPOSE_PROJECT_NAME:?Specify an unused project name}
case "$name" in *[!a-z0-9_-]*|henan-knowledge) echo "Choose a new project name";exit 1;; esac
for volume in pgdata files; do
  if docker volume inspect "${name}_${volume}" >/dev/null 2>&1; then
    echo "Target volume exists. Refusing restore."; exit 1
  fi
done
(cd "$dir" && if command -v sha256sum >/dev/null; then sha256sum -c SHA256SUMS; else shasum -a 256 -c SHA256SUMS; fi)
sh deploy/init-secrets.sh
docker compose up -d --wait db
docker compose run --rm --no-deps migrate
docker compose exec -T db pg_restore -U postgres -d knowledge --exit-on-error --clean --if-exists --no-owner --single-transaction <"$dir/db.dump"
docker compose run --rm --no-deps -T api tar -C /data -xf - <"$dir/files.tar"
docker compose up -d --no-build --wait --wait-timeout 120
