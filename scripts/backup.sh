#!/usr/bin/env bash
# Nightly backup of the RohanReality database and uploaded photos.
#   BACKUP_DIR   where backups go          (default ~/RohanReality-backups)
#   KEEP_DAYS    how many daily copies to keep (default 14)
#   PGDATABASE   database name              (default propertyweb)
#   UPLOADS_DIR  uploaded photos folder     (default ~/.mangalorehomes/uploads)
# Restore:  pg_restore --clean --if-exists -d propertyweb <dir>/db.dump
#           tar -xzf <dir>/uploads.tar.gz -C ~/.mangalorehomes
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/opt/homebrew/opt/postgresql@16/bin:/opt/homebrew/opt/postgresql@17/bin:$PATH"
BACKUP_DIR="${BACKUP_DIR:-$HOME/RohanReality-backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
DB="${PGDATABASE:-propertyweb}"
UPLOADS_DIR="${UPLOADS_DIR:-$HOME/.mangalorehomes/uploads}"

stamp=$(date +%Y-%m-%d_%H%M)
dest="$BACKUP_DIR/$stamp"
mkdir -p "$dest"
pg_dump -Fc -d "$DB" -f "$dest/db.dump"
if [ -d "$UPLOADS_DIR" ]; then
  tar -czf "$dest/uploads.tar.gz" -C "$(dirname "$UPLOADS_DIR")" "$(basename "$UPLOADS_DIR")"
fi
pg_restore -l "$dest/db.dump" > /dev/null   # fails loudly if the dump is unreadable
echo "$(date '+%F %T') ok $dest $(du -sh "$dest" | cut -f1)" >> "$BACKUP_DIR/backup.log"

# Keep only the newest $KEEP_DAYS backups.
ls -1d "$BACKUP_DIR"/20??-??-??_???? 2>/dev/null | sort -r | tail -n +"$((KEEP_DAYS + 1))" | while read -r old; do rm -rf -- "$old"; done
