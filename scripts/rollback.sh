#!/bin/sh
# Points `current` at an earlier release and restarts the service.
# Usage: scripts/rollback.sh            (the release before the live one)
#        scripts/rollback.sh <release>  (a name listed in $DEPLOY_ROOT/releases)
set -eu

DEPLOY_ROOT="${DEPLOY_ROOT:-/home/ssm-user/fitmyfeat-deploy}"
SERVICE="${SERVICE:-fitmyfeat-web}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3001/api/health}"
# Releases built before /api/health existed only answer here.
LEGACY_HEALTH_URL="${LEGACY_HEALTH_URL:-http://127.0.0.1:3001/sign-in}"

releases="$DEPLOY_ROOT/releases"
current="$DEPLOY_ROOT/current"

exec 9>/tmp/fitmyfeat-web-deploy.lock
flock 9

live="$(basename "$(readlink "$current")")"
if [ "$#" -gt 0 ]; then
  wanted="$1"
else
  wanted="$(ls -1 "$releases" | sort -r | awk -v live="$live" 'found { print; exit } $0 == live { found = 1 }')"
fi

if [ -z "$wanted" ] || [ ! -d "$releases/$wanted" ]; then
  echo "rollback: no release to go back to. Releases:" >&2
  ls -1 "$releases" | sort -r >&2
  exit 1
fi

ln -sfn "$releases/$wanted" "$current.next"
mv -Tf "$current.next" "$current"
sudo -n systemctl restart "$SERVICE"

tries=0
while [ "$tries" -lt 30 ]; do
  if curl -fsS -o /dev/null "$HEALTH_URL" || curl -fsS -o /dev/null "$LEGACY_HEALTH_URL"; then
    echo "rollback: $wanted is live. It was $live."
    exit 0
  fi
  tries=$((tries + 1))
  sleep 2
done
echo "rollback: $wanted did not answer at $HEALTH_URL." >&2
exit 1
