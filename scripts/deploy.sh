#!/bin/sh
set -eu

APP_DIR="${APP_DIR:-/home/ssm-user/fitmyfeat-web}"
PM2_NAME="${PM2_NAME:-fitmyfeat-web}"
START_SCRIPT="${START_SCRIPT:-start}"
BRANCH="${BRANCH:-main}"

cd "$APP_DIR"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"
pnpm install --frozen-lockfile
pnpm build

if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
  pm2 restart "$PM2_NAME"
else
  pm2 start pnpm --name "$PM2_NAME" -- "$START_SCRIPT"
fi
pm2 save
