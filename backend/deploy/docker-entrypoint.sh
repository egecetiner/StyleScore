#!/bin/sh
set -e

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  StyleScore Backend - Container Startup"
echo "  NODE_ENV: ${NODE_ENV:-development}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Prisma migration'ları uygula (production'da deploy kullan)
if [ "${NODE_ENV}" = "production" ]; then
  echo "▶ Running Prisma migrations..."
  npx prisma migrate deploy 2>&1 || {
    echo "⚠ Prisma migrate deploy failed, trying db push..."
    npx prisma db push --accept-data-loss 2>&1 || true
  }
fi

echo "▶ Starting server..."
exec node dist/server.js
