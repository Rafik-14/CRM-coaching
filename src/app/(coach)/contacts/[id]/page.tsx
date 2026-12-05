import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CalendarPlus, LockKeyhole, Mail, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StageBadge } from "@/components/stage-badge";
import { TaskCheckbox } from "@/components/task-checkbox";
import { Timeline } from "@/components/timeline";
import { EmptyState, IconMark } from "@/components/empty-state";
import { ScheduleSessionDialog } from "@/components/coaching/schedule-session-dialog";
import { CloseCoachingDialog } from "@/components/coaching/close-coaching-dialog";
import { CaseStudyDialog } from "@/components/coaching/case-study";
import { ReopenCoachingButton } from "@/components/coaching/reopen-coaching-button";
import { SessionCard } from "@/components/coaching/session-card";
import { GoalsPanel } from "@/components/coaching/goals-panel";
import { PackagesPanel, StartCoachingDialog } from "@/components/coaching/packages-panel";
import { recommendedOffer } from "@/lib/pipeline";
import { DISCOVERY_TYPE } from "@/lib/validations/coaching";
import { DocumentsPanel } from "@/components/coaching/documents-panel";
import { DeleteTaskButton, TaskDialog } from "@/components/coaching/task-dialog";
import { ClientBookingLink } from "@/components/coaching/client-booking-link";
import { ScheduledEmailsList, SendEmailDialog } from "@/components/coaching/send-email-dialog";
import { getPendingEmails } from "@/server/queries/scheduled-emails";
import { QuestionnairePanel } from "@/components/coaching/questionnaire-panel";
import { getContactQuestionnaire } from "@/server/questionnaire";
import { formatAnswer, type Answer } from "@/lib/questionnaire";
import { TEMPLATE_DEFS, TEMPLATE_KEYS, type TemplateKey } from "@/lib/email-templates";
import { getClientBookingLink } from "@/server/client-booking";
import { getContactEvents } from "@/server/queries/events";
import { REGISTRATION_STATUS_LABEL, type RegistrationStatus } from "@/lib/events";
import { getContact, getContactTimeline, getStages, listPartnerOptions } from "@/server/queries/contacts";
import { getBusinessSettings } from "@/server/business";
import { countryLabel, segmentLabel, subSegmentLabel } from "@/lib/jg";
import { getActivePackages, getNoteTemplates, pickTemplateId } from "@/server/queries/settings";
import { formatDate, formatDayTime, fullName, isOverdue, isUpcoming } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ContactFormDialog } from "../contact-form-dialog";
import { DeleteContactButton } from "./delete-contact-button";

const TABS = ["apercu", "seances", "objectifs", "taches", "documents", "questionnaire", "historique"] as const;
const clientStatusLabel = { active: "Actif", paused: "En pause", finished: "Terminé", stopped: "Arrêté" } as const;

export default function ContactPage({ params, searchParams }: PageProps<"/contacts/[id]">) {
  return (
    <>
      <Link
        href="/contacts"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Contacts
      </Link>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <ContactDetail params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ContactDetail({
  params,
  searchParams,
}: {
  params: PageProps<"/contacts/[id]">["params"];
  searchParams: PageProps<"/contacts/[id]">["searchParams"];
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [contact, stages, timeline, templates, packageOptions, partners, business, bookingLink, pendingEmails, intake, contactEvents] = await Promise.all([
    getContact(id),
    getStages(),
    getContactTimeline(id),
    getNoteTemplates(),
    getActivePackages(),
    listPartnerOptions(),
    getBusinessSettings(),
    getClientBookingLink(id),
    getPendingEmails(id),
    getContactQuestionnaire(id),
    getContactEvents(id),
  ]);
  if (!contact) notFound();
  const tab = TABS.find((t) => t === sp.onglet) ?? "apercu";

  const client = contact.client;
  const active = client?.status === "active";
  const upcoming = contact.sessions.filter((s) => s.status === "planned" && isUpcoming(s.startsAt)).reverse();
  const others = contact.sessions.filter((s) => !(s.status === "planned" && isUpcoming(s.startsAt)));
  const name = fullName(contact);
  const scheduleBlocked = client && !active ? "Accompagnement clôturé : reprenez-le pour planifier." : undefined;
  const openTasks = contact.tasks.filter((t) => !t.done).length;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            {client ? `Fiche client · ${clientStatusLabel[client.status]}` : "Fiche prospect"}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
            <StageBadge name={contact.stage?.name ?? null} color={contact.stage?.color ?? null} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-1.5 hover:text-foreground">
                <Mail className="size-4" /> {contact.email}
              </a>
            )}
            {contact.email && (
              <Link href={`/activite?q=${encodeURIComponent(contact.email)}`} className="text-primary hover:underline">
                Toute son activité sur le site
              </Link>
            )}
            {contact.phone && (
              <a href={`tel:${contact.phone}`} className="inline-flex items-center gap-1.5 hover:text-foreground">
                <Phone className="size-4" /> {contact.phone}
              </a>
            )}
          </div>
          <ProfileLine contact={contact} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ContactFormDialog stages={stages} partners={partners} defaultCurrency={business.currency} contact={contact} />
          <SendEmailDialog
            contactId={contact.id}
            email={contact.email}
            templates={TEMPLATE_KEYS.filter((k) => TEMPLATE_DEFS[k].manual).map((k) => ({ key: k, label: TEMPLATE_DEFS[k].label }))}
          />
          {client && (
            <CloseCoachingDialog
              contactId={contact.id}
              contactName={name}
              active={active}
              caseValues={{
                positioningStatement: client.positioningStatement,
                caseStudy: client.caseStudy,
                testimonialConsent: client.testimonialConsent,
              }}
            />
          )}
          {client && !active && <ReopenCoachingButton contactId={contact.id} />}
          <ScheduleSessionDialog
            contactId={contact.id}
            contactName={name}
            disabledReason={scheduleBlocked}
            prospect={!client}
          />
          {!client && packageOptions.length > 0 && (
            <StartCoachingDialog
              contactId={contact.id}
              currency={contact.currency}
              options={packageOptions}
              defaultPackageId={packageOptions.find((p) => p.name === recommendedOffer(contact.tags))?.id}
            />
          )}
          <DeleteContactButton id={contact.id} name={name} />
        </div>
      </div>

      {client && !active && client.closedAt && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <span className="font-medium">
            Accompagnement {clientStatusLabel[client.status].toLowerCase()} le {formatDate(client.closedAt)}
          </span>
          {client.closeReason && <span className="text-muted-foreground">· {client.closeReason}</span>}
          {client.closeNote && <span className="w-full text-muted-foreground">{client.closeNote}</span>}
        </div>
      )}

      {/* The positioning statement is the key output of the Méthode JG®: always visible at the top. */}
      {client?.positioningStatement && (
        <figure className="rounded-xl border border-border bg-card px-5 py-4">
          <figcaption className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            Formulation de positionnement
          </figcaption>
          <blockquote className="mt-2 border-l-2 border-gold pl-4 font-heading text-base font-semibold text-heading">
            « {client.positioningStatement} »
          </blockquote>
        </figure>
      )}

      <Tabs key={tab} defaultValue={tab}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="apercu">Aperçu</TabsTrigger>
          <TabsTrigger value="seances">
            {client ? "Séances & notes" : "Appels"} <Count n={contact.sessions.length} />
          </TabsTrigger>
          {client && (
            <TabsTrigger value="objectifs">
              Objectifs <Count n={client.goals.length} />
            </TabsTrigger>
          )}
          <TabsTrigger value="taches">
            Tâches <Count n={openTasks} />
          </TabsTrigger>
          {client && (
            <TabsTrigger value="documents">
              Documents <Count n={client.documents.length} />
            </TabsTrigger>
          )}
          {(client || intake.latest) && (
            <TabsTrigger value="questionnaire">
              Questionnaire {intake.answered && <span className="ml-1 size-1.5 rounded-full bg-success" aria-label="rempli" />}
            </TabsTrigger>
          )}
          <TabsTrigger value="historique">Historique</TabsTrigger>
        </TabsList>

        {/* ------------------------------------------------ Aperçu */}
        <TabsContent value="apercu" className="mt-4 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Informations</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <Info label="Source" value={contact.source} />
                <Info
                  label="Type de client"
                  value={[segmentLabel(contact.segment), subSegmentLabel(contact.subSegment)].filter(Boolean).join(" · ") || null}
                />
                {contact.organization && <Info label="Organisation" value={contact.organization} />}
                <Info label="Pays · devise" value={[countryLabel(contact.country), contact.currency].filter(Boolean).join(" · ")} />
                {contact.stake && <Info label="Enjeu" value={contact.stake} />}
                {contact.keyMomentAt && <Info label="Moment décisif" value={formatDate(contact.keyMomentAt)} />}
                <Info label="Ajouté le" value={formatDate(contact.createdAt)} />
                {client && <Info label="Client depuis" value={formatDate(client.startDate)} />}
                {client && <Info label="Objectif principal" value={client.mainGoal} />}
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Tags</dt>
                  <dd className="mt-1 flex flex-wrap gap-1">
                    {contact.tags.length
                      ? contact.tags.map((t) => (
                          <Badge key={t} variant="secondary" className="font-normal">
                            {t}
                          </Badge>
                        ))
                      : "—"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Notes</dt>
                  <dd className="mt-1 whitespace-pre-wrap">{contact.notes || "—"}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {client && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Transformation</CardTitle>
                <CardDescription>
                  Avant · Le déclic · Après · Ce qui a changé
                  {client.testimonialConsent && " · accord pour une étude de cas"}
                </CardDescription>
                <CardAction>
                  <CaseStudyDialog
                    contactId={contact.id}
                    values={{
                      positioningStatement: client.positioningStatement,
                      caseStudy: client.caseStudy,
                      testimonialConsent: client.testimonialConsent,
                    }}
                  />
                </CardAction>
              </CardHeader>
              <CardContent>
                {client.caseStudy ? (
                  <dl className="grid gap-4 text-sm sm:grid-cols-3">
                    <CaseStep label="Avant" value={client.caseStudy.before} />
                    <CaseStep label="Le déclic" value={client.caseStudy.trigger} />
                    <CaseStep label="Après" value={client.caseStudy.after} />
                    {!!client.caseStudy.changes?.length && (
                      <div className="sm:col-span-3">
                        <dt className="text-muted-foreground">Ce qui a changé</dt>
                        <dd className="mt-1 grid gap-1">
                          {client.caseStudy.changes.map((c) => (
                            <span key={c} className="flex gap-2">
                              <span aria-hidden className="mt-2 h-0.5 w-3 shrink-0 rounded-full bg-gold" />
                              {c}
                            </span>
                          ))}
                        </dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    À rédiger en fin d&apos;accompagnement : ce que le client disait avant, le déclic, ce qu&apos;il dit après.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          <div className="grid content-start gap-6 lg:col-start-3 lg:row-start-1 lg:row-span-2">
            {contact.referrals.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Contacts recommandés</CardTitle>
                  <CardDescription>
                    {contact.referrals.length} recommandé{contact.referrals.length > 1 ? "s" : ""} ·{" "}
                    {contact.referrals.filter((r) => r.stage?.isClient).length} devenu
                    {contact.referrals.filter((r) => r.stage?.isClient).length > 1 ? "s" : ""} client
                    {contact.referrals.filter((r) => r.stage?.isClient).length > 1 ? "s" : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="grid gap-2">
                    {contact.referrals.map((r) => (
                      <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
                        <Link href={`/contacts/${r.id}`} className="min-w-0 truncate font-medium hover:underline">
                          {fullName(r)}
                          {r.stake && <span className="ml-1.5 font-normal text-muted-foreground">· {r.stake}</span>}
                        </Link>
                        <StageBadge name={r.stage?.name ?? null} color={r.stage?.color ?? null} />
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
            {upcoming[0] && (
              <Card className="gap-1 py-4">
                <CardContent>
                  <p className="text-xs text-muted-foreground uppercase">Prochain rendez-vous</p>
                  <p className="mt-1 font-semibold first-letter:uppercase">{formatDayTime(upcoming[0].startsAt)}</p>
                  <p className="text-xs text-muted-foreground">
                    {upcoming[0].type} · {upcoming[0].location ?? "—"}
                  </p>
                </CardContent>
              </Card>
            )}
            {client && (
              <Card>
                <CardHeader>
                  <CardTitle>Accompagnements</CardTitle>
                </CardHeader>
                <CardContent>
                  <PackagesPanel
                    contactId={contact.id}
                    currency={contact.currency}
                    clientPackages={client.packages}
                    options={packageOptions}
                  />
                </CardContent>
              </Card>
            )}
            {contactEvents.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Événements</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="grid gap-2 text-sm">
                    {contactEvents.map(({ registration: r, event: e }) => (
                      <li key={r.id}>
                        <Link href={`/mes-evenements/${e.id}`} className="flex items-center justify-between gap-2 hover:underline">
                          <span className="min-w-0 truncate font-medium">{e.title}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {formatDate(e.startsAt)} ·{" "}
                            {r.attended ? "présent" : REGISTRATION_STATUS_LABEL[r.status as RegistrationStatus]?.toLowerCase() ?? r.status}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
            {pendingEmails.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>E-mails automatiques prévus</CardTitle>
                  <CardDescription>
                    {contact.emailOptOut ? "Ne reçoit plus les e-mails facultatifs" : "Annulez-en un s’il ne convient plus"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScheduledEmailsList
                    items={pendingEmails.map((m) => ({
                      id: m.id,
                      label: TEMPLATE_DEFS[m.templateKey as TemplateKey]?.label ?? m.templateKey,
                      when: m.due ? "Dans quelques minutes" : formatDayTime(m.sendAt),
                    }))}
                  />
                </CardContent>
              </Card>
            )}
            {active && (
              <Card>
                <CardHeader>
                  <CardTitle>Réservation en ligne</CardTitle>
                  <CardDescription>Lien personnel pour réserver ses séances</CardDescription>
                </CardHeader>
                <CardContent>
                  <ClientBookingLink
                    contactId={contact.id}
                    firstName={contact.firstName}
                    hasEmail={!!contact.email}
                    link={bookingLink && { url: bookingLink.url, lastUsedLabel: bookingLink.lastUsedAt ? formatDayTime(bookingLink.lastUsedAt) : null }}
                  />
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* ------------------------------------------------ Séances */}
        <TabsContent value="seances" className="mt-4 grid gap-4">
          {(active || !client) && upcoming.length === 0 && (
            <Card>
              <CardContent>
                <EmptyState
                  icon={CalendarPlus}
                  layout="horizontal"
                  title={client ? "Aucune séance prévue" : "Aucun échange prévu"}
                  description={
                    client
                      ? `Planifiez la prochaine séance avec ${contact.firstName} pour garder le rythme.`
                      : `Proposez un échange stratégique (20 min, sans engagement) à ${contact.firstName}.`
                  }
                  action={<ScheduleSessionDialog contactId={contact.id} contactName={name} prospect={!client} />}
                  className="py-2"
                />
              </CardContent>
            </Card>
          )}
          {contact.sessions.length > 0 && (
            <div className="flex items-center gap-4 rounded-2xl border border-border bg-muted/40 px-4 py-3">
              <IconMark icon={LockKeyhole} size="sm" />
              <p className="text-sm">
                <span className="font-medium">Vos notes de séance sont privées.</span>{" "}
                <span className="text-muted-foreground">Elles ne sont visibles que par vous, jamais par le client.</span>
              </p>
            </div>
          )}
          {/* One keyed list (titles + cards) so a card keeps its state when it moves between sections,
              e.g. "Marquer effectuée" then opening the note dialog. */}
          {[
            ...(upcoming.length ? [{ key: "h-up", title: "À venir" }] : []),
            ...upcoming.map((s) => ({ key: s.id, session: s, upcoming: true })),
            ...(others.length ? [{ key: "h-past", title: "Historique" }] : []),
            ...others.map((s) => ({ key: s.id, session: s, upcoming: false })),
          ].map((item) =>
            "title" in item ? (
              <SectionTitle key={item.key}>{item.title}</SectionTitle>
            ) : (
              <SessionCard
                key={item.key}
                session={item.session}
                templates={templates}
                templateId={pickTemplateId(item.session, templates, client?.packages ?? [])}
                upcoming={item.upcoming}
                recommend={
                  !client && item.session.type === DISCOVERY_TYPE
                    ? { contactId: contact.id, options: packageOptions.map((p) => ({ id: p.id, name: p.name })) }
                    : undefined
                }
              />
            ),
          )}
        </TabsContent>

        {/* ------------------------------------------------ Objectifs */}
        {client && (
          <TabsContent value="objectifs" className="mt-4">
            <GoalsPanel contactId={contact.id} goals={client.goals} />
          </TabsContent>
        )}

        {/* ------------------------------------------------ Tâches */}
        <TabsContent value="taches" className="mt-4 grid gap-4">
          <div className="flex justify-end">
            <TaskDialog fixedContactId={contact.id} />
          </div>
          <Card className="py-2">
            <CardContent className="px-4">
              {contact.tasks.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Aucune tâche pour ce contact.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {contact.tasks.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 py-2.5">
                      <TaskCheckbox id={t.id} done={t.done} />
                      <span className={cn("flex-1 text-sm", t.done && "text-muted-foreground line-through")}>
                        {t.title}
                      </span>
                      <span
                        className={cn(
                          "text-xs",
                          isOverdue(t.dueAt, t.done) ? "font-medium text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {formatDate(t.dueAt)}
                      </span>
                      <TaskDialog task={t} fixedContactId={contact.id} />
                      <DeleteTaskButton id={t.id} title={t.title} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ------------------------------------------------ Documents */}
        {client && (
          <TabsContent value="documents" className="mt-4">
            <DocumentsPanel
              contactId={contact.id}
              documents={client.documents}
              sessions={contact.sessions
                .filter((s) => s.status !== "cancelled")
                .map((s) => ({ id: s.id, label: `${s.type} · ${formatDayTime(s.startsAt)}`, startsAt: s.startsAt.toISOString() }))}
            />
          </TabsContent>
        )}

        {/* ------------------------------------------------ Historique */}
        {(client || intake.latest) && (
          <TabsContent value="questionnaire" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Questionnaire de départ</CardTitle>
                <CardDescription>Ce que {contact.firstName} a partagé avant de commencer</CardDescription>
              </CardHeader>
              <CardContent>
                <QuestionnairePanel
                  contactId={contact.id}
                  hasEmail={!!contact.email}
                  status={
                    intake.answered
                      ? `Rempli le ${formatDayTime(intake.answered.submittedAt!)}`
                      : intake.latest
                        ? `Lien créé le ${formatDayTime(intake.latest.sentAt)} · pas encore rempli`
                        : null
                  }
                  answers={intake.answered?.answers?.map((a) => ({ label: a.label, value: formatAnswer(a as Answer) })) ?? null}
                />
              </CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="historique" className="mt-4">
          <Card>
            <CardContent>
              <Timeline events={timeline} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Count({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="ml-1.5 rounded-full bg-muted px-1.5 text-[11px] text-muted-foreground tabular-nums">{n}</span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{children}</h3>;
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1">{value || "—"}</dd>
    </div>
  );
}

/** JG® profile under the name: type of client, organisation, stake, decisive moment, referrer. */
function ProfileLine({
  contact,
}: {
  contact: {
    segment: string | null;
    subSegment: string | null;
    organization: string | null;
    stake: string | null;
    keyMomentAt: Date | null;
    referredBy: { id: string; firstName: string; lastName: string; organization: string | null } | null;
  };
}) {
  const items: React.ReactNode[] = [];
  const segment = subSegmentLabel(contact.subSegment) ?? segmentLabel(contact.segment);
  if (segment) items.push(<span key="seg">{segment}</span>);
  if (contact.organization) items.push(<span key="org">{contact.organization}</span>);
  if (contact.stake) {
    items.push(
      <span key="stake" className="font-medium text-foreground">
        Enjeu : {contact.stake}
        {contact.keyMomentAt && <> · le {formatDate(contact.keyMomentAt)}</>}
      </span>,
    );
  }
  if (contact.referredBy) {
    items.push(
      <span key="ref">
        Recommandé par{" "}
        <Link href={`/contacts/${contact.referredBy.id}`} className="underline-offset-2 hover:underline">
          {contact.referredBy.organization ?? fullName(contact.referredBy)}
        </Link>
      </span>,
    );
  }
  if (!items.length) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-2">
          {i > 0 && <span aria-hidden className="size-1 rounded-full bg-gold" />}
          {item}
        </span>
      ))}
    </p>
  );
}

function CaseStep({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap">{value || "—"}</dd>
    </div>
  );
}
