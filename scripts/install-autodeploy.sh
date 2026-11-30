#!/bin/sh
set -eu

APP_DIR="${APP_DIR:-/home/ssm-user/fitmyfeat-web}"
APP_USER="${APP_USER:-ssm-user}"
SERVICE="${SERVICE:-fitmyfeat-web}"

if [ "$(id -u)" -ne 0 ]; then
  echo "Run as root: sudo bash scripts/install-autodeploy.sh" >&2
  exit 1
fi

node_bin="$(sudo -u "$APP_USER" bash -lc 'source ~/.bashrc >/dev/null 2>&1; command -v node')"
pnpm_bin="$(sudo -u "$APP_USER" bash -lc 'source ~/.bashrc >/dev/null 2>&1; command -v pnpm')"
if [ -z "$node_bin" ] || [ -z "$pnpm_bin" ]; then
  echo "node or pnpm was not found for $APP_USER" >&2
  exit 1
fi

path_prefix="$(dirname "$node_bin"):$(dirname "$pnpm_bin"):/usr/local/bin:/usr/bin:/bin"

cat > "/etc/systemd/system/${SERVICE}.service" <<EOF
[Unit]
Description=Fitmyfeat website
After=network.target

[Service]
Type=simple
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_DIR
Environment=PATH=$path_prefix
Environment=NODE_ENV=production
ExecStart=$node_bin $APP_DIR/node_modules/next/dist/bin/next start -p 3001
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

cat > "/etc/systemd/system/${SERVICE}-deploy.service" <<EOF
[Unit]
Description=Deploy Fitmyfeat website when main changes

[Service]
Type=oneshot
User=$APP_USER
Group=$APP_USER
WorkingDirectory=$APP_DIR
Environment=PATH=$path_prefix
Environment=NODE_ENV=production
ExecStart=/bin/bash -lc 'source ~/.bashrc >/dev/null 2>&1; $APP_DIR/scripts/deploy-if-changed.sh'
EOF

cat > "/etc/systemd/system/${SERVICE}-deploy.timer" <<EOF
[Unit]
Description=Check Fitmyfeat website for new commits

[Timer]
OnBootSec=1min
OnUnitActiveSec=1min
AccuracySec=15s

[Install]
WantedBy=timers.target
EOF

cat > "/etc/sudoers.d/${SERVICE}" <<EOF
$APP_USER ALL=(root) NOPASSWD: /bin/systemctl restart $SERVICE
EOF
chmod 440 "/etc/sudoers.d/${SERVICE}"
visudo -cf "/etc/sudoers.d/${SERVICE}"

if command -v fuser >/dev/null 2>&1; then
  fuser -k 3001/tcp || true
fi

systemctl daemon-reload
systemctl enable "$SERVICE"
systemctl restart "$SERVICE"
systemctl enable --now "${SERVICE}-deploy.timer"
systemctl status "$SERVICE" --no-pager
systemctl list-timers "${SERVICE}-deploy.timer" --no-pager
