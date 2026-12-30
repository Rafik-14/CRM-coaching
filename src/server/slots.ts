import { and, eq, gte, lte, ne, sql } from "drizzle-orm";
import type { Interval } from "@/lib/booking";
import { coachingSessions, events } from "@/server/db/schema";
import type { AnyDb } from "@/server/db/types";

/**
 * When the coach is busy, and taking a slot safely.
 * No "server-only" import here so the tests can run it against PGlite; only server code imports it.
 */

/** Planned sessions (any type) that overlap the booking window: the coach is not free then. */
export async function getBusyIntervals(
  from: Date,
  to: Date,
  executor: Pick<AnyDb, "select">,
  /** The session being moved does not block its own new slot. */
  excludeSessionId?: string,
): Promise<Interval[]> {
  const rows = await executor
    .select({ startsAt: coachingSessions.startsAt, durationMin: coachingSessions.durationMin })
    .from(coachingSessions)
    .where(
      and(
        eq(coachingSessions.status, "planned"),
        // Sessions last at most a few hours: start a day earlier to catch the ones running into the window.
        gte(coachingSessions.startsAt, new Date(from.getTime() - 24 * 3_600_000)),
        lte(coachingSessions.startsAt, to),
        excludeSessionId ? ne(coachingSessions.id, excludeSessionId) : undefined,
      ),
    );
  // Published conferences & workshops block the coach's time too.
  const busyEvents = await executor
    .select({ startsAt: events.startsAt, endsAt: events.endsAt })
    .from(events)
    .where(and(eq(events.status, "published"), eq(events.manualHistory, false), lte(events.startsAt, to), gte(events.endsAt, from)));
  return [
    ...rows.map((r) => ({ start: r.startsAt, end: new Date(r.startsAt.getTime() + r.durationMin * 60_000) })),
    ...busyEvents.map((e) => ({ start: e.startsAt, end: e.endsAt })),
  ];
}

/** Any number; only used to serialise bookings so two visitors never get the same slot. */
const BOOKING_LOCK = 20_260_314;

/** Shown to the coach when the time he picks is not free. */
export const SLOT_TAKEN = "Ce créneau chevauche une autre séance ou un événement de l’agenda.";

/**
 * Inside a transaction: waits for other bookings in progress, then says whether the slot is still free
 * (no planned session or published event within the buffer). Insert / update in the same transaction right after.
 * The coach's own scheduling uses a buffer of 0: back-to-back sessions are his choice, overlaps are not.
 */
export async function lockAndCheckSlot(
  tx: Pick<AnyDb, "select" | "execute">,
  slot: { startsAt: Date; durationMin: number; bufferMinutes: number; excludeSessionId?: string },
) {
  await tx.execute(sql`select pg_advisory_xact_lock(${BOOKING_LOCK})`);
  const end = new Date(slot.startsAt.getTime() + slot.durationMin * 60_000);
  const buffer = slot.bufferMinutes * 60_000;
  // Look one buffer further on both sides: something starting just after the slot is too close as well.
  const busy = await getBusyIntervals(new Date(slot.startsAt.getTime() - buffer), new Date(end.getTime() + buffer), tx, slot.excludeSessionId);
  return !busy.some((b) => slot.startsAt.getTime() < b.end.getTime() + buffer && end.getTime() > b.start.getTime() - buffer);
}
