#!/bin/sh
set -eu
sh deploy/init-secrets.sh
docker compose config -q
docker compose build api web
docker compose up -d --wait --wait-timeout 120
docker compose ps
