#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Uriel Diamonds - make sure nginx can serve /static/ (CSS, JavaScript, fonts), then check it.
#
#   cd /opt/uriel_app && bash deploy/fix_static.sh
#
# Why: nginx reads /static/ straight from disk as its own user (www-data). Files unpacked from a
# tarball made on Windows can end up unreadable for that user, so nginx answers 403 and the page
# shows without any styling. Gunicorn runs as "uriel", which is why the page text still appears.
# Safe to run any time; it only adds read permission and changes nothing else.
# ─────────────────────────────────────────────────────────────────────────────
set -uo pipefail
APP_DIR=/opt/uriel_app
SITE=/etc/nginx/sites-available/uriel
NGINX_USER="$(awk '$1 == "user" { gsub(";", "", $2); print $2; exit }' /etc/nginx/nginx.conf 2>/dev/null)"
NGINX_USER="${NGINX_USER:-www-data}"
DOMAIN="$(awk '$1 == "server_name" { print $2; exit }' "$SITE" 2>/dev/null | tr -d ';')"
problems=0

echo "==> 1/3  Read permission for nginx (user: $NGINX_USER)"
# Every folder on the way needs "enter" (x) for other users; the files need "read" (r).
chmod o+x /opt "$APP_DIR"
chmod -R a+rX "$APP_DIR/static"
for f in css/site.css js/site/core.js js/site/before-paint.js fonts/inter-latin-wght-normal.woff2; do
  if runuser -u "$NGINX_USER" -- test -r "$APP_DIR/static/$f"; then
    echo "  OK      $f is readable by $NGINX_USER"
  else
    echo "  PROBLEM $f is missing or not readable by $NGINX_USER"
    ls -l "$APP_DIR/static/$f" 2>&1 | sed 's/^/          /'
    problems=1
  fi
done

echo "==> 2/3  nginx site points /static/ at $APP_DIR/static/"
if [[ ! -f "$SITE" ]]; then
  echo "  PROBLEM $SITE does not exist. Run: bash deploy/server_setup.sh <domain>"
  problems=1
elif grep -Eq "alias[[:space:]]+$APP_DIR/static/;" "$SITE"; then
  echo "  OK      $(grep -nE "location /static/|alias " "$SITE" | tr '\n' ' ')"
else
  echo "  PROBLEM no 'alias $APP_DIR/static/;' in $SITE. Lines found:"
  grep -nE "location|alias|root" "$SITE" | sed 's/^/          /'
  problems=1
fi
if ! grep -rqs "mime.types" /etc/nginx/nginx.conf; then
  echo "  PROBLEM /etc/nginx/nginx.conf does not include mime.types: CSS would be sent with the wrong type"
  problems=1
fi
nginx -t >/dev/null 2>&1 && systemctl reload nginx

echo "==> 3/3  Fetching the files through nginx${DOMAIN:+ as $DOMAIN}"
fetch() {  # fetch <path>  -> "code content-type" over HTTPS if it answers, else HTTP
  local path="$1" out
  if [[ -n "$DOMAIN" ]] && out=$(curl -sk -o /dev/null -w "%{http_code} %{content_type}" --max-time 10 \
        --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN$path" 2>/dev/null) && [[ "${out%% *}" != "000" ]]; then
    echo "$out (https)"; return
  fi
  curl -s -o /dev/null -w "%{http_code} %{content_type} (http)" --max-time 10 -H "Host: ${DOMAIN:-localhost}" "http://127.0.0.1$path"
}
for check in "/static/css/site.css text/css" "/static/js/site/core.js javascript" "/static/fonts/inter-latin-wght-normal.woff2 font" "/ text/html"; do
  path="${check%% *}"; want="${check##* }"
  got="$(fetch "$path")"
  if [[ "$got" == 200* && "$got" == *"$want"* ]]; then
    echo "  OK      $path -> $got"
  else
    echo "  PROBLEM $path -> $got (expected 200 and $want)"
    problems=1
  fi
done

if [[ "$problems" == 0 ]]; then
  echo
  echo "All good. If the page still looks unstyled in your browser, hard-refresh it (Ctrl+F5)."
else
  echo
  echo "Something above is marked PROBLEM. Recent nginx errors:"
  tail -n 8 /var/log/nginx/error.log 2>/dev/null | sed 's/^/  /'
  exit 1
fi
