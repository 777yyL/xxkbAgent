#!/bin/sh
set -eu
export LOCAL_IDENTITIES=1
sh deploy/start.sh
docker compose exec -T api python -m app.seed
