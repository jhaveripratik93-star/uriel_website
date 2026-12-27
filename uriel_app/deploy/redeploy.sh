#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Uriel Diamonds - apply a code update. Run as root after unpacking the new tarball
# over /opt/uriel_app:
#
#   cd /opt/uriel_app && bash deploy/redeploy.sh
#
# Keeps .env, data/ (pieces, photos, requests) and the nginx/HTTPS setup.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail
APP_DIR=/opt/uriel_app
APP_USER=uriel
cd "$APP_DIR"
PORT="$(grep -E '^PORT=' .env | cut -d= -f2)"; PORT="${PORT:-8002}"

echo "==> Backing up data/ before the update"
bash deploy/backup.sh

echo "==> Updating dependencies"
.venv/bin/pip install -r requirements.txt

echo "==> Checking the new code loads before restarting"
# If this fails, the running site is not touched.
sudo -u "$APP_USER" bash -c "set -a; source $APP_DIR/.env; set +a; cd $APP_DIR && .venv/bin/python -c 'import app'"

echo "==> Fixing ownership"
chown -R root:root "$APP_DIR"
chown -R "$APP_USER":"$APP_USER" "$APP_DIR/data"
chown root:"$APP_USER" "$APP_DIR/.env"; chmod 640 "$APP_DIR/.env"
chmod -R a+rX "$APP_DIR/static"; chmod a+rX "$APP_DIR"
cp deploy/uriel.service /etc/systemd/system/uriel.service
systemctl daemon-reload

echo "==> Restarting"
systemctl restart uriel
sleep 4
systemctl --no-pager status uriel | head -n 6

code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "http://127.0.0.1:$PORT/health" || echo 000)
if [[ "$code" == "200" ]]; then
  echo "==> OK (HTTP 200)"
else
  echo "==> Health check returned $code. See: journalctl -u uriel -n 50 --no-pager"
  exit 1
fi
nginx -t && systemctl reload nginx

echo "==> Checking nginx can serve the CSS, JavaScript and fonts"
bash deploy/fix_static.sh
