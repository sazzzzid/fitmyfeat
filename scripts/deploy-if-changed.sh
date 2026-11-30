#!/bin/sh
set -eu

APP_DIR="${APP_DIR:-/home/ssm-user/fitmyfeat-web}"
BRANCH="${BRANCH:-main}"

cd "$APP_DIR"
mkdir -p /tmp
lock="/tmp/fitmyfeat-web-deploy.lock"
exec 9>"$lock"
if ! flock -n 9; then
  exit 0
fi

git fetch origin "$BRANCH"
local_rev="$(git rev-parse HEAD)"
remote_rev="$(git rev-parse "origin/$BRANCH")"
if [ "$local_rev" = "$remote_rev" ]; then
  exit 0
fi

exec "$APP_DIR/scripts/deploy.sh"
