import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createTestDb } from "./db/test-db";
import { coachingSessions, contacts, events } from "./db/schema";
import { lockAndCheckSlot } from "./slots";

describe("taking a slot", () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let sessionId: string;
  const at = (hhmm: string) => new Date(`2027-03-10T${hhmm}:00Z`);
  const free = (hhmm: string, bufferMinutes: number, excludeSessionId?: string) =>
    t.db.transaction((tx) => lockAndCheckSlot(tx, { startsAt: at(hhmm), durationMin: 20, bufferMinutes, excludeSessionId }));

  before(async () => {
    t = await createTestDb();
    const [c] = await t.db.insert(contacts).values({ firstName: "Claire" }).returning({ id: contacts.id });
    [{ id: sessionId }] = await t.db
      .insert(coachingSessions)
      .values({ contactId: c.id, startsAt: at("10:00"), durationMin: 60, type: "Séance", status: "planned" })
      .returning({ id: coachingSessions.id });
    await t.db.insert(events).values({ slug: "conf", title: "Conférence", startsAt: at("14:00"), endsAt: at("16:00"), status: "published" });
  });
  after(() => t.close());

  it("keeps the buffer before and after what is already planned", async () => {
    assert.equal(await free("09:35", 15), false, "ends 5 min before the session");
    assert.equal(await free("09:25", 15), true, "ends exactly 15 min before");
    assert.equal(await free("11:10", 15), false, "starts 10 min after");
    assert.equal(await free("11:15", 15), true);
    assert.equal(await free("13:35", 15), false, "ends 5 min before the event");
    assert.equal(await free("16:10", 15), false, "starts 10 min after the event");
  });

  it("without buffer (the coach's own scheduling): back-to-back is fine, an overlap is not", async () => {
    assert.equal(await free("09:40", 0), true);
    assert.equal(await free("11:00", 0), true);
    assert.equal(await free("10:30", 0), false);
    assert.equal(await free("15:00", 0), false);
  });

  it("a session being moved does not block itself", async () => {
    assert.equal(await free("10:30", 15, sessionId), true);
  });
});
