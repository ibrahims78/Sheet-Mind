#!/bin/bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/backups/sheetmind}"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="$BACKUP_DIR/backup_$DATE"

mkdir -p "$BACKUP_PATH"
echo "[$(date)] Starting backup..."

docker exec sheetmind_postgres pg_dump \
  -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  --format=custom --compress=9 \
  > "$BACKUP_PATH/postgres.dump"

docker cp sheetmind_api:/app/tokens "$BACKUP_PATH/wa_tokens" 2>/dev/null || true
docker cp sheetmind_n8n:/home/node/.n8n "$BACKUP_PATH/n8n_data" 2>/dev/null || true

tar -czf "$BACKUP_DIR/backup_$DATE.tar.gz" -C "$BACKUP_PATH" .
rm -rf "$BACKUP_PATH"

find "$BACKUP_DIR" -name "*.tar.gz" -mtime +30 -delete

SIZE=$(du -sh "$BACKUP_DIR/backup_$DATE.tar.gz" | cut -f1)
echo "[$(date)] Backup complete: $SIZE"

if [ -n "${TELEGRAM_BOT_TOKEN:-}" ] && [ -n "${ADMIN_TELEGRAM_CHAT_ID:-}" ]; then
  curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    -d "chat_id=${ADMIN_TELEGRAM_CHAT_ID}" \
    -d "text=✅ Backup: backup_${DATE}.tar.gz (${SIZE})" > /dev/null
fi
