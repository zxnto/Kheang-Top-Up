#!/bin/sh
# Daily copy of the orders database (installed as /etc/cron.daily/topup-backup).
# Keeps 14 days in /opt/topup/backups.
set -e
APP=/opt/topup
[ -f "$APP/data/store.db" ] || exit 0
mkdir -p "$APP/backups"
sqlite3 "$APP/data/store.db" ".backup '$APP/backups/store-$(date +%F).db'"
find "$APP/backups" -name 'store-*.db' -mtime +14 -delete
