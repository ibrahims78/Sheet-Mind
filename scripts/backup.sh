#!/bin/bash
# SheetMind — Backup Script
# يُشغَّل يومياً عبر cron: 0 3 * * * /app/scripts/backup.sh >> /var/log/sheetmind/backup.log 2>&1

set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/backups/sheetmind}"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_PATH="$BACKUP_DIR/$DATE"

mkdir -p "$BACKUP_PATH"
echo "[$(date)] ── SheetMind Backup Started ──────────────────────"

# 1. PostgreSQL backup
echo "[$(date)] Dumping PostgreSQL..."
docker exec sheetmind_postgres pg_dump \
  -U "${POSTGRES_USER:-sheetmind}" \
  -d "${POSTGRES_DB:-sheetmind_db}" \
  --format=custom \
  --compress=9 \
  > "$BACKUP_PATH/postgres_${DATE}.dump"
echo "[$(date)] PostgreSQL dump done."

# 2. WhatsApp tokens
echo "[$(date)] Copying WhatsApp tokens..."
docker cp sheetmind_api:/app/artifacts/api-server/tokens \
  "$BACKUP_PATH/wa_tokens" 2>/dev/null || echo "[$(date)] WARN: tokens directory not found, skipping."

# 3. n8n data
echo "[$(date)] Copying n8n data..."
docker cp sheetmind_n8n:/home/node/.n8n \
  "$BACKUP_PATH/n8n_data" 2>/dev/null || echo "[$(date)] WARN: n8n container not found, skipping."

# 4. Compress everything
echo "[$(date)] Compressing backup..."
tar -czf "$BACKUP_DIR/backup_${DATE}.tar.gz" -C "$BACKUP_PATH" .
rm -rf "$BACKUP_PATH"

# 5. Remove backups older than 30 days
find "$BACKUP_DIR" -name "backup_*.tar.gz" -mtime +30 -delete
echo "[$(date)] Old backups cleaned."

# 6. Summary
SIZE=$(du -sh "$BACKUP_DIR/backup_${DATE}.tar.gz" | cut -f1)
echo "[$(date)] ✅ Backup completed: backup_${DATE}.tar.gz (${SIZE})"

# 7. Telegram notification (optional)
if [[ -n "${TELEGRAM_BOT_TOKEN:-}" && -n "${ADMIN_TELEGRAM_CHAT_ID:-}" ]]; then
  curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    -d "chat_id=${ADMIN_TELEGRAM_CHAT_ID}" \
    -d "text=✅ SheetMind Backup OK: backup_${DATE}.tar.gz (${SIZE})" \
    > /dev/null && echo "[$(date)] Telegram notification sent."
fi

echo "[$(date)] ── Done ─────────────────────────────────────────"
