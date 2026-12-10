import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CalendarCheck2, Mail, PartyPopper, Search, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { db } from "@/server/db";
import { requireCoach } from "@/server/dal";
import { ACTIVITY_KINDS, siteActivity, type Activity, type ActivityKind } from "@/server/activity";
import { periodStart, PERIODS } from "../test-signature/labels";

export const metadata: Metadata = { title: "Activité du site" };

const ICON: Record<ActivityKind, LucideIcon> = { test: Sparkles, email: Mail, rdv: CalendarCheck2, evenement: PartyPopper, contact: UserRound };
const TONE: Record<string, string> = { ok: "bg-success", warn: "bg-warning", bad: "bg-destructive" };
const TONE_TEXT: Record<string, string> = { ok: "Fait", warn: "En attente de la personne", bad: "Échec" };

/** Everything people did on the site (or the site did for them), newest first; one person with ?q=<e-mail>. */
export default function ActivityPage({ searchParams }: PageProps<"/activite">) {
  return (
    <>
      <PageHeader title="Activité du site" description="Tout ce que les personnes ont fait sur le site, et chaque e-mail que le site leur a envoyé" />
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-2xl" />}>
        <Feed searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const day = (d: Date) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const time = (d: Date) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

async function Feed({ searchParams }: { searchParams: PageProps<"/activite">["searchParams"] }) {
  await requireCoach();
  const p = await searchParams;
  const q = typeof p.q === "string" ? p.q : "";
  const type = ACTIVITY_KINDS.find((k) => k.key === p.type)?.key ?? null;
  const period = PERIODS.find((x) => x.key === p.periode) ?? PERIODS[0];
  const items = await siteActivity(db, { from: periodStart(period.days), q, kind: type });

  const link = (over: Record<string, string | null>) => {
    const cur: Record<string, string | null> = { q: q || null, type, periode: period.key !== "tout" ? period.key : null, ...over };
    const u = new URLSearchParams(Object.entries(cur).filter((e): e is [string, string] => !!e[1]));
    return `?${u}`;
  };

  const days = new Map<string, Activity[]>();
  for (const a of items) {
    const k = day(a.at);
    days.set(k, [...(days.get(k) ?? []), a]);
  }
  const person = q.includes("@") ? items.find((a) => a.email?.toLowerCase() === q.toLowerCase()) : null;
  const waiting = items.filter((a) => a.tone === "warn").length;
  const failed = items.filter((a) => a.tone === "bad").length;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form className="flex items-center gap-2" action="/activite">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Prénom, nom ou e-mail" className="h-9 w-64 pl-8" />
          </div>
          {type && <input type="hidden" name="type" value={type} />}
          {period.key !== "tout" && <input type="hidden" name="periode" value={period.key} />}
          <Button size="sm" type="submit">
            Chercher
          </Button>
          {q && (
            <Link href={link({ q: null })} className="text-sm text-muted-foreground hover:text-foreground">
              Tout le monde
            </Link>
          )}
        </form>
        <nav aria-label="Période" className="flex flex-wrap gap-1.5 text-sm">
          {PERIODS.map((x) => (
            <Link
              key={x.key}
              href={link({ periode: x.key !== "tout" ? x.key : null })}
              className={cn("rounded-md border px-2.5 py-1", x.key === period.key ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground")}
            >
              {x.label}
            </Link>
          ))}
        </nav>
      </div>

      <nav aria-label="Type" className="flex flex-wrap gap-1.5 text-sm">
        {[{ key: null, label: "Tout" }, ...ACTIVITY_KINDS].map((k) => (
          <Link
            key={k.key ?? "all"}
            href={link({ type: k.key })}
            className={cn("rounded-full border px-3 py-1", k.key === type ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground")}
          >
            {k.label}
          </Link>
        ))}
      </nav>

      {person && (
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="text-base font-semibold">{person.name || person.email}</h2>
          <p className="text-sm text-muted-foreground">{person.email}</p>
          <p className="mt-2 text-sm">
            {items.length} action{items.length > 1 ? "s" : ""} enregistrée{items.length > 1 ? "s" : ""}
            {waiting ? ` · ${waiting} en attente de la personne` : ""}
            {failed ? ` · ${failed} échec${failed > 1 ? "s" : ""}` : ""}
          </p>
        </section>
      )}

      {items.length ? (
        <div className="grid gap-5">
          {[...days].map(([d, list]) => (
            <section key={d} className="rounded-xl border border-border bg-card">
              <h3 className="border-b border-border px-5 py-2.5 text-sm font-semibold first-letter:uppercase">{d}</h3>
              <ol>
                {list.map((a, i) => {
                  const Icon = ICON[a.kind];
                  return (
                    <li key={i} className="flex items-start gap-3 border-b border-border/60 px-5 py-2.5 text-sm last:border-0">
                      <span className="w-11 shrink-0 pt-0.5 text-xs text-muted-foreground tabular-nums">{time(a.at)}</span>
                      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p>
                          {a.tone && <span className={cn("mr-2 inline-block size-2 rounded-full align-middle", TONE[a.tone])} title={TONE_TEXT[a.tone]} aria-label={TONE_TEXT[a.tone]} />}
                          {a.label}
                          {a.detail && <span className="text-muted-foreground"> · {a.detail}</span>}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {a.email ? (
                            <Link href={link({ q: a.email })} className="hover:text-foreground hover:underline">
                              {a.name ? `${a.name} · ${a.email}` : a.email}
                            </Link>
                          ) : (
                            "Personne anonyme (aucune adresse donnée)"
                          )}
                        </p>
                      </div>
                      {a.href && (
                        <Link href={a.href} className="shrink-0 text-xs text-primary hover:underline">
                          Ouvrir
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Aucune activité pour ces critères.</p>
      )}
      <p className="text-xs text-muted-foreground">
        Construit à partir de ce que le site enregistre déjà pour rendre ses services. Les pages visitées et l’ouverture des e-mails ne sont pas suivies.
      </p>
    </div>
  );
}
