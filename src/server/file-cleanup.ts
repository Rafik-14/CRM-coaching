import { asc, eq, inArray, sql } from "drizzle-orm";
import { fileDeletions } from "@/server/db/schema";
import type { AnyDb } from "@/server/db/types";

/**
 * Stored files to delete. Written in the same transaction as the erased rows, so a file is never forgotten:
 * if the storage does not answer, the scheduled job tries again until it is gone.
 * No "server-only" import here so the tests can run it against PGlite; only server code imports it.
 */
export async function queueFileDeletions(db: Pick<AnyDb, "insert">, paths: string[]) {
  if (paths.length) await db.insert(fileDeletions).values(paths.map((storagePath) => ({ storagePath }))).onConflictDoNothing();
}

/** Deletes the queued files (those of `paths`, or the ones tried longest ago). Failures stay queued, with their error. */
export async function runFileDeletions(db: AnyDb, remove: (path: string) => Promise<void>, opts: { paths?: string[]; now?: Date } = {}) {
  const counts = { deleted: 0, failed: 0 };
  if (opts.paths && !opts.paths.length) return counts;
  const rows = await db
    .select({ path: fileDeletions.storagePath })
    .from(fileDeletions)
    .where(opts.paths ? inArray(fileDeletions.storagePath, opts.paths) : undefined)
    .orderBy(asc(fileDeletions.updatedAt))
    .limit(opts.paths ? opts.paths.length : 50);
  for (const { path } of rows) {
    try {
      await remove(path);
      await db.delete(fileDeletions).where(eq(fileDeletions.storagePath, path));
      counts.deleted++;
    } catch (e) {
      const message = e instanceof Error ? e.message : "unknown error";
      console.error("[storage] file not deleted, will retry", message);
      await db
        .update(fileDeletions)
        .set({ attempts: sql`${fileDeletions.attempts} + 1`, lastError: message.slice(0, 500), updatedAt: opts.now ?? new Date() })
        .where(eq(fileDeletions.storagePath, path));
      counts.failed++;
    }
  }
  return counts;
}
