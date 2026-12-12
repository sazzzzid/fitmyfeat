#!/bin/sh
# Copies a checked and built workspace into a new release, points `current` at it, and
# restarts the service. If the site does not answer after the restart, `current` goes back
# to the previous release. Run `sudo bash scripts/install-service.sh` once before the first release.
set -eu

BUILD_DIR="${1:?Usage: release.sh <built workspace>}"
DEPLOY_ROOT="${DEPLOY_ROOT:-/home/ssm-user/fitmyfeat-deploy}"
SERVICE="${SERVICE:-fitmyfeat-web}"
KEEP="${KEEP:-5}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3001/api/health}"

releases="$DEPLOY_ROOT/releases"
current="$DEPLOY_ROOT/current"
shared="$DEPLOY_ROOT/shared"

exec 9>/tmp/fitmyfeat-web-deploy.lock
flock 9

fail() {
  echo "release: $*" >&2
  exit 1
}

[ -f "$BUILD_DIR/.next/BUILD_ID" ] || fail "$BUILD_DIR has no production build. Run pnpm build first."
[ -f "$shared/.env.local" ] || fail "$shared/.env.local is missing. Run scripts/install-service.sh."

# The website must answer 200. An unreachable API is logged and does not roll the website back.
healthy() {
  tries=0
  while [ "$tries" -lt 30 ]; do
    if body="$(curl -fsS "$HEALTH_URL")"; then
      case "$body" in
        *'"apiReachable":false'*) echo "release: the website is up, but it could not reach the API." >&2 ;;
      esac
      return 0
    fi
    tries=$((tries + 1))
    sleep 2
  done
  return 1
}

switch_to() {
  ln -sfn "$1" "$current.next"
  mv -Tf "$current.next" "$current"
}

sha="$(git -C "$BUILD_DIR" rev-parse --short HEAD 2>/dev/null || echo manual)"
id="$(date -u +%Y%m%d%H%M%S)-$sha"
target="$releases/$id"
previous="$(readlink "$current" 2>/dev/null || true)"

mkdir -p "$releases"
rsync -a --delete \
  --exclude .git \
  --exclude .next/cache \
  --exclude .pnpm-store \
  --exclude .env.local \
  "$BUILD_DIR/" "$target/"
ln -sfn "$shared/.env.local" "$target/.env.local"

switch_to "$target"
sudo -n systemctl restart "$SERVICE"

if ! healthy; then
  echo "release: $id did not answer at $HEALTH_URL." >&2
  if [ -n "$previous" ] && [ -d "$previous" ]; then
    echo "release: going back to $(basename "$previous")." >&2
    switch_to "$previous"
    sudo -n systemctl restart "$SERVICE"
    rm -rf "$target"
  fi
  exit 1
fi

live="$(basename "$target")"
kept=0
for release in $(ls -1 "$releases" | sort -r); do
  if [ "$release" = "$live" ]; then
    continue
  fi
  kept=$((kept + 1))
  if [ "$kept" -ge "$KEEP" ]; then
    rm -rf "${releases:?}/$release"
  fi
done

echo "release: $id is live."
