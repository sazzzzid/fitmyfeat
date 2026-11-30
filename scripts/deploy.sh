#!/bin/sh
set -eu

APP_DIR="${APP_DIR:-/home/ssm-user/fitmyfeat-web}"
BRANCH="${BRANCH:-main}"
SERVICE="${SERVICE:-fitmyfeat-web}"

lock="/tmp/fitmyfeat-web-deploy.lock"
exec 9>"$lock"
flock 9

cd "$APP_DIR"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"
rm -f .next/lock
pnpm install --frozen-lockfile
pnpm build
sudo -n systemctl restart "$SERVICE"
