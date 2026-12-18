#!/usr/bin/env bash
# One-time setup of a fresh Ubuntu 22.04/24.04 server. Run as root:  bash setup-server.sh yourdomain.com you@gmail.com
set -euo pipefail
DOMAIN="${1:?usage: bash setup-server.sh yourdomain.com you@email.com}"
EMAIL="${2:?usage: bash setup-server.sh yourdomain.com you@email.com}"
APP_DIR=/var/www/olympiad

apt-get update -y && apt-get upgrade -y
apt-get install -y curl ca-certificates gnupg nginx ufw certbot python3-certbot-nginx unzip
# Node 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
npm install -g pm2

# firewall: only SSH, HTTP, HTTPS
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable

mkdir -p "$APP_DIR"
sed "s/YOURDOMAIN/$DOMAIN/g" "$(dirname "$0")/nginx.conf" > /etc/nginx/sites-available/olympiad
ln -sf /etc/nginx/sites-available/olympiad /etc/nginx/sites-enabled/olympiad
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo
echo "Server ready. Next:"
echo "  1. Upload the project to $APP_DIR  (so that $APP_DIR/server and $APP_DIR/client exist)"
echo "  2. Create $APP_DIR/server/.env"
echo "  3. bash $APP_DIR/deploy/release.sh"
echo "  4. certbot --nginx -d $DOMAIN -d www.$DOMAIN -m $EMAIL --agree-tos --redirect"
