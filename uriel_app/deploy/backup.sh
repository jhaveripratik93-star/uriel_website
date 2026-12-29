#!/usr/bin/env bash
# Uriel Diamonds - backs up data/ (db.json + uploaded photos) into backups/.
# Runs nightly from /etc/cron.d/uriel-backup and before every redeploy. Keeps 14 backups.
# Optional off-server copy: add BACKUP_RSYNC_TARGET=user@host:/path to /opt/uriel_app/.env
set -euo pipefail
APP_DIR=/opt/uriel_app
KEEP=14
cd "$APP_DIR"
mkdir -p backups

STAMP="$(date +%Y%m%d_%H%M%S)"
OUT="backups/uriel_data_$STAMP.tar.gz"
# data/variants holds smaller copies of the photos; the site makes them again when needed.
tar --exclude='data/.db.lock' --exclude='data/*.tmp' --exclude='data/variants' -czf "$OUT" data

# Keep the backup only if it can be read back and contains a valid db.json.
if tar -xOzf "$OUT" data/db.json | python3 -c 'import json, sys; json.load(sys.stdin)'; then
  date -Iseconds > backups/LAST_SUCCESS
  echo "$(date -Iseconds) backup OK: $OUT ($(du -h "$OUT" | cut -f1))"
else
  rm -f "$OUT"
  echo "$(date -Iseconds) BACKUP FAILED: data/db.json missing or not valid JSON" >&2
  exit 1
fi

ls -1t backups/uriel_data_*.tar.gz | tail -n +$((KEEP + 1)) | xargs -r rm -f

TARGET="$(grep -E '^BACKUP_RSYNC_TARGET=' .env 2>/dev/null | cut -d= -f2- || true)"
if [[ -n "$TARGET" ]]; then
  rsync -a "$OUT" "$TARGET/" && echo "  copied to $TARGET"
fi
