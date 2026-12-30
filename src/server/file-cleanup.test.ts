import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createTestDb } from "./db/test-db";
import { fileDeletions } from "./db/schema";
import { queueFileDeletions, runFileDeletions } from "./file-cleanup";

describe("deleting stored files", () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  before(async () => {
    t = await createTestDb();
  });
  after(() => t.close());

  it("a file the storage refuses to delete stays queued until it is gone", async () => {
    await queueFileDeletions(t.db, ["a.pdf", "b.pdf"]);
    await queueFileDeletions(t.db, ["a.pdf"]); // already queued
    const gone: string[] = [];
    const flaky = async (p: string) => {
      if (p === "b.pdf") throw new Error("storage down");
      gone.push(p);
    };
    assert.deepEqual(await runFileDeletions(t.db, flaky, { paths: ["a.pdf", "b.pdf"] }), { deleted: 1, failed: 1 });
    const [left] = await t.db.select().from(fileDeletions);
    assert.equal(left.storagePath, "b.pdf");
    assert.equal(left.attempts, 1);
    assert.equal(left.lastError, "storage down");

    assert.deepEqual(await runFileDeletions(t.db, async (p) => void gone.push(p)), { deleted: 1, failed: 0 });
    assert.deepEqual(gone, ["a.pdf", "b.pdf"]);
    assert.equal((await t.db.select().from(fileDeletions)).length, 0);
  });

  it("an empty list deletes nothing, even with files queued", async () => {
    await queueFileDeletions(t.db, ["c.pdf"]);
    assert.deepEqual(await runFileDeletions(t.db, async () => {}, { paths: [] }), { deleted: 0, failed: 0 });
    assert.equal((await t.db.select().from(fileDeletions)).length, 1);
  });
});
