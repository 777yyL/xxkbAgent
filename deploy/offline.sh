#!/bin/sh
set -eu
if command -v sha256sum >/dev/null; then sha256sum -c SHA256SUMS; else shasum -a 256 -c SHA256SUMS; fi
docker load -i images.tar
sh deploy/init-secrets.sh
docker compose up -d --no-build --pull never --wait --wait-timeout 120
