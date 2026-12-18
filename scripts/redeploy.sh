#!/usr/bin/env bash
set -euo pipefail

# Production redeploy script for Bored? (Next.js + Prisma/MariaDB + pnpm)
# Usage on server:
#   APP_DIR=/var/www/playground SERVICE_NAME=bored-app ./scripts/redeploy.sh
# Or run from the repo root:
#   ./scripts/redeploy.sh

APP_DIR="${APP_DIR:-$(pwd)}"
BRANCH="${BRANCH:-main}"
SERVICE_NAME="${SERVICE_NAME:-bored-app}"
PORT="${PORT:-3000}"

cd "$APP_DIR"

echo "==> [1/6] Pulling latest code from origin/$BRANCH..."
git fetch origin "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "==> [2/6] Installing dependencies with pnpm..."
pnpm install --frozen-lockfile

echo "==> [3/6] Ensuring database exists & generating Prisma client..."
pnpm run db:init
npx prisma generate
npx prisma db push

echo "==> [4/6] Syncing catalog metadata (non-destructive, preserves real users/XP)..."
pnpm run seed

echo "==> [5/6] Building Next.js production bundle..."
pnpm run build

echo "==> [6/6] Restarting application process..."
if command -v pm2 >/dev/null 2>&1 && pm2 describe "$SERVICE_NAME" >/dev/null 2>&1; then
  pm2 reload "$SERVICE_NAME" --update-env
  pm2 save
elif command -v systemctl >/dev/null 2>&1 && systemctl list-unit-files | grep -q "^${SERVICE_NAME}\.service"; then
  sudo systemctl restart "$SERVICE_NAME"
  sudo systemctl status "$SERVICE_NAME" --no-pager -l
else
  echo "No running PM2 app or systemd service named '$SERVICE_NAME' found."
  echo "Start manually with PM2:"
  echo "  pm2 start pnpm --name \"$SERVICE_NAME\" -- start -p $PORT"
fi

echo "==> Redeploy complete!"
