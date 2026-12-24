#!/usr/bin/env bash
# Puts a backup back in place.
#   ./restore.sh                    last backup (database + files)
#   ./restore.sh <id>               another one (list: ./restore.sh --list)
#   ./restore.sh --dump <file>      a pg_dump file only, e.g. the copy of the Neon database
# The current database is kept aside under another name, so this can be undone.
source "$(dirname "$0")/lib.sh"

if [ "${1:-}" = --list ]; then restic snapshots --host coach-crm; exit; fi
one_at_a_time

if [ "${1:-}" = --dump ]; then
  [ -s "${2:-}" ] || die "File not found (give its full path): ${2:-}"
  what="the file $2"; dump="$2"
else
  id="${1:-latest}"; what="the backup $id"
fi

if [ "${CONFIRM:-}" != yes ]; then
  read -rp "Replace the current data with $what? Type RESTORE: " answer
  [ "$answer" = RESTORE ] || die "Cancelled, nothing changed."
fi

if [ "${1:-}" != --dump ]; then
  say "Fetching the backup"
  dc run --rm -T --entrypoint rm restic -rf /work/restore
  restic restore "$id" --host coach-crm --target /work/restore --include /work/db.dump
fi

say "Loading it into a new database (the site stays up meanwhile)"
dc up -d --wait db
psql_db -d postgres -c "drop database if exists crm_new" -c "create database crm_new"
load() { dc exec -T db pg_restore -U crm -d crm_new --no-owner --no-acl --exit-on-error; }
if [ "${1:-}" = --dump ]; then load <"$dump"
# Read as root: on a new server the restored copy may belong to another user number.
else dc run --rm -T --entrypoint cat restic /work/restore/work/db.dump </dev/null | load; fi
[ "$(psql_db -d crm_new -c 'select count(*) from "user"')" -gt 0 ] || die "No account in this copy: the current data is left untouched."

if [ "${1:-}" != --dump ]; then
  say "Restoring the files"
  restic restore "$id" --host coach-crm --target / --include /files
fi

old="crm_before_$(date +%Y%m%d_%H%M%S)"
say "Switching over"
dc stop app
psql_db -d postgres -c "select pg_terminate_backend(pid) from pg_stat_activity where datname in ('crm','crm_new')" >/dev/null
psql_db -d postgres -c "alter database crm rename to $old" -c "alter database crm_new rename to crm"
dc up -d --wait app
[ "${1:-}" = --dump ] || dc run --rm -T --entrypoint rm restic -rf /work/restore
say "Done. The previous database is kept as $old. Once everything is checked, remove it:"
echo "  docker compose exec db dropdb -U crm $old"
