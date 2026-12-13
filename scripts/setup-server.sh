#!/usr/bin/env bash
# One-time setup for the fitmyfeat-web t3.small (Ubuntu). Safe to re-run.
# Run as the SSH user, not as root:  bash scripts/setup-server.sh
#
# Creates Node 24 and pnpm 10 on /usr/bin (visible to non-login SSH and systemd),
# /opt/fitmyfeat-web/{releases,shared}, the fitmyfeat-web unit, and a sudoers
# rule that allows only `systemctl restart fitmyfeat-web` without a password.
# The unit stays inactive until a deploy creates /opt/fitmyfeat-web/current.
#
# Still done in AWS: a public address, port 22 open to GitHub's runners, and
# the deploy public key in this user's ~/.ssh/authorized_keys. The site listens
# on port 3001; a security group or a reverse proxy has to expose it.
set -euo pipefail

if [ "$(id -u)" -eq 0 ]; then
  echo "Run as the SSH user, not root: bash scripts/setup-server.sh" >&2
  exit 1
fi

SVC_USER="$(id -un)"
APP_DIR=/opt/fitmyfeat-web
SERVICE=fitmyfeat-web
PORT=3001

echo "== Node 24 (NodeSource, installs to /usr/bin) =="
if [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" != "24" ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
node -v

echo "== pnpm 10 (global, /usr/bin) =="
if [ "$(pnpm --version 2>/dev/null | cut -d. -f1 || true)" != "10" ]; then
  sudo npm install -g pnpm@10
fi
pnpm --version

echo "== App directories =="
sudo mkdir -p "$APP_DIR/releases" "$APP_DIR/shared"
sudo chown -R "$SVC_USER:$SVC_USER" "$APP_DIR"
if [ ! -f "$APP_DIR/shared/.env" ]; then
  cat > "$APP_DIR/shared/.env" << 'ENV'
# Runtime values for `next start`. NEXT_PUBLIC_API_URL, CSP_MODE, and
# NEXT_PUBLIC_SEND_CSRF_HEADER are fixed at build time in .env.production.
# An empty SITE_APEX_DOMAIN does not fall back to fitmyfeat.com.
SITE_APEX_DOMAIN=fitmyfeat.com
ENV
  chmod 600 "$APP_DIR/shared/.env"
  echo "Created $APP_DIR/shared/.env"
fi

echo "== systemd unit =="
sudo tee "/etc/systemd/system/$SERVICE.service" > /dev/null << UNIT
[Unit]
Description=fitmyfeat-web (Next.js)
After=network.target
ConditionPathExists=$APP_DIR/current

[Service]
Type=simple
User=$SVC_USER
Group=$SVC_USER
WorkingDirectory=$APP_DIR/current
Environment=NODE_ENV=production
Environment=NEXT_TELEMETRY_DISABLED=1
Environment=PATH=/usr/local/bin:/usr/bin:/bin
Environment=NODE_OPTIONS=--max-old-space-size=1024
EnvironmentFile=-$APP_DIR/shared/.env
ExecStart=$APP_DIR/current/node_modules/.bin/next start -p $PORT
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable "$SERVICE"

echo "== sudoers: passwordless restart of $SERVICE only =="
RULE="/etc/sudoers.d/$SERVICE-deploy"
echo "$SVC_USER ALL=(root) NOPASSWD: /usr/bin/systemctl restart $SERVICE" | sudo tee "$RULE.tmp" > /dev/null
sudo chmod 440 "$RULE.tmp"
sudo visudo -cf "$RULE.tmp"
sudo mv "$RULE.tmp" "$RULE"

echo "== Swap (2 GB) for a 2 GB instance =="
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

echo "Done. Add the deploy key to ~/.ssh/authorized_keys, open port 22 to GitHub runners,"
echo "then push to main. The service starts once a deploy creates $APP_DIR/current."
