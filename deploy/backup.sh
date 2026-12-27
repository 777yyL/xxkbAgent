#!/bin/sh
# Run in a maintenance window, with the same project/environment as the running instance.
set -eu
umask 077
out=${1:?Specify a new backup directory}
mkdir "$out"
docker compose exec -T db pg_isready -U postgres -d knowledge >/dev/null
trap 'docker compose start api worker web' EXIT
docker compose stop web api worker
docker compose exec -T db pg_dump -U postgres -Fc --exclude-table-data=access_session knowledge >"$out/db.dump"
docker compose run --rm --no-deps -T api tar -C /data -cf - . >"$out/files.tar"
(cd "$out" && if command -v sha256sum >/dev/null; then sha256sum db.dump files.tar; else shasum -a 256 db.dump files.tar; fi > SHA256SUMS)
