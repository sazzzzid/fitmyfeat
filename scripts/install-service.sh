#!/bin/sh
# One-time server setup for Jenkins releases. Safe to run again.
# The service runs whatever $DEPLOY_ROOT/current points at. scripts/release.sh moves that link.
set -eu

APP_DIR="${APP_DIR:-/home/ssm-user/fitmyfeat-web}"
DEPLOY_ROOT="${DEPLOY_ROOT:-/home/ssm-user/fitmyfeat-deploy}"
APP_USER="${APP_USER:-ssm-user}"
SERVICE="${SERVICE:-fitmyfeat-web}"

if [ "$(id -u)" -ne 0 ]; then
  echo "Run as root: sudo bash scripts/install-service.sh" >&2
  exit 1
fi

node_bin="$(sudo -u "$APP_USER" bash -lc 'source ~/.bashrc >/dev/null 2>&1; command -v node')"
pnpm_bin="$(sudo -u "$APP_USER" bash -lc 'source ~/.bashrc >/dev/null 2>&1; command -v pnpm')"
if [ -z "$node_bin" ] || [ -z "$pnpm_bin" ]; then
  echo "node or pnpm was not found for $APP_USER" >&2
  exit 1
fi
for tool in rsync curl flock; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "$tool is required for releases" >&2
    exit 1
  fi
done

path_prefix="$(dirname "$node_bin"):$(dirname "$pnpm_bin"):/usr/local/bin:/usr/bin:/bin"

sudo -u "$APP_USER" mkdir -p "$DEPLOY_ROOT/releases" "$DEPLOY_ROOT/shared"

if [ ! -f "$DEPLOY_ROOT/shared/.env.local" ]; then
  if [ ! -f "$APP_DIR/.env.local" ]; then
    echo "Create $DEPLOY_ROOT/shared/.env.local with NEXT_PUBLIC_API_URL, then run this again." >&2
    exit 1
  fi
  sudo -u "$APP_USER" cp "$APP_DIR/.env.local" "$DEPLOY_ROOT/shared/.env.local"
fi

# The site that is running today becomes the first release, so there is always one to go back to.
if [ ! -e "$DEPLOY_ROOT/current" ]; then
  if [ ! -f "$APP_DIR/.next/BUILD_ID" ]; then
    echo "$APP_DIR has no build to start from. Run the Jenkins job once after this script." >&2
  else
    initial="$DEPLOY_ROOT/releases/00000000000000-initial"
    sudo -u "$APP_USER" rsync -a --delete --exclude .git --exclude .next/cache --exclude .env.local "$APP_DIR/" "$initial/"
    sudo -u "$APP_USER" ln -sfn "$DEPLOY_ROOT/shared/.env.local" "$initial/.env.local"
    sudo -u "$APP_USER" ln -sfn "$initial" "$DEPLOY_ROOT/current"
  fi
fi

# Jenkins is the only deploy trigger. The old timer built main inside the live folder.
systemctl disable --now "${SERVICE}-deploy.timer" 2>/dev/null || true
rm -f "/etc/systemd/system/${SERVICE}-deploy.timer" "/etc/systemd/system/${SERVICE}-deploy.service"

cat > "/etc/systemd/system/${SERVICE}.service" <<EOF
[Unit]
Description=Fitmyfeat website
After=network.target

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$DEPLOY_ROOT/current
Environment=PATH=$path_prefix
Environment=NODE_ENV=production
ExecStart=$node_bin $DEPLOY_ROOT/current/node_modules/next/dist/bin/next start -p 3001
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

cat > "/etc/sudoers.d/${SERVICE}" <<EOF
$APP_USER ALL=(root) NOPASSWD: /bin/systemctl restart $SERVICE
EOF
chmod 440 "/etc/sudoers.d/${SERVICE}"
visudo -cf "/etc/sudoers.d/${SERVICE}"

systemctl daemon-reload
systemctl enable "$SERVICE"
if [ -e "$DEPLOY_ROOT/current" ]; then
  systemctl restart "$SERVICE"
  systemctl status "$SERVICE" --no-pager
fi
