import { sql } from "drizzle-orm";
import type { db as Db } from "@/server/db";

/**
 * Everything people did on the site, or that the site did for them, in one list (CRM › Clients › Activité du site).
 * Built only from what the site already records to deliver its services (tests, addresses, e-mails, bookings,
 * registrations, forms, personal links). No page views, no e-mail opens: that would need consent (cookie banner,
 * privacy policy) and is not collected.
 */
export type ActivityKind = "test" | "email" | "rdv" | "evenement" | "contact";
export type Activity = {
  at: Date;
  kind: ActivityKind;
  label: string;
  detail: string | null;
  /** ok = done · warn = waiting on the person · bad = failure */
  tone: "ok" | "warn" | "bad" | null;
  name: string | null;
  email: string | null;
  href: string | null;
};

export const ACTIVITY_KINDS: { key: ActivityKind; label: string }[] = [
  { key: "test", label: "Révélateur" },
  { key: "email", label: "E-mails" },
  { key: "rdv", label: "Rendez-vous" },
  { key: "evenement", label: "Événements" },
  { key: "contact", label: "Formulaires et liens" },
];

const MAIL_LABEL: Record<string, string> = {
  revelateur_verify: "Lien de confirmation de l’adresse (Révélateur)",
  revelateur_report: "Rapport du Révélateur (PDF)",
  booking_confirmation: "Confirmation de rendez-vous",
  contact_ack: "Accusé de réception du message",
};

const ACTION_LABEL: Record<string, string> = {
  created_from_site: "Message envoyé via le formulaire de contact",
  echange_booked_online: "Échange stratégique réservé en ligne",
  session_booked_online: "Séance réservée en ligne",
  booking_moved_online: "Rendez-vous déplacé en ligne",
  booking_cancelled_online: "Rendez-vous annulé en ligne",
  created_from_revelateur_callback: "Fiche créée après une demande de rappel",
};
const ACTION_KIND: Record<string, ActivityKind> = {
  created_from_site: "contact",
  echange_booked_online: "rdv",
  session_booked_online: "rdv",
  booking_moved_online: "rdv",
  booking_cancelled_online: "rdv",
  created_from_revelateur_callback: "test",
};

const LINK_LABEL: Record<string, string> = {
  manage: "A ouvert son lien « gérer mon rendez-vous »",
  client_booking: "A ouvert son lien de réservation",
  questionnaire: "A ouvert le lien du questionnaire",
  event_registration: "A ouvert le lien de son inscription",
  unsubscribe: "A ouvert le lien de désinscription",
};

type Row = { at: Date | string; kind: string; code: string; detail: string | null; tone: string | null; name: string | null; email: string | null; href: string | null };

export async function siteActivity(db: typeof Db, opts: { from?: Date; q?: string; kind?: ActivityKind | null; limit?: number } = {}): Promise<Activity[]> {
  const from = opts.from ?? new Date(0);
  const limit = opts.limit ?? 400;
  const q = opts.q?.trim().toLowerCase() ?? "";
  const like = `%${q}%`;
  const actions = Object.keys(ACTION_LABEL);

  const rows = await db.execute<Row>(sql`
    with a as (
      -- Révélateur: test started / finished / abandoned (anonymous until an address is given)
      select s.started_at as at, 'test' as kind, 'test_started' as code, null::text as detail, null::text as tone,
             d.first_name as name, d.email, '/test-signature/sessions/' || s.id as href
        from revelateur_sessions s left join revelateur_deliveries d on d.session_id = s.id
      union all
      select s.confirmed_at, 'test', 'test_done', case when s.open_answer is not null then 'avec réponse à la question ouverte' end, 'ok',
             d.first_name, d.email, '/test-signature/sessions/' || s.id
        from revelateur_sessions s left join revelateur_deliveries d on d.session_id = s.id where s.confirmed_at is not null
      union all
      select s.last_activity_at, 'test', 'test_no_address', null, 'warn', null, null, '/test-signature/sessions/' || s.id
        from revelateur_sessions s left join revelateur_deliveries d on d.session_id = s.id
       where s.status = 'complete' and d.id is null and s.last_activity_at < now() - interval '30 minutes'
      union all
      select s.last_activity_at, 'test', 'test_abandoned',
             case s.step::text when 'question' then 'arrêté à la question ' || (s.question_index + 1) || ' sur 30'
                               when 'welcome' then 'arrêté sur la page d’accueil'
                               when 'open' then 'arrêté sur la question ouverte'
                               else 'arrêté au récapitulatif' end, 'warn', null, null, '/test-signature/sessions/' || s.id
        from revelateur_sessions s where s.status = 'in_progress' and s.last_activity_at < now() - interval '2 hours'
      -- Révélateur: address, confirmation click, report
      union all
      select d.created_at, 'test', 'address_given', null, null, d.first_name, d.email, '/test-signature/sessions/' || d.session_id from revelateur_deliveries d
      union all
      select d.verified_at, 'test', 'address_confirmed', null, 'ok', d.first_name, d.email, '/test-signature/sessions/' || d.session_id
        from revelateur_deliveries d where d.verified_at is not null
      union all
      select d.created_at + interval '1 second', 'test', 'address_never_confirmed', 'le lien de confirmation n’a jamais été ouvert', 'warn', d.first_name, d.email, '/test-signature/sessions/' || d.session_id
        from revelateur_deliveries d where d.status = 'awaiting_verification' and d.created_at < now() - interval '1 hour'
      union all
      select d.updated_at, 'test', 'report_failed', d.last_error, 'bad', d.first_name, d.email, '/test-signature/sessions/' || d.session_id
        from revelateur_deliveries d where d.status = 'failed'
      union all
      select c.requested_at, 'test', 'callback', c.status::text, null, p.first_name, p.email, '/test-signature/participants/' || p.id
        from revelateur_callbacks c join revelateur_participants p on p.id = c.participant_id
      -- Every e-mail sent to a person (not the coach's own notifications, not test sends)
      union all
      select coalesce(e.sent_at, e.created_at), 'email', e.template_key, e.subject,
             case when e.status = 'failed' then 'bad' when e.status = 'sent' and e.provider_id is not null then 'ok' end,
             coalesce(nullif(trim(ct.first_name || ' ' || ct.last_name), ''), p.first_name), e."to",
             case when ct.id is not null then '/contacts/' || ct.id when p.id is not null then '/test-signature/participants/' || p.id end
        from email_log e
        left join contacts ct on ct.id = e.contact_id
        left join revelateur_participants p on ct.id is null and lower(p.email) = lower(e."to")
       where e.template_key not like 'coach_%' and e.template_key <> 'test'
      -- Online actions recorded on the contact
      union all
      select l.created_at, 'action', l.action, null, null, nullif(trim(ct.first_name || ' ' || ct.last_name), ''), ct.email, '/contacts/' || ct.id
        from activity_log l join contacts ct on ct.id::text = l.entity_id
       where l.entity = 'contact' and l.action in (${sql.join(actions.map((x) => sql`${x}`), sql`, `)})
      -- Events
      union all
      select r.created_at, 'evenement', 'event_registered', ev.title || case when r.seats > 1 then ' · ' || r.seats || ' places' else '' end,
             case when r.status = 'waitlist' then 'warn' end,
             nullif(trim(r.first_name || ' ' || r.last_name), ''), r.email, '/mes-evenements/' || ev.id
        from event_registrations r join events ev on ev.id = r.event_id
      union all
      select r.cancelled_at, 'evenement', 'event_cancelled', ev.title, 'warn', nullif(trim(r.first_name || ' ' || r.last_name), ''), r.email, '/mes-evenements/' || ev.id
        from event_registrations r join events ev on ev.id = r.event_id where r.cancelled_at is not null
      -- Questionnaire sent by link
      union all
      select i.submitted_at, 'contact', 'questionnaire_submitted', null, 'ok', nullif(trim(ct.first_name || ' ' || ct.last_name), ''), ct.email, '/contacts/' || ct.id
        from intake_responses i join contacts ct on ct.id = i.contact_id where i.submitted_at is not null
      -- Personal links (last time each one was opened)
      union all
      select t.last_used_at, 'contact', 'link_' || t.purpose, null, null, nullif(trim(ct.first_name || ' ' || ct.last_name), ''), ct.email, '/contacts/' || ct.id
        from access_tokens t join contacts ct on ct.id = t.contact_id where t.last_used_at is not null and t.purpose <> 'calendar_feed'
    )
    select * from a
     where at >= ${from.toISOString()}::timestamptz
       and (${q}::text = '' or lower(coalesce(email, '')) like ${like} or lower(coalesce(name, '')) like ${like})
     order by at desc
     limit ${limit}`);

  return rows
    .map((r): Activity => {
      const kind: ActivityKind = r.kind === "action" ? (ACTION_KIND[r.code] ?? "contact") : (r.kind as ActivityKind);
      return {
        at: new Date(r.at),
        kind,
        label: labelOf(r),
        detail: r.kind === "email" ? (MAIL_LABEL[r.code] ? null : r.detail) : r.code === "callback" ? (CALLBACK_STATUS[r.detail ?? ""] ?? r.detail) : r.detail,
        tone: (r.tone as Activity["tone"]) ?? null,
        name: r.name,
        email: r.email,
        href: r.href,
      };
    })
    .filter((a) => !opts.kind || a.kind === opts.kind);
}

const CALLBACK_STATUS: Record<string, string> = {
  pending: "rappel en attente",
  in_progress: "rappel en cours",
  completed: "rappel effectué",
  converted: "devenu un appel découverte",
  cancelled: "demande annulée",
};

const TEST_LABEL: Record<string, string> = {
  test_started: "A commencé le test",
  test_done: "A terminé le test (réponses confirmées)",
  test_no_address: "Test terminé, parti sans laisser d’adresse",
  test_abandoned: "Test abandonné",
  address_given: "A donné son adresse pour recevoir le rapport",
  address_confirmed: "A confirmé son adresse (lien cliqué)",
  address_never_confirmed: "Adresse jamais confirmée",
  report_failed: "Échec d’envoi du rapport",
  callback: "A demandé à être rappelé",
  event_registered: "Inscription à un événement",
  event_cancelled: "Inscription annulée",
  questionnaire_submitted: "A rempli le questionnaire",
};

function labelOf(r: Row): string {
  if (r.kind === "email") return `E-mail envoyé : ${MAIL_LABEL[r.code] ?? r.detail ?? r.code}`;
  if (r.kind === "action") return ACTION_LABEL[r.code] ?? r.code;
  if (r.code.startsWith("link_")) return LINK_LABEL[r.code.slice(5)] ?? "A ouvert un lien personnel";
  return TEST_LABEL[r.code] ?? r.code;
}
