#!/usr/bin/env bash
# Build and (re)start. Run again after every update:  bash /var/www/olympiad/deploy/release.sh
set -euo pipefail
APP_DIR=/var/www/olympiad
[ -f "$APP_DIR/server/.env" ] || { echo "Create $APP_DIR/server/.env first"; exit 1; }
cd "$APP_DIR/client" && npm install --no-audit --no-fund && npm run build
cd "$APP_DIR/server" && npm install --omit=dev --no-audit --no-fund
if pm2 describe olympiad >/dev/null 2>&1; then NODE_ENV=production pm2 restart olympiad --update-env; else NODE_ENV=production pm2 start src/index.js --name olympiad; fi
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true
sleep 3 && curl -s -o /dev/null -w "Server answers on port 5000: HTTP %{http_code}\n" http://127.0.0.1:5000/api/billing/plans
