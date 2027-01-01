#!/usr/bin/env bash
# New installation only: creates the coach's login and the reference data (stages, templates, offers).
# Not needed when the existing database is copied over: the account comes with it.
source "$(dirname "$0")/lib.sh"
[ -n "${SEED_COACH_EMAIL:-}" ] || read -rp "Coach e-mail: " SEED_COACH_EMAIL
[ -n "${SEED_COACH_PASSWORD:-}" ] || { read -rsp "Password (10 characters or more): " SEED_COACH_PASSWORD; echo; }
[ "${#SEED_COACH_PASSWORD}" -ge 10 ] || die "Password too short."
export SEED_COACH_EMAIL SEED_COACH_PASSWORD
export SEED_DEMO_DATA="${SEED_DEMO_DATA:-false}"
dc exec -T -e SEED_COACH_EMAIL -e SEED_COACH_PASSWORD -e SEED_DEMO_DATA app node tools/seed.mjs
