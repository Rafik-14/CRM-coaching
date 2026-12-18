# Steps to do by hand: scheduler (reminders) and DMARC

These two fixes need an account or DNS access, so they can't be done from the code.

## 1. External scheduler for `/api/cron/run` (session reminders, e-mails, reports)

**Why:** on the current Vercel plan, the scheduled jobs run only once a day, at 05:00 UTC. Reminders need a run every 5 minutes.

### Setting it up (free, about 10 minutes)

1. Create a free account at **https://cron-job.org**. Use Jérémy's or your work e-mail; it receives the failure alerts.
2. Open **Vercel**: project `crm-coaching` → **Settings** → **Environment Variables** → `CRON_SECRET` (Production) → click the eye icon and copy the value.
   - Don't paste it anywhere else.
3. In cron-job.org: **Create cronjob**.
   - **Title:** `Jérémy Galéa CRM — tâches`
   - **URL:** `https://www.jeremygalea.com/api/cron/run`
   - **Schedule:** every **5 minutes**
   - **Advanced** tab:
     - **Request method:** `POST`
     - **Headers:** add one header. Key: `Authorization`. Value: `Bearer ` followed by the secret you copied (the word Bearer, one space, then the secret).
     - **Timeout:** the maximum offered (30 s)
   - **Notifications:** turn on "on failure".
4. Save, then click **Test run**. Expected answer: **200**, with `{"ok":true,…}`.
   - **401:** the header is wrong (check `Bearer ` with the space).
5. **Check in the CRM:** **Paramètres → E-mails → Dernière exécution** should change every 5 minutes.

Vercel's own daily run stays as a backup.

## 2. DMARC: from "monitor only" to "quarantine"

**What it does:** today `p=none` only sends reports. `quarantine` asks receiving mail servers to put fake e-mails using the `jeremygalea.com` address into spam.

**Before changing it:** check that the DMARC reports sent to contact@jeremygalea.com show no failures for real e-mails (OVH and the site's SMTP). SPF and DKIM are already correct.

In the **OVH** control panel → domain `jeremygalea.com` → **DNS zone** → edit the TXT record `_dmarc`:

```
v=DMARC1; p=quarantine; pct=100; rua=mailto:contact@jeremygalea.com
```

**Rollback:** set `p=none` again.
