#!/bin/sh
# Builds for the local Docker architecture; cross-platform exports require a target-native builder.
set -eu
out=${1:?Specify a new export directory}
mkdir "$out"
docker compose build api web
docker image inspect pgvector/pgvector:0.8.1-pg17 >/dev/null 2>&1 || docker compose pull db
cp compose.yaml .env.example "$out/"
mkdir "$out/deploy"
cp deploy/init-secrets.sh deploy/backup.sh deploy/restore-new.sh deploy/offline.sh "$out/deploy/"
cp docs/P6/README.md "$out/README.md"
docker image inspect henan-api:p6 --format '{{.Os}}/{{.Architecture}}' > "$out/architecture.txt"
docker image save -o "$out/images.tar" henan-api:p6 henan-web:p6 pgvector/pgvector:0.8.1-pg17
(cd "$out" && if command -v sha256sum >/dev/null; then sha256sum images.tar; else shasum -a 256 images.tar; fi > SHA256SUMS)
