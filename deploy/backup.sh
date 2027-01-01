#!/usr/bin/env bash
# Encrypted backup of the database and the private files, sent off the server. Every night (crm-backup.timer).
source "$(dirname "$0")/lib.sh"
report_to PING_BACKUP
one_at_a_time

[ -n "$(setting RESTIC_REPOSITORY)" ] || die "RESTIC_REPOSITORY is empty in deploy/.env: no backup is possible."
[ -n "$(setting RESTIC_PASSWORD)" ] || die "RESTIC_PASSWORD is empty in deploy/.env."

# Exit code 10: the storage answers but holds no backup yet. Anything else (network, wrong password) is an error.
code=0; restic cat config >/dev/null || code=$?
case $code in
  0) ;;
  10) say "First backup: preparing the storage"; restic init ;;
  *) die "Backup storage not reachable, or wrong password (code $code)." ;;
esac

say "Copying the database"
rm -f .work/db.dump
dc exec -T db pg_dump -U crm -d crm -Fc >.work/db.dump
[ -s .work/db.dump ] || die "The database copy is empty."

say "Encrypting and sending"
restic backup --host coach-crm --tag "${1:-nightly}" /work/db.dump /files
rm -f .work/db.dump
restic forget --host coach-crm --group-by host --keep-last 5 --keep-daily 14 --keep-weekly 8 --keep-monthly 6 --prune
say "Backup done"
