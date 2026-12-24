#!/usr/bin/env bash
# Tries the whole kit on a throw-away machine (GitHub Actions, or any computer with Docker): install, pages, login,
# e-mails, jobs, backup, restore, return to the previous version. Refuses to run where a deploy/.env exists.
set -euo pipefail
cd "$(dirname "$0")/.."
[ ! -e .env ] || { echo "deploy/.env exists: this test is not for a real installation."; exit 1; }
export TRIAL=1
ok() { echo "✓ $*"; }
fail() { echo "✗ $*" >&2; exit 1; }
site() { curl -ksS -m 20 "$@"; }
status() { site -o /dev/null -w '%{http_code}' "$1"; }
sql() { docker compose exec -T db psql -U crm -v ON_ERROR_STOP=1 -qAt -c "$1"; }

# Test values, made up here and thrown away with the machine.
sed -e 's/^SITE_DOMAIN=.*/SITE_DOMAIN=localhost/' -e '/^REDIRECT_DOMAIN=/d' \
  -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 32)/" \
  -e "s/^BETTER_AUTH_SECRET=.*/BETTER_AUTH_SECRET=$(openssl rand -hex 32)/" \
  -e "s/^CRON_SECRET=.*/CRON_SECRET=$(openssl rand -hex 32)/" \
  -e "s/^RESTIC_PASSWORD=.*/RESTIC_PASSWORD=$(openssl rand -hex 32)/" \
  -e 's|^RESTIC_REPOSITORY=.*|RESTIC_REPOSITORY=/backups|' env.example >.env

echo "== Install"
./deploy.sh --here
export SEED_COACH_EMAIL=coach@example.test SEED_COACH_PASSWORD; SEED_COACH_PASSWORD="$(openssl rand -hex 12)"
./create-coach.sh
[ "$(site https://localhost/api/health)" = '{"ok":true}' ] || fail "health"
for page in / /accompagnements /faq /evenements /reserver /contact /connexion; do
  [ "$(status "https://localhost$page")" = 200 ] || fail "page $page"
done
ok "pages answer over HTTPS"
[ "$(status https://localhost/vitrine)" = 404 ] || fail "/vitrine is visible"
[ "$(status https://localhost/api/cron/run)" = 404 ] || fail "the jobs address is reachable from outside"
[ "$(status http://localhost/)" = 308 ] || fail "HTTP is not sent on to HTTPS"
site https://localhost/sitemap.xml | grep -q "https://localhost/" || fail "wrong address in the sitemap"
[ -z "$(docker compose port db 5432 2>/dev/null | grep -v ':0$')" ] || fail "the database is open to the outside"
docker compose exec -T app sh -c '[ -z "$RESTIC_PASSWORD$POSTGRES_PASSWORD" ]' || fail "the app sees secrets it does not need"
ok "nothing private is reachable"

echo "== Login, form and e-mail"
node test/browser.mjs
for _ in $(seq 15); do
  mails="$(curl -fsS http://localhost:8025/api/v1/messages | grep -c 'visiteur@example.test' || true)"
  [ "$mails" -gt 0 ] && break; sleep 1
done
[ "$mails" -gt 0 ] || fail "no e-mail reached the test mail server"
ok "login, contact form and e-mail"

echo "== Jobs"
./run-jobs.sh
ok "jobs"

echo "== Backup and restore"
docker compose exec -T app sh -c 'echo before >/files/smoke.txt'
./backup.sh
docker compose exec -T app rm /files/smoke.txt
sql "delete from contacts"
CONFIRM=yes ./restore.sh
[ "$(docker compose exec -T app cat /files/smoke.txt)" = before ] || fail "file not restored"
[ "$(sql "select count(*) from contacts")" -gt 0 ] || fail "contacts not restored"
[ "$(site https://localhost/api/health)" = '{"ok":true}' ] || fail "site down after the restore"
./restore-test.sh
ok "backup, restore and restore test"

echo "== A dump file, as when moving from Neon"
docker compose exec -T db pg_dump -U crm -d crm -Fc >.work/moved.dump
CONFIRM=yes ./restore.sh --dump "$PWD/.work/moved.dump"
[ "$(sql "select count(*) from contacts")" -gt 0 ] || fail "dump not loaded"
ok "dump file loaded"

echo "== A broken version is replaced by the previous one"
good="$(docker image inspect -f '{{.Id}}' coach-crm:latest)"
cp ../Dockerfile .work/Dockerfile.good
sed -i 's/^CMD \["sh".*/CMD ["sh", "-c", "exit 1"]/' ../Dockerfile
if ./deploy.sh --here; then cp .work/Dockerfile.good ../Dockerfile; fail "the broken version was accepted"; fi
cp .work/Dockerfile.good ../Dockerfile
[ "$(docker inspect -f '{{.Image}}' "$(docker compose ps -q app)")" = "$good" ] || fail "the previous version is not the one running"
[ "$(site https://localhost/api/health)" = '{"ok":true}' ] || fail "site down after the return"
ok "return to the previous version"
echo "✓ Everything works"
