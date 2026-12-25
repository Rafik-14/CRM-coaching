# Running the application on our own server

One Ubuntu server, Docker Compose, everything in [`deploy/`](../deploy). The live site is still on Vercel: nothing here changes it until the last step.

| Container | Role |
|---|---|
| `caddy` | HTTPS, certificates. The only one open to the internet (ports 80 and 443) |
| `app` | Website and CRM. Applies the database changes when it starts |
| `db` | PostgreSQL 17, reachable by the app only |
| `restic` | Encrypted backups; runs only when a script calls it |

Timers on the server: jobs every 5 minutes, backup at 02:30, clean-up on Sunday, restore test on the 2nd of each month (server time). Security fixes install themselves; the server restarts at 04:30 when one needs it.

## 1. Prepare the server (once)

Ubuntu 24.04, your SSH key already on it, 4 GB of memory at the very least (building needs it; 8 GB planned).

```bash
sudo git clone https://github.com/Rafik-14/CRM-coaching.git /opt/coach-crm
sudo /opt/coach-crm/deploy/setup-server.sh
```

Keep that SSH window open and check that a **second** one still connects.

## 2. Settings

```bash
sudo -iu crm
cd /opt/coach-crm/deploy
cp env.example .env && chmod 600 .env && nano .env
```

Each line is explained in the file. Two warnings:

- `RESTIC_PASSWORD`: keep a copy outside the server. Without it, no backup can be read.
- Moving from Vercel: reuse its `BETTER_AUTH_SECRET`, or two-step logins already set up stop working.

The backup storage is an OVH Object Storage bucket (private) with its own access key.

## 3. Rehearse on a test address

Point a test name (e.g. `test.jeremygalea.com`) to the server, then in `.env`: that name in `SITE_DOMAIN`, no `REDIRECT_DOMAIN`, `APP_ENV=staging`, `SITE_NOINDEX=true`, and your own address in `MAIL_REDIRECT_TO`.

```bash
./deploy.sh
SEED_DEMO_DATA=true ./create-coach.sh   # demo data; leave SEED_DEMO_DATA out for an empty CRM
./backup.sh && ./restore-test.sh
```

Check: login, a booking, a file on a contact, a PDF report, the e-mails, and *Paramètres → E-mails → Dernière exécution*.

## 4. Switch over

The day before, lower the delay (TTL) of the website's DNS records to 5 minutes. Then, at a quiet time:

1. Put the real values in `.env` (`APP_ENV=production`, empty `SITE_NOINDEX` and `MAIL_REDIRECT_TO`), then `./deploy.sh`.
2. Stop using the CRM and stop the outside scheduler (cron-job.org), so nothing is written or sent twice.
3. Copy the Neon database (address: the direct, non-pooled one). `pg_dump` must be at least as recent as the Neon server: check with `select version()`; above 17, change the version here **and** in `compose.yml` before the first start.

   ```bash
   read -rsp "Neon address: " NEON && export NEON
   docker run --rm -e NEON postgres:17-alpine sh -c 'pg_dump "$NEON" -Fc --no-owner --no-acl' > .work/neon.dump
   ./restore.sh --dump "$PWD"/.work/neon.dump && rm .work/neon.dump
   ```

4. Compare the number of contacts and sessions on both sides.
5. In the OVH DNS zone, point the website's records (`@` and `www`) to the server. **Leave the mail records (MX, SPF, DKIM, DMARC) alone.** Once the names lead to the server, run `docker compose restart caddy`: it asks for the certificates again at once.
6. `./backup.sh`, then watch for two weeks before closing Vercel and Neon. Data entered on the server after the switch must be copied back if you return to Vercel.

If files were stored in an S3 bucket on Vercel, keep the same `S3_*` settings in `.env`. That bucket is then **not** in these backups.

## Everyday use

From `/opt/coach-crm/deploy`, as `crm`:

| To | Command |
|---|---|
| Update (backs up first; returns to the old version if the new one does not start) | `./deploy.sh` |
| Go back to the previous version | `./deploy.sh --rollback` |
| Read the app's messages | `docker compose logs -f app` |
| List the backups | `./restore.sh --list` |
| Restore | `./restore.sh` or `./restore.sh <id>` |
| See the timers | `systemctl list-timers 'crm-*'` |

Going back to an old version does not undo a database change. If one has to be undone, restore the backup made just before the update.

After a change in `.env`, run `./deploy.sh --here`: some settings are built into the pages.

**Server lost:** new server, step 1, put `.env` back (same `RESTIC_*` and `AWS_*` values), `./deploy.sh --here`, `./restore.sh`, change the DNS. Keep a copy of `.env` in a password manager.

## Alerts

- [UptimeRobot](https://uptimerobot.com): watch `https://www.jeremygalea.com/api/health`.
- [Healthchecks.io](https://healthchecks.io): three checks (jobs: every 5 minutes with 30 minutes of grace; backup: daily; restore test: monthly), their addresses in `PING_*`. It also warns when a run is missing.

## Testing the kit

`deploy/test/smoke.sh` installs everything on a throw-away machine and tries it, breakdown and restore included. GitHub runs it for each change to the kit (workflow *Docker*).

Not in the kit yet: CrowdSec, and updates started by GitHub.
