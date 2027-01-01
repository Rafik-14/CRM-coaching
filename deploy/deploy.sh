#!/usr/bin/env bash
# Installs or updates the application: back up, build, migrate, start, check. If the new version does not
# start properly, the previous one is put back.
#   ./deploy.sh              latest version of the main branch
#   ./deploy.sh --here       the code as it is in this folder (no git pull)
#   ./deploy.sh --rollback   back to the previous version (the database is not changed back)
source "$(dirname "$0")/lib.sh"
one_at_a_time

for key in SITE_DOMAIN POSTGRES_PASSWORD BETTER_AUTH_SECRET CRON_SECRET; do
  [ -n "$(setting $key)" ] || die "$key is empty in deploy/.env."
done

start_app() {
  dc up -d --wait --wait-timeout 180 app && dc up -d --wait --wait-timeout 60 caddy &&
    # Its settings may have changed with this version.
    dc exec -T caddy caddy reload --config /etc/caddy/Caddyfile
}

if [ "${1:-}" = --rollback ]; then
  docker image inspect coach-crm:previous >/dev/null 2>&1 || die "No previous version on this server."
  docker tag coach-crm:previous coach-crm:latest
  start_app || die "The previous version does not start either: docker compose logs app"
  say "Previous version running"; exit
fi

if [ "${1:-}" != --here ]; then
  [ -z "$(git status --porcelain --untracked-files=no)" ] || die "Files were changed on the server: commit or undo them first (git status)."
  say "Fetching the latest version"
  git fetch origin main && git checkout -q main && git merge --ff-only origin/main
  # This script may just have been updated itself: go on with the new one.
  exec ./deploy.sh --here
fi

app_env="$(setting APP_ENV)"
# First: a build that fails changes nothing.
say "Building $(git rev-parse --short HEAD 2>/dev/null || echo 'local code')"
docker build --pull -t coach-crm:next \
  --label "org.opencontainers.image.revision=$(git rev-parse HEAD 2>/dev/null || echo unknown)" \
  --build-arg NEXT_PUBLIC_SITE_URL="https://$(setting SITE_DOMAIN)" \
  --build-arg APP_ENV="${app_env:-production}" \
  --build-arg SITE_NOINDEX="$(setting SITE_NOINDEX)" \
  --build-arg REVELATEUR_ENABLED="$(setting REVELATEUR_ENABLED)" ..

updating=
if docker image inspect coach-crm:latest >/dev/null 2>&1; then updating=1; fi

if [ -n "$updating" ]; then
  if [ "${SKIP_BACKUP:-}" = 1 ]; then say "No backup (SKIP_BACKUP=1)"; else
    dc up -d --wait db
    ./backup.sh before-deploy
  fi
  docker tag coach-crm:latest coach-crm:previous
fi
docker tag coach-crm:next coach-crm:latest

say "Starting"
if ! start_app; then
  dc logs --tail 40 app >&2 || true
  [ -n "$updating" ] || die "The application does not start (messages above)."
  docker tag coach-crm:previous coach-crm:latest
  start_app || die "Neither the new version nor the previous one starts."
  die "The new version does not start (messages above). The previous one is back."
fi
say "Online: https://$(setting SITE_DOMAIN)"
