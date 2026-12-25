#!/usr/bin/env bash
# Reminders, scheduled e-mails, reports, clean-ups. Every 5 minutes (crm-jobs.timer).
source "$(dirname "$0")/lib.sh"
report_to PING_JOBS
run() { dc exec -T app node tools/run-jobs.mjs; }
# An update restarts the app: one more try before raising the alarm.
run || { sleep 60; run; }
