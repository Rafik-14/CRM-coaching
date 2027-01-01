# CRM Coaching

Custom CRM for a life coach (SwissWAI client): contacts, pipeline, clients, sessions & notes, goals, tasks —
plus the coach's public website (Méthode JG®) with online booking, in the same app. Website plan: [`docs/technical/plans/WEBSITE-PLAN.md`](docs/technical/plans/WEBSITE-PLAN.md).
Full plan and architecture: [`docs/technical/STACK.md`](docs/technical/STACK.md). All documents: [`docs/`](docs/README.md).

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind v4 + shadcn/ui · PostgreSQL + Drizzle ORM · Better Auth

![Home page of the public website](docs/brand/readme-website-home.png)

*Home page of the public website, live at [jeremygalea.com](https://www.jeremygalea.com).*

## Getting started

Requirements: Node.js 24+. No Docker or local PostgreSQL needed for development: an embedded
Postgres ([PGlite](https://pglite.dev)) runs as a small local server on port `54320`.

```bash
npm install
cp .env.example .env        # then set BETTER_AUTH_SECRET to a long random string
npm run db:reset            # creates the local DB, runs migrations, loads French demo data
npm run dev                 # starts the DB server + the app on http://localhost:3100
```

Log in with the coach account defined in your `.env` (`SEED_COACH_EMAIL` / `SEED_COACH_PASSWORD`, values you choose).

Which login is where:
- **Local (your machine):** `.env` → created by `npm run db:seed`.
- **Staging (Vercel, `staging` branch, https://crm-coaching-staging.vercel.app):** its own database. When
  `DEMO_SEED` and `SEED_UPDATE_PASSWORD` are set for that branch, each deploy resets the coach password to
  `SEED_COACH_PASSWORD`.
- **Production (Vercel, `main` branch, https://www.jeremygalea.com):** the real account; the password is the one
  Jérémy chose, never reset by a deploy.
- `.env.example` only contains placeholders.

The seed creates Jérémy's reference data (`src/server/db/jg-defaults.ts`: pipeline stages, note templates,
the three JG® offers) and, unless `SEED_DEMO_DATA=false`, fake demo contacts. For the real installation run it
with `SEED_DEMO_DATA=false`. `SEED_RESET_DEMO=true` re-creates the demo data on an existing demo database.
All demo data is fake — never put real client data on a development machine.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Local DB server + Next.js dev server (port 3100) |
| `npm run db:server` | Local DB server only |
| `npm run db:generate` | Generate a SQL migration after editing `src/server/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (needs the DB server running) |
| `npm run db:seed` | Load demo data (needs the DB server running) |
| `npm run db:reset` | Wipe the local DB, migrate and seed (stop `npm run dev` first) |
| `npm run db:studio` | Browse the database in Drizzle Studio |
| `npm run typecheck` / `npm run lint` | Checks |

## Project layout

```
src/
  app/
    (site)/               public website: /, /methode, /accompagnements, /pour-qui, /transformations,
                          /a-propos, /le-chant-du-merle, /contact, /reserver (online booking), /faq, legal pages
    connexion/            login page
    (coach)/              coach area (sidebar layout)
      tableau-de-bord/    dashboard
      contacts/           list, search, add/edit, detail page
      pipeline/           Kanban (drag & drop)
      taches/             tasks
      parametres/         pipeline stages, packages, note template
    api/auth/[...all]/    Better Auth endpoints
  server/
    db/                   schema, client, migrate, seed
    auth.ts               Better Auth config
    dal.ts                Data Access Layer: requireUser / requireCoach
    queries/              read functions (each starts with requireCoach)
    actions/              server actions (each starts with requireCoach + Zod validation)
  lib/validations/        Zod schemas shared by forms and server
  components/site/        website building blocks (header, footer, sections, forms, booking widget)
  proxy.ts                optimistic redirect to /connexion on CRM paths only (the website is public)
```

## Continuous integration

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every push to `main`, `feat/**`, `fix/**` and on pull requests:
typecheck, lint (no warnings allowed), unit tests (`npm test`), a check that every schema change has a migration,
migrations + seed on PostgreSQL 16, and a production build. Nothing is deployed from CI.

- Run the same checks locally: `npm run typecheck && npx eslint . && npm test`.
- **Changed dependencies on Windows?** npm there can leave out Linux-only packages and `npm ci` then fails in CI.
  The « Lockfile (Linux) » workflow runs when `package.json` changes: download its `package-lock` artifact and commit it.

## Security rules

- Every query and server action calls `requireCoach()` (or `requireUser()`) first. The proxy is only an optimistic redirect, not the real check.
- Every input is validated with Zod on the server.
- Public sign-up is disabled: accounts are created by the coach / seed script.

## Public website

- Pages live in `src/app/(site)/`; texts come from the client's « Site web JG instructions », design from the « Brief maître ».
- Offers and prices (`/accompagnements`, FAQ) and consented case studies (`/transformations`) are read from the CRM
  through cached queries (`src/server/queries/site.ts`); CRM actions call `updateTag` so changes show at once.
- **Contact form** (`/contact`): server action → contact (found by e-mail or created in stage 1) + « Rappeler » task.
- **Online booking** (`/reserver`): availability set in **Paramètres → Réservation en ligne**; slots computed on the server
  in the coach's time zone, re-checked in a locked transaction. A booking creates/finds the contact, creates the
  « Échange stratégique » session, moves a prospect to stage 2 and adds a task. Confirmation page with a signed link + .ics.
- Every button passes `?source=…` (stored in the contact's source) and, where relevant, `?profil=…` (pre-selects the client type).
- SEO: metadata per page, `/sitemap.xml`, `/robots.txt`; the site is indexed in production and `noindex` with
  `SITE_NOINDEX=true` (staging).
  Set `NEXT_PUBLIC_SITE_URL` to the public address in production.

## Documents

Private files (documents, scanned notes, event photos) are never in `/public`. They're only served by
`GET /api/fichiers/[id]` after a coach session check (event photos by their own route). Uploads: 10 MB max,
PDF / images / Word / text, and the file content must match its extension.
- **With `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`:** stored in that S3-compatible
  bucket (Infomaniak Object Storage planned). Required on Vercel, whose disk is not kept.
- **Otherwise:** on disk in `FILES_DIR` (default `./.data/files`), for local development or a server with a
  persistent volume.
- On Vercel, `DOCUMENTS_DISABLED=true` switches these features off until the S3 variables are set.

## Brand (JG®)

The UI follows Jérémy Galéa's visual brief (« Brief maître — design system JG® »). Plan and rules:
`docs/technical/plans/JG-TAILORING-PLAN.md`.

- Colours: `--jg-*` variables in `src/app/globals.css` (navy `#172536`, gold `#D4A866`, teal, ivory,
  anthracite, light grey). Other states are tints mixed from these; gold and teal are never body text.
- Fonts: Montserrat (headings, buttons) and Lato (text) via `next/font`. No third typeface.
- Logo: `public/brand/` (full logo, white version, monogram), favicon `src/app/icon.svg`,
  `apple-icon.png`, `favicon.ico`. Source trace kept in `docs/brand/logobleu-source.svg`; the clean
  files were re-traced from the client's PNG (one navy + one gold shape, exact brand colours).
- No 3D, gradients or generic illustrations (forbidden by the brief): empty states use
  `<EmptyState icon={…} />` / `<IconMark icon={…} />` from `src/components/empty-state.tsx`
  (thin lucide icon + short gold line).

## Notes on Next.js 16

- **Cache Components** is enabled: anything that reads the session, cookies, `params` or `searchParams` must be rendered inside `<Suspense>`. Pages follow the pattern *static header + `<Suspense>` around the data part*.
- `middleware.ts` is now `proxy.ts`.
- Bundled docs for this exact version: `node_modules/next/dist/docs/`.

## Production

Hosted on **Vercel** (region `fra1`), database on **Neon** (PostgreSQL), e-mail through OVH's SMTP.
- **Deploys:** every push to `main` goes live. `staging` is deployed by hand with
  `bash scripts/deploy-staging.sh`, from a normal clone (not a git worktree: the Vercel CLI would not see the
  branch and the safety check `scripts/check-deploy-target.mjs` stops the build). Previews of other branches are
  refused, because they would use the production database.
- **Scheduled jobs:** `/api/cron/run` (reminders, follow-up e-mails, event e-mails, Révélateur reports, clean-ups)
  must be called every 5 minutes with `Authorization: Bearer $CRON_SECRET`. Vercel's own cron (in `vercel.json`)
  only runs once a day on the current plan, so an external scheduler calls it every 5 minutes; the daily Vercel
  run stays as a backup.
- **Login and form limits** are counted in the database (tables `attempts` and `rate_limit`), so they hold across
  Vercel's server instances.
- The Docker setup described in `docs/technical/STACK.md` §10 remains an option for a self-hosted server.
