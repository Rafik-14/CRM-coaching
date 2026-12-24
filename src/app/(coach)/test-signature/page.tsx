import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck2, ClipboardCheck, Download, MailWarning, MessageSquareText, PhoneCall, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { requireCoach } from "@/server/dal";
import { alerts, completedSessions, configurationDistribution, counters, openCallbacks, reportFollowUps, searchParticipants, upcomingCalls } from "@/server/revelateur/crm";
import { CallbackActions, SendUnconfirmed } from "./crm-actions";
import { CALLBACK_LABEL, configText, DELIVERY_LABEL, fmtDate, fmtDuration, periodStart, PERIODS } from "./labels";

export const metadata: Metadata = { title: "Le Révélateur" };

type SP = PageProps<"/test-signature">["searchParams"];

/**
 * The test's CRM (annexe 07). Layout (Dec. 2026, Jérémy found the page too dense): the four counters are the
 * tabs of the list (each shows its number and opens its list); one bar for the period and the search; the list
 * in the main column, with the configuration chart and the alerts beside it at the top (under the tabs on phones);
 * the exports in the page header.
 */
export default function RevelateurCrmPage({ searchParams }: PageProps<"/test-signature">) {
  return (
    <>
      <PageHeader title="Le Révélateur" description="Test Signature JG® : tests réalisés, rappels à effectuer, appels découverte">
        <Suspense fallback={<Skeleton className="h-9 w-40" />}>
          <Exports searchParams={searchParams} />
        </Suspense>
      </PageHeader>
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-2xl" />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function readPeriod(searchParams: SP) {
  const p = await searchParams;
  const periodKey = typeof p.periode === "string" ? p.periode : "tout";
  return { p, period: PERIODS.find((x) => x.key === periodKey) ?? PERIODS[0] };
}

async function Exports({ searchParams }: { searchParams: SP }) {
  const { period } = await readPeriod(searchParams);
  const qs = period.key !== "tout" ? `&periode=${period.key}` : "";
  return (
    <>
      <Button variant="outline" size="sm" asChild>
        <a href={`/test-signature/export?format=xlsx${qs}`}>
          <Download /> XLSX
        </a>
      </Button>
      <Button variant="outline" size="sm" asChild>
        <a href={`/test-signature/export?format=pdf${qs}`}>
          <Download /> PDF
        </a>
      </Button>
    </>
  );
}

const TABS = [
  { vue: "tests", label: "Tests réalisés", icon: ClipboardCheck, detail: "Sessions terminées", tone: "text-primary" },
  { vue: "rappels", label: "Rappels à effectuer", icon: PhoneCall, detail: "Demandes en attente", tone: "text-warning" },
  { vue: "rdv", label: "Appels découverte", icon: CalendarCheck2, detail: "Rendez-vous à venir", tone: "text-success" },
  { vue: "relances", label: "Rapports à relancer", icon: MailWarning, detail: "Adresse non confirmée", tone: "text-warning" },
] as const;

async function Dashboard({ searchParams }: { searchParams: SP }) {
  await requireCoach();
  const { p, period } = await readPeriod(searchParams);
  const from = periodStart(period.days);
  const q = typeof p.q === "string" ? p.q : "";
  const vue = typeof p.vue === "string" && TABS.some((t) => t.vue === p.vue) ? p.vue : "tests";
  const link = (extra: Record<string, string>) => `?${new URLSearchParams({ ...(period.key !== "tout" ? { periode: period.key } : {}), ...extra })}`;

  const [c, dist, alertList] = await Promise.all([counters(db, { from }), configurationDistribution(db, from), alerts(db)]);
  const total = dist.reduce((n, d) => n + d.n, 0);
  const count: Record<(typeof TABS)[number]["vue"], number> = { tests: c.tests, rappels: c.callbacks, rdv: c.calls, relances: c.followUps };

  return (
    <div className="grid gap-5">
      {/* The counters are the tabs of the list below (annexe 07 §1.1). */}
      <nav aria-label="Listes du Révélateur" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {TABS.map((t) => {
          const on = !q && vue === t.vue;
          return (
            <Link
              key={t.vue}
              href={link({ vue: t.vue })}
              aria-current={on ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                on ? "border-primary/60 ring-1 ring-primary/40" : "border-border hover:border-foreground/25 hover:bg-muted/40",
              )}
            >
              <t.icon className={cn("size-5 shrink-0", t.tone)} />
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-sm font-medium", !on && "text-muted-foreground group-hover:text-foreground")}>{t.label}</span>
                <span className="block truncate text-xs text-muted-foreground">{t.detail}</span>
              </span>
              <span className="text-2xl font-semibold tabular-nums">{count[t.vue]}</span>
            </Link>
          );
        })}
      </nav>

      {/* One bar: period on the left, search on the right */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Période" className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1 text-sm">
          {PERIODS.map((x) => (
            <Link
              key={x.key}
              href={`?${new URLSearchParams({ ...(x.key !== "tout" ? { periode: x.key } : {}), vue })}`}
              aria-current={x.key === period.key ? "true" : undefined}
              className={cn(
                "rounded-md px-2.5 py-1",
                x.key === period.key ? "bg-card font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {x.label}
            </Link>
          ))}
        </nav>
        <form className="flex items-center gap-2" action="">
          {period.key !== "tout" && <input type="hidden" name="periode" value={period.key} />}
          <Input name="q" defaultValue={q} placeholder="Prénom ou adresse e-mail" className="h-9 w-64" aria-label="Rechercher un participant" />
          <Button type="submit" size="sm" variant="outline">
            <Search className="size-4" /> Rechercher
          </Button>
        </form>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <aside className="grid gap-5 xl:sticky xl:top-24 xl:order-last">
          {/* Configuration distribution (§3.2 / §13): five exclusive categories */}
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Répartition des configurations</h2>
            <p className="text-xs text-muted-foreground">{period.label}</p>
            <ul className="mt-4 grid gap-3">
              {dist.map((d) => (
                <li key={d.code} className="grid gap-1 text-sm">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate">{d.label}</span>
                    <span className="tabular-nums">{d.n}</span>
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${total ? (d.n / total) * 100 : 0}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Admin alerts: red = blocking, orange = to handle, green = normal (never e-mailed) */}
          {alertList.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-sm font-semibold">À surveiller</h2>
              <ul className="mt-3 grid gap-2">
                {alertList.map((a, i) => (
                  <li
                    key={i}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-sm",
                      a.level === "red" && "border-destructive/40 bg-destructive/10 text-destructive",
                      a.level === "orange" && "border-warning/40 bg-warning/10",
                      a.level === "green" && "border-success/30 bg-success/5 text-muted-foreground",
                    )}
                  >
                    {a.href ? (
                      <Link href={link({ vue: a.href.replace("?vue=", "") })} className="hover:underline">
                        {a.text}
                      </Link>
                    ) : (
                      a.text
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>

        <div className="min-w-0">
          {q ? <SearchResults q={q} /> : vue === "rappels" ? <Callbacks from={from} /> : vue === "rdv" ? <Calls from={from} /> : vue === "relances" ? <FollowUps from={from} /> : <Tests from={from} />}
        </div>
      </div>
    </div>
  );
}

function Panel({ title, children, empty }: { title: string; children: React.ReactNode; empty: boolean }) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <h2 className="border-b border-border px-5 py-3 text-sm font-semibold">{title}</h2>
      {empty ? <p className="px-5 py-6 text-sm text-muted-foreground">Rien pour le moment.</p> : <div className="overflow-x-auto">{children}</div>}
    </section>
  );
}
const th = "px-4 py-2.5 text-left text-[11px] font-semibold tracking-wider text-muted-foreground uppercase";
const td = "px-4 py-2.5 align-top";

async function Tests({ from }: { from?: Date }) {
  const rows = await completedSessions(db, { from });
  return (
    <Panel title="Tests réalisés · du plus récent au plus ancien" empty={!rows.length}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={th}>Date</th>
            <th className={th}>Durée</th>
            <th className={th}>Participant</th>
            <th className={th}>Configuration</th>
            <th className={th}>Rapport</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
              <td className={td}>
                <Link href={`/test-signature/sessions/${r.id}`} className="hover:underline">
                  {fmtDate(r.confirmedAt)}
                </Link>
              </td>
              <td className={cn(td, "whitespace-nowrap tabular-nums")}>
                {fmtDuration(r.startedAt, r.confirmedAt)}
                {r.hasOpenAnswer && <MessageSquareText className="ml-1.5 inline size-3.5 text-muted-foreground" aria-label="A répondu à la question ouverte" />}
              </td>
              <td className={td}>
                {r.participantId ? (
                  <Link href={`/test-signature/participants/${r.participantId}`} className="hover:underline">
                    {r.firstName || "—"} <span className="text-muted-foreground">· {r.email}</span>
                  </Link>
                ) : (
                  <span className="text-muted-foreground">Adresse pas encore donnée</span>
                )}
              </td>
              <td className={td}>{configText(r.configuration, r.profile)}</td>
              <td className={td}>{r.delivery ? DELIVERY_LABEL[r.delivery] : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

async function FollowUps({ from }: { from?: Date }) {
  const { unconfirmed, noAddress } = await reportFollowUps(db, from);
  return (
    <div className="grid gap-6">
      <Panel title="Adresse donnée, jamais confirmée · le rapport n'est pas parti" empty={!unconfirmed.length}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={th}>Test terminé</th>
              <th className={th}>Participant</th>
              <th className={th}>Lien envoyé</th>
              <th className={th}>Action</th>
            </tr>
          </thead>
          <tbody>
            {unconfirmed.map((r) => (
              <tr key={r.sessionId} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                <td className={td}>
                  <Link href={`/test-signature/sessions/${r.sessionId}`} className="hover:underline">
                    {fmtDate(r.confirmedAt)}
                  </Link>
                </td>
                <td className={td}>
                  <span className="font-medium">{r.firstName || "Sans prénom"}</span> <span className="text-muted-foreground">· </span>
                  <a href={`mailto:${r.email}`} className="text-muted-foreground hover:underline">
                    {r.email}
                  </a>
                  {r.callbackPhone && <span className="block text-xs text-muted-foreground">Souhaite être rappelé(e) · {r.callbackPhone}</span>}
                </td>
                <td className={cn(td, "whitespace-nowrap")}>
                  {fmtDate(r.linkSentAt)}
                  {r.sends > 1 && <span className="text-muted-foreground"> · {r.sends} envois</span>}
                </td>
                <td className={td}>
                  <SendUnconfirmed sessionId={r.sessionId} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <Panel title="Test terminé sans adresse · personne non identifiée" empty={!noAddress.length}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={th}>Commencé</th>
              <th className={th}>Réponses confirmées</th>
              <th className={th}>Durée</th>
              <th className={th}>Dernière activité</th>
              <th className={th}>Question ouverte</th>
            </tr>
          </thead>
          <tbody>
            {noAddress.map((r) => (
              <tr key={r.sessionId} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                <td className={td}>
                  <Link href={`/test-signature/sessions/${r.sessionId}`} className="hover:underline">
                    {fmtDate(r.startedAt)}
                  </Link>
                </td>
                <td className={td}>{fmtDate(r.confirmedAt)}</td>
                <td className={cn(td, "tabular-nums")}>{fmtDuration(r.startedAt, r.confirmedAt)}</td>
                <td className={td}>{fmtDate(r.lastActivityAt)}</td>
                <td className={cn(td, "max-w-md")}>
                  {r.openAnswer ? <span className="line-clamp-2 italic">« {r.openAnswer} »</span> : <span className="text-muted-foreground">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

async function Callbacks({ from }: { from?: Date }) {
  const rows = await openCallbacks(db, from);
  return (
    <Panel title="Rappels à effectuer · les plus anciens d'abord" empty={!rows.length}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={th}>Demandé le</th>
            <th className={th}>Participant</th>
            <th className={th}>Téléphone</th>
            <th className={th}>Statut</th>
            <th className={th}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/60 last:border-0">
              <td className={td}>{fmtDate(r.requestedAt)}</td>
              <td className={td}>
                <Link href={`/test-signature/participants/${r.participantId}`} className="hover:underline">
                  {r.firstName || "—"} <span className="text-muted-foreground">· {r.email}</span>
                </Link>
              </td>
              <td className={cn(td, "whitespace-nowrap")}>
                <a href={`tel:${r.phone}`} className="hover:underline">
                  {r.phone}
                </a>
              </td>
              <td className={td}>{CALLBACK_LABEL[r.status]}</td>
              <td className={td}>
                <CallbackActions id={r.id} status={r.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

async function Calls({ from }: { from?: Date }) {
  const rows = await upcomingCalls(db, { from });
  return (
    <Panel title="Appels découverte réservés · à venir" empty={!rows.length}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={th}>Date et heure (Paris)</th>
            <th className={th}>Participant</th>
            <th className={th}>Fiche client</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/60 last:border-0">
              <td className={td}>{fmtDate(r.startsAt)}</td>
              <td className={td}>
                <Link href={`/test-signature/participants/${r.participantId}`} className="hover:underline">
                  {r.firstName} <span className="text-muted-foreground">· {r.email}</span>
                </Link>
              </td>
              <td className={td}>
                <Link href={`/contacts/${r.contactId}`} className="text-primary hover:underline">
                  Ouvrir
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

async function SearchResults({ q }: { q: string }) {
  const rows = await searchParticipants(db, q);
  return (
    <Panel title={`Résultats pour « ${q} »`} empty={!rows.length}>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={th}>Prénom</th>
            <th className={th}>Adresse e-mail</th>
            <th className={th}>Tests</th>
            <th className={th}>Dernière activité</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
              <td className={td}>
                <Link href={`/test-signature/participants/${r.id}`} className="hover:underline">
                  {r.firstName || "—"}
                </Link>
              </td>
              <td className={td}>{r.email}</td>
              <td className={td}>{r.sessions}</td>
              <td className={td}>{fmtDate(r.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
