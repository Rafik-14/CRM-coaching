"use server";

import { refresh } from "next/cache";

import { onDiscoveryBooked } from "@/server/revelateur/crm";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { activityLog, availabilityExceptions, coachingSessions, settings, tasks } from "@/server/db/schema";
import { requireCoach } from "@/server/dal";
import { advanceProspectAfterEchange } from "@/server/pipeline-automation";
import { clientIp, rateLimited } from "@/server/rate-limit";
import { findOrCreateSiteContact } from "@/server/site-leads";
import { BOOKING_SETTINGS_KEY, bookingToken, getAvailability, lockAndCheckSlot } from "@/server/booking";
import { bookingSettingsSchema, exceptionFormSchema, zonedTimeToUtc } from "@/lib/booking";
import { bookingFormSchema, formValues, type SiteFormState } from "@/lib/validations/site";
import { DISCOVERY_TYPE } from "@/lib/validations/coaching";
import { APP_TIME_ZONE, formatDayTime } from "@/lib/format";
import { sendEmail } from "@/server/email/send";
import { appUrl } from "@/server/email/config";
import { getTemplate } from "@/server/email/templates";
import { manageToken } from "@/server/access-tokens";
import { bookingConfirmation, coachNewBooking, coachNotificationAddress } from "@/server/email/messages";
import type { ActionState } from "./coaching";

/**
 * Public booking of the « Échange stratégique » (/reserver). The slot is re-checked on the server:
 * it must still be in the computed availability, and nothing may have been booked on it meanwhile.
 */
export async function bookEchange(_prev: SiteFormState, formData: FormData): Promise<SiteFormState> {
  const values = formValues(formData);
  if (await rateLimited(`booking:${await clientIp()}`, 5, 10 * 60_000)) {
    return { error: "Trop de réservations en peu de temps. Merci de réessayer un peu plus tard.", values };
  }
  const parsed = bookingFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  const v = parsed.data;
  if (v.website) return { error: "Ce créneau n’est plus disponible.", values };

  const { config, days } = await getAvailability();
  const startsAt = new Date(v.slot);
  if (!days.some((d) => d.slots.includes(startsAt.toISOString()))) {
    return { error: "Ce créneau vient d’être pris ou n’est plus disponible. Merci d’en choisir un autre.", values };
  }

  const extra = [v.stake && `Enjeu : ${v.stake}.`, v.stakeDetail && `Précision : ${v.stakeDetail}`, v.message && `Sa situation : ${v.message}`]
    .filter(Boolean)
    .join("\n");

  // The contact is created with the booking: nothing is kept about the visitor when the slot has just been taken.
  const booked = await db.transaction(async (tx) => {
    const free = await lockAndCheckSlot(tx, { startsAt, durationMin: config.slotMinutes, bufferMinutes: config.bufferMinutes });
    if (!free) return null;
    const { contactId } = await findOrCreateSiteContact(
      {
        firstName: v.firstName,
        lastName: v.lastName,
        email: v.email,
        phone: v.phone,
        segment: v.segment,
        subSegment: v.segment === "particulier" ? v.subSegment : null,
        stake: v.stake,
        cta: v.source ? `Réservation (${v.source})` : "Réservation",
      },
      [`Échange stratégique réservé en ligne pour le ${formatDayTime(startsAt)}.`, extra].filter(Boolean).join("\n"),
      tx,
    );
    const [session] = await tx
      .insert(coachingSessions)
      .values({
        contactId,
        startsAt,
        durationMin: config.slotMinutes,
        type: DISCOVERY_TYPE,
        status: "planned",
        bookedVia: "online",
        location: config.location,
        agenda: ["Réservé en ligne depuis le site.", extra].filter(Boolean).join("\n"),
      })
      .returning({ id: coachingSessions.id });
    return { sessionId: session.id, contactId };
  });
  if (!booked) {
    return { error: "Ce créneau vient d’être pris. Merci d’en choisir un autre.", values };
  }

  const { sessionId, contactId } = booked;

  await advanceProspectAfterEchange(contactId, null, "scheduled");
  await db.insert(tasks).values({
    title: `Préparer l’échange stratégique avec ${v.firstName} (réservé en ligne)`,
    dueAt: startsAt,
    contactId,
  });
  await db.insert(activityLog).values({ entity: "contact", entityId: contactId, action: "echange_booked_online" });
  // Le Révélateur (annexe 07 §5): a participant booking a call closes their open callback requests.
  await onDiscoveryBooked(db, v.email, sessionId).catch(() => {});

  // E-mails after the response: the visitor never waits for the mail server.
  const token = bookingToken(sessionId);
  const manage = await manageToken(db, sessionId, startsAt);
  after(async () => {
    const tpl = await getTemplate("booking_confirmation");
    if (tpl.enabled) {
      const confirmation = bookingConfirmation(
        {
          sessionId,
          firstName: v.firstName,
          startsAt,
          durationMin: config.slotMinutes,
          location: config.location,
          manageUrl: `${appUrl()}/rdv/${manage}`,
          cancellationHours: config.cancellationHours,
        },
        tpl.text,
      );
      await sendEmail({ ...confirmation, to: v.email, contactId, templateKey: "booking_confirmation" });
    }
    const coach = await coachNotificationAddress();
    if (coach) {
      const notice = coachNewBooking({
        contactId,
        name: `${v.firstName} ${v.lastName}`.trim(),
        email: v.email,
        phone: v.phone,
        segment: v.segment,
        stake: v.stake,
        stakeDetail: v.stakeDetail,
        message: v.message,
        startsAt,
        durationMin: config.slotMinutes,
        source: v.source ?? null,
      });
      await sendEmail({ ...notice, to: coach, contactId, templateKey: "coach_new_booking", replyTo: v.email });
    }
  });

  redirect(`/reserver/confirmation?r=${token}`);
}

// ------------------------------------------------------------------ CRM › Paramètres

export async function saveBookingSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireCoach();
  const parsed = bookingSettingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  }
  await db
    .insert(settings)
    .values({ key: BOOKING_SETTINGS_KEY, value: parsed.data })
    .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value` } });
  refresh();
  return { ok: true };
}

/** Days off / blocked hours or extra opening hours, added whenever plans change. */
export async function addAvailabilityException(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireCoach();
  const parsed = exceptionFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  }
  const v = parsed.data;
  await db.insert(availabilityExceptions).values(v);
  await db.insert(activityLog).values({ actorId: user.id, entity: "settings", entityId: "booking", action: `availability_${v.kind}_added` });
  refresh();

  if (v.kind === "extra") return { ok: true, message: "Horaires ajoutés : ils sont proposés sur le site." };
  // Sessions already planned in that period stay as they are: tell the coach so he can move them.
  const conflicts = await plannedSessionsDuring(v);
  return {
    ok: true,
    message: conflicts
      ? `Absence enregistrée. Attention : ${conflicts} séance${conflicts > 1 ? "s" : ""} déjà prévue${conflicts > 1 ? "s" : ""} pendant cette période (à déplacer depuis le calendrier).`
      : "Absence enregistrée : plus aucun créneau proposé pendant cette période.",
  };
}

export async function deleteAvailabilityException(id: string): Promise<ActionState> {
  await requireCoach();
  await db.delete(availabilityExceptions).where(eq(availabilityExceptions.id, z.uuid().parse(id)));
  refresh();
  return { ok: true };
}

/** Planned sessions overlapping a blocked period (every day from startsOn to endsOn, whole day or the hours). */
async function plannedSessionsDuring(v: { startsOn: string; endsOn: string; startTime: string | null; endTime: string | null }) {
  const [y1, m1, d1] = v.startsOn.split("-").map(Number);
  const [y2, m2, d2] = v.endsOn.split("-").map(Number);
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const windows: { start: number; end: number }[] = [];
  for (let day = new Date(Date.UTC(y1, m1 - 1, d1)); day <= new Date(Date.UTC(y2, m2 - 1, d2)); day = new Date(day.getTime() + 86_400_000)) {
    const [y, m, d] = [day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate()];
    windows.push({
      start: zonedTimeToUtc(y, m, d, v.startTime ? minutes(v.startTime) : 0, APP_TIME_ZONE).getTime(),
      end: zonedTimeToUtc(y, m, d, v.endTime ? minutes(v.endTime) : 24 * 60, APP_TIME_ZONE).getTime(),
    });
  }
  const sessions = await db
    .select({ startsAt: coachingSessions.startsAt, durationMin: coachingSessions.durationMin })
    .from(coachingSessions)
    .where(
      and(
        eq(coachingSessions.status, "planned"),
        gte(coachingSessions.startsAt, new Date(windows[0].start - 24 * 3_600_000)),
        lt(coachingSessions.startsAt, new Date(windows[windows.length - 1].end)),
      ),
    );
  return sessions.filter((s) => {
    const start = s.startsAt.getTime();
    const end = start + s.durationMin * 60_000;
    return windows.some((w) => start < w.end && end > w.start);
  }).length;
}
