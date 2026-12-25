# shellcheck shell=bash
# Shared by the scripts of this folder (sourced, not run).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
umask 077

say() { printf '→ %s\n' "$*"; }
die() { printf '✗ %s\n' "$*" >&2; exit 1; }

[ -f .env ] || die "deploy/.env is missing: copy env.example and fill it in."
mkdir -p .work

FILES=(-f compose.yml)
if [ "${TRIAL:-}" = 1 ]; then FILES+=(-f compose.trial.yml); fi
dc() { docker compose "${FILES[@]}" "$@"; }

# One value of .env, read by Compose itself (same quoting rules as the containers).
setting() { dc config --environment | sed -n "s/^$1=//p" | head -1; }

restic() { dc run --rm -T restic "$@"; }
psql_db() { dc exec -T db psql -U crm -v ON_ERROR_STOP=1 -qAt "$@"; }

# Tells the outside monitor how it went; the monitor also raises the alarm when nothing arrives.
ping_monitor() {
  local url; url="$(setting "$1")"
  [ -z "$url" ] || curl -fsS -m 10 --retry 3 -o /dev/null "$url$2" || say "Monitor not reached ($1)"
}
finish() {
  local code=$?
  if [ "$code" -eq 0 ]; then ping_monitor "$MONITOR" ""; else ping_monitor "$MONITOR" /fail; fi
  exit "$code"
}
report_to() { MONITOR="$1"; trap finish EXIT; }

# Deployments, backups and restores never overlap. A script started by another one inherits the lock.
one_at_a_time() {
  [ -z "${CRM_LOCKED:-}" ] || return 0
  exec 9>.work/lock
  flock -w "${LOCK_WAIT:-1800}" 9 || die "Another deployment, backup or restore is running."
  export CRM_LOCKED=1
}
