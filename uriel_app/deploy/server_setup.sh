#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Uriel Diamonds - one-time server setup (Ubuntu/Debian, Hostinger KVM VPS).
# Run as root AFTER the code is in /opt/uriel_app:
#
#   cd /opt/uriel_app
#   bash deploy/server_setup.sh urieldiamond.in
#
# Safe to re-run. It does not touch engagengrow (port 8000) or stockbata (port 8001).
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

DOMAIN="${1:-}"
APP_DIR=/opt/uriel_app
APP_USER=uriel
PORT=8002

if [[ -z "$DOMAIN" ]]; then
  echo "Usage: bash deploy/server_setup.sh <your-domain>   (example: urieldiamond.in, without www)"
  exit 1
fi
cd "$APP_DIR"

echo "==> 1/8  Checking port $PORT is free (or already ours)"
if ss -ltnp | grep -q ":$PORT " && ! systemctl is-active --quiet uriel; then
  echo "  Port $PORT is used by another program:"; ss -ltnp | grep ":$PORT "
  echo "  Change PORT in .env, gunicorn uses it; also change proxy_pass in the nginx site."
  exit 1
fi

echo "==> 2/8  System packages (python venv, nginx, certbot) - already there if stockbata runs"
apt-get update -y
apt-get install -y python3 python3-venv python3-pip nginx certbot python3-certbot-nginx curl
python3 -c 'import sys; assert sys.version_info >= (3, 10), "Python 3.10 or newer is needed"; print("  python", sys.version.split()[0])'

echo "==> 3/8  Creating the '$APP_USER' system user (no login shell)"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin "$APP_USER"

echo "==> 4/8  Writing .env (only if missing)"
if [[ ! -f "$APP_DIR/.env" ]]; then
  ADMIN_PW="Uriel-$(python3 -c 'import secrets; print(secrets.token_urlsafe(9))')"
  SECRET="$(python3 -c 'import secrets; print(secrets.token_hex(48))')"
  cat > "$APP_DIR/.env" <<EOF
FLASK_ENV=production
PORT=$PORT
TZ=Asia/Kolkata
ADMIN_PASSWORD=$ADMIN_PW
SECRET_KEY=$SECRET
EOF
  echo "  .env created. Owner dashboard password: $ADMIN_PW"
  echo "  (write it down now; change it any time by editing $APP_DIR/.env and restarting)"
else
  echo "  .env already exists, left untouched."
fi

echo "==> 5/8  Python virtualenv + dependencies (its own .venv: no clash with other apps)"
python3 -m venv "$APP_DIR/.venv"
"$APP_DIR/.venv/bin/pip" install --upgrade pip
"$APP_DIR/.venv/bin/pip" install -r requirements.txt

echo "==> 6/8  Folders and permissions"
mkdir -p "$APP_DIR/data/uploads" "$APP_DIR/backups" "$APP_DIR/logs"
chown -R root:root "$APP_DIR"
chown -R "$APP_USER":"$APP_USER" "$APP_DIR/data"   # the only place the app writes
chown root:"$APP_USER" "$APP_DIR/.env"
chmod 640 "$APP_DIR/.env"
chmod -R a+rX "$APP_DIR/static"                    # nginx (www-data) serves /static/
chmod a+rX "$APP_DIR"

echo "==> 7/8  systemd service"
cp deploy/uriel.service /etc/systemd/system/uriel.service
systemctl daemon-reload
systemctl enable uriel
systemctl restart uriel

echo "==> 8/8  nginx site for $DOMAIN"
SITE=/etc/nginx/sites-available/uriel
if [[ -f "$SITE" ]] && grep -q "listen 443" "$SITE"; then
  echo "  $SITE already has HTTPS from certbot; left untouched."
else
  sed "s/DOMAIN_NAME/$DOMAIN/g" deploy/uriel.nginx.conf > "$SITE"
  ln -sf "$SITE" /etc/nginx/sites-enabled/uriel
fi
nginx -t
systemctl reload nginx

echo "==> Checking nginx can serve the CSS, JavaScript and fonts"
bash deploy/fix_static.sh || echo "  fix_static.sh reported a problem: read the lines above"

echo "==> Nightly backup of data/ (cron, 02:45)"
chmod +x deploy/backup.sh
cat > /etc/cron.d/uriel-backup <<EOF
# Installed by deploy/server_setup.sh.
SHELL=/bin/bash
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
45 2 * * * root bash $APP_DIR/deploy/backup.sh >> $APP_DIR/logs/backup.log 2>&1
EOF
chmod 644 /etc/cron.d/uriel-backup
bash deploy/backup.sh || echo "  first backup failed: read the message above"

sleep 4
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "http://127.0.0.1:$PORT/health" || echo 000)
echo
echo "============================================================"
echo " App check on 127.0.0.1:$PORT/health -> HTTP $code (expect 200)"
echo " Next steps:"
echo "   1. DNS: A records for $DOMAIN and www.$DOMAIN -> this server's IP"
echo "   2. HTTPS: certbot --nginx -d $DOMAIN -d www.$DOMAIN"
echo "   3. Open https://$DOMAIN/admin and log in (owner login needs HTTPS)"
echo "============================================================"
