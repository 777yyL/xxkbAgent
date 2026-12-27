#!/bin/sh
set -eu
umask 077
mkdir -p .secrets/enterprise
for key in db_password app_password; do
  if [ ! -e ".secrets/$key" ]; then
    openssl rand -hex 32 > ".secrets/$key"
  fi
  test -s ".secrets/$key"
done
