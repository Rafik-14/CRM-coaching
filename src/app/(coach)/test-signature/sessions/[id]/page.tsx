import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { DIMENSION_NAMES, formatScore, LEVELS } from "@/lib/revelateur/scoring";
import { db } from "@/server/db";
import { activityLog, emailLog, revelateurDeliveries, revelateurResults, revelateurSessions } from "@/server/db/schema";
import { requireCoach } from "@/server/dal";
import { ResendReport } from "../../crm-actions";
import { configText, DELIVERY_LABEL, fmtDate, fmtDuration } from "../../labels";

export const metadata: Metadata = { title: "Passation · Le Révélateur" };

/** One passation: scores, configuration, interpretation decisions with their evidence, delivery. Coach only. */
export default function SessionPage({ params }: PageProps<"/test-signature/sessions/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[30rem] rounded-2xl" />}>
      <Session params={params} />
    </Suspense>
  );
}

const MAIL_KIND: Record<string, string> = {
  revelateur_verify: "Lien de confirmation de l’adresse",
  revelateur_report: "Rapport (PDF)",
};

const box = "rounded-xl border border-border bg-card p-5";
const lvl = (p: string) => (p === "SUFFISANT" ? "suffisant" : "nuancé");

async function Session({ params }: { params: PageProps<"/test-signature/sessions/[id]">["params"] }) {
  await requireCoach();
  const { id } = await params;
  const [s, r, d] = await Promise.all([
    db.query.revelateurSessions.findFirst({ where: eq(revelateurSessions.id, id) }),
    db.query.revelateurResults.findFirst({ where: eq(revelateurResults.sessionId, id) }),
    db.query.revelateurDeliveries.findFirst({ where: eq(revelateurDeliveries.sessionId, id) }),
  ]);
  if (!s) notFound();
  // Proof of sending: every e-mail the site sent to this address since the test started.
  const mails = d
    ? await db
        .select({ id: emailLog.id, key: emailLog.templateKey, subject: emailLog.subject, status: emailLog.status, error: emailLog.error, accepted: sql<boolean>`${emailLog.providerId} is not null`, at: emailLog.createdAt, sentAt: emailLog.sentAt })
        .from(emailLog)
        .where(and(sql`lower(${emailLog.to}) = lower(${d.email})`, gte(emailLog.createdAt, s.startedAt)))
        .orderBy(desc(emailLog.createdAt))
        .limit(20)
    : [];
  await db.insert(activityLog).values({ entity: "revelateur_session", entityId: id, action: "viewed" });
  const it = r?.interpretation;

  return (
    <>
      <PageHeader
        title={`Passation du ${fmtDate(s.confirmedAt ?? s.startedAt)}`}
        description={r ? configText(r.snapshot.configuration.code, r.snapshot.configuration.profile) : "Passation non terminée"}
      >
        <Link href={s.participantId ? `/test-signature/participants/${s.participantId}` : "/test-signature"} className="text-sm text-primary hover:underline">
          ← {s.participantId ? "Fiche participant" : "Le Révélateur"}
        </Link>
      </PageHeader>
      <div className="grid gap-5 lg:grid-cols-2">
        {r && (
          <section className={box}>
            <h2 className="text-sm font-semibold">Cartographie</h2>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {r.snapshot.dimensions.map((x) => (
                  <tr key={x.dimension} className="border-t border-border/60">
                    <td className="py-1.5">
                      {x.dimension} · {DIMENSION_NAMES[x.dimension]}
                    </td>
                    <td className="text-right font-semibold tabular-nums">{formatScore(x.score)}</td>
                    <td className="pl-3 text-muted-foreground">
                      {LEVELS[x.level]}
                      {x.heterogeneous ? " · réponses hétérogènes" : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">
              Questionnaire {r.questionnaireVersion} · calcul {r.scoringEngineVersion} · interprétation {r.interpretationEngineVersion ?? "—"}
            </p>
          </section>
        )}

        <section className={box}>
          <h2 className="text-sm font-semibold">Déroulé du test</h2>
          <dl className="mt-3 grid grid-cols-[11rem_1fr] gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">Commencé le</dt>
            <dd>{fmtDate(s.startedAt)}</dd>
            <dt className="text-muted-foreground">Réponses confirmées le</dt>
            <dd>{fmtDate(s.confirmedAt)}</dd>
            <dt className="text-muted-foreground">Durée</dt>
            <dd>{fmtDuration(s.startedAt, s.confirmedAt ?? s.lastActivityAt)}</dd>
            <dt className="text-muted-foreground">Dernière activité</dt>
            <dd>{fmtDate(s.lastActivityAt)}</dd>
            <dt className="text-muted-foreground">Question ouverte</dt>
            <dd>{s.openAnswer ? "Répondue (voir plus bas)" : "Sans réponse"}</dd>
            {!d && s.status === "complete" && (
              <>
                <dt className="text-muted-foreground">Adresse</dt>
                <dd className="text-warning">Jamais donnée : la personne est partie après avoir confirmé ses réponses.</dd>
              </>
            )}
          </dl>
        </section>

        <section className={box}>
          <h2 className="text-sm font-semibold">Rapport</h2>
          {d ? (
            <dl className="mt-3 grid grid-cols-[8rem_1fr] gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">Statut</dt>
              <dd>{DELIVERY_LABEL[d.status]}</dd>
              <dt className="text-muted-foreground">Prénom</dt>
              <dd>{d.firstName || "—"}</dd>
              <dt className="text-muted-foreground">Adresse</dt>
              <dd>{d.email}</dd>
              <dt className="text-muted-foreground">Lien de confirmation</dt>
              <dd>
                {d.verifySends ? `envoyé le ${fmtDate(d.status === "awaiting_verification" ? d.updatedAt : d.createdAt)}` : "—"}
                {d.verifySends > 1 ? ` · ${d.verifySends} envois` : ""}
              </dd>
              <dt className="text-muted-foreground">Adresse confirmée</dt>
              <dd>{d.verifiedAt ? fmtDate(d.verifiedAt) : <span className="text-warning">Non : le lien n’a pas été ouvert</span>}</dd>
              <dt className="text-muted-foreground">Envoyé le</dt>
              <dd>{fmtDate(d.sentAt)}</dd>
              <dt className="text-muted-foreground">Tentatives</dt>
              <dd>
                {d.attempts}
                {d.lastError ? <span className="text-muted-foreground"> · {d.lastError}</span> : null}
              </dd>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Aucune adresse donnée pour l’instant.</p>
          )}
          {r && (
            <div className="mt-4 grid gap-3">
              <a href={`/test-signature/sessions/${id}/rapport`} target="_blank" rel="noopener" className="text-sm text-primary hover:underline">
                Ouvrir le rapport PDF
              </a>
              {d && d.status !== "sending" && <ResendReport sessionId={id} unconfirmed={d.status === "awaiting_verification"} />}
            </div>
          )}
        </section>

        {d && (
          <section className={`${box} lg:col-span-2`}>
            <h2 className="text-sm font-semibold">Preuve d’envoi : e-mails envoyés à {d.email}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              « Accepté » = le serveur d’envoi a pris l’e-mail en charge sans erreur. Ce qui se passe ensuite (spam, filtre) dépend de la messagerie de la personne.
            </p>
            {mails.length ? (
              <table className="mt-3 w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1.5 font-medium">Date</th>
                    <th className="font-medium">E-mail</th>
                    <th className="font-medium">Résultat</th>
                  </tr>
                </thead>
                <tbody>
                  {mails.map((m) => (
                    <tr key={m.id} className="border-t border-border/60">
                      <td className="py-1.5 pr-3 whitespace-nowrap">{fmtDate(m.sentAt ?? m.at)}</td>
                      <td className="pr-3">{MAIL_KIND[m.key] ?? m.subject}</td>
                      <td>
                        {m.status === "sent" && m.accepted ? (
                          <span className="text-success">Accepté par le serveur d’envoi</span>
                        ) : m.status === "failed" ? (
                          <span className="text-destructive">Échec{m.error ? ` : ${m.error}` : ""}</span>
                        ) : (
                          <span className="text-muted-foreground">En attente</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Aucun e-mail enregistré pour cette adresse.</p>
            )}
            <Link href={`/activite?q=${encodeURIComponent(d.email)}`} className="mt-3 inline-block text-sm text-primary hover:underline">
              Toute l’activité de cette personne sur le site →
            </Link>
            {d.status === "awaiting_verification" && (
              <p className="mt-3 text-sm">
                Conclusion : le lien de confirmation a bien été envoyé, mais la personne ne l’a jamais ouvert. Le rapport part seulement après ce clic, ou si vous l’envoyez vous-même ci-dessus.
              </p>
            )}
          </section>
        )}

        {s.openAnswer && (
          <section className={`${box} lg:col-span-2`}>
            <h2 className="text-sm font-semibold">Question ouverte (contexte, jamais notée)</h2>
            <p className="mt-2 text-sm whitespace-pre-line">{s.openAnswer}</p>
          </section>
        )}

        {it && (
          <section className={`${box} lg:col-span-2`}>
            <h2 className="text-sm font-semibold">Décisions d’interprétation (interne, jamais dans le rapport)</h2>
            <p className="mt-1 text-xs text-muted-foreground">{it.meta.paramsStatus}</p>
            <ul className="mt-3 grid gap-1.5 text-sm">
              {it.resources.map((x) => (
                <li key={x.facet}>
                  Ressource {x.resourceCode.replace("RESOURCE_", "")} · {x.dimension} ({x.facet}) · {lvl(x.proofLevel)} · preuves {x.evidence.join(", ")}
                </li>
              ))}
              {it.axes.map((x) => (
                <li key={x.axisCode}>
                  Axe {x.priority === "primary" ? "prioritaire" : "complémentaire"} {x.axisCode} « {x.title} » · {lvl(x.proofLevel)} · preuves {x.evidence.join(", ")}
                </li>
              ))}
              {it.crossings.map((x) => (
                <li key={x.crossingCode}>
                  Croisement {x.crossingCode} · écart {formatScore(x.signedGap)} · {lvl(x.proofLevel)} · preuves {x.evidence.join(", ")}
                </li>
              ))}
              {!it.resources.length && !it.axes.length && !it.crossings.length && <li className="text-muted-foreground">Aucun élément retenu.</li>}
            </ul>
            {it.qualityControl.warnings.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Avertissements : {it.qualityControl.warnings.join(" · ")}</p>}
            <p className="mt-1 text-xs text-muted-foreground">{it.qualityControl.excluded.length} candidat(s) écarté(s), conservés avec leur raison pour la traçabilité.</p>
          </section>
        )}
      </div>
    </>
  );
}
