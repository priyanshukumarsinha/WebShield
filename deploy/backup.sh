#!/usr/bin/env bash
# Saves the SplitPay database to ~/backups and keeps the last 14 files.
set -euo pipefail
cd "$(dirname "$0")"

folder="$HOME/backups"
mkdir -p "$folder"
chmod 700 "$folder"
file="$folder/splitpay-$(date +%F-%H%M%S).sql.gz"

# Write under another name first, so a backup that failed never looks finished
docker compose --profile splitpay exec -T mysql sh -c \
  'MYSQL_PWD="$MYSQL_PASSWORD" exec mysqldump -usplitpay --single-transaction --no-tablespaces splitpay' \
  | gzip > "$file.part"
mv "$file.part" "$file"

ls -1t "$folder"/splitpay-*.sql.gz | tail -n +15 | xargs -r rm --
echo "Saved $file"
