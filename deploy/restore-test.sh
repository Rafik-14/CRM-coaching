#!/usr/bin/env bash
# Proves the last backup can be restored: loads it into a temporary database, checks it, removes it.
# Touches neither the live database nor the live files. Every month (crm-restore-test.timer).
source "$(dirname "$0")/lib.sh"
report_to PING_RESTORE_TEST
one_at_a_time

say "Fetching the last backup"
dc run --rm -T --entrypoint rm restic -rf /work/test
restic restore latest --host coach-crm --target /work/test

say "Loading it into a temporary database"
psql_db -d postgres -c "drop database if exists crm_test" -c "create database crm_test"
dc run --rm -T --entrypoint cat restic /work/test/work/db.dump </dev/null | dc exec -T db pg_restore -U crm -d crm_test --no-owner --no-acl --exit-on-error
users="$(psql_db -d crm_test -c 'select count(*) from "user"')"
contacts="$(psql_db -d crm_test -c 'select count(*) from contacts')"
[ "$users" -gt 0 ] || die "The restored database has no account."

# Every file the database refers to must be in the backup too.
missing=0
present="$(dc run --rm -T --entrypoint find restic /work/test/files -type f </dev/null | sed 's|^/work/test/files/||')"
while IFS= read -r file; do
  [ -n "$file" ] || continue
  grep -qxF "$file" <<<"$present" || { echo "  missing: $file"; missing=$((missing + 1)); }
done < <(psql_db -d crm_test -c "select storage_path from documents union select storage_path from event_photos")

psql_db -d postgres -c "drop database crm_test"
dc run --rm -T --entrypoint rm restic -rf /work/test
[ "$missing" -eq 0 ] || die "$missing file(s) missing from the backup."
say "Backup OK: $users account(s), $contacts contact(s), all files present"
