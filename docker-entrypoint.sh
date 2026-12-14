#!/bin/sh
set -e

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "Applying Prisma migrations..."
  ./node_modules/.bin/prisma migrate deploy
fi

exec "$@"
