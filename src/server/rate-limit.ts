import "server-only";
import { headers } from "next/headers";
import { and, count, eq, gte, lt } from "drizzle-orm";
import { db } from "./db";
import { attempts } from "./db/schema";

/**
 * Attempt counters for the public forms and the login, stored in the database (table `attempts`).
 * They used to live in the memory of one server process; on Vercel several short-lived instances answer in turn,
 * so each kept its own count and the limits barely applied. The database is shared by all of them.
 */

async function recent(key: string, windowMs: number) {
  const [row] = await db
    .select({ n: count() })
    .from(attempts)
    .where(and(eq(attempts.key, key), gte(attempts.at, new Date(Date.now() - windowMs))));
  return row?.n ?? 0;
}

/** Records one request and returns true when the caller has made more than `max` in the last `windowMs`. */
export async function rateLimited(key: string, max = 5, windowMs = 60_000) {
  await db.insert(attempts).values({ key });
  return (await recent(key, windowMs)) > max;
}

/**
 * Failure counters (login, second step): only failed attempts count, so a user who signs in often is never blocked.
 * `tooManyFailures` checks without recording; `recordFailure` adds one; `clearFailures` resets after a success.
 */
export async function tooManyFailures(key: string, max: number, windowMs: number) {
  return (await recent(key, windowMs)) >= max;
}

export async function recordFailure(key: string) {
  await db.insert(attempts).values({ key });
}

export async function clearFailures(key: string) {
  await db.delete(attempts).where(eq(attempts.key, key));
}

/** Cron: attempts older than a day are no longer needed by any limit (the longest window is one hour). */
export async function purgeOldAttempts(now = new Date()) {
  const rows = await db
    .delete(attempts)
    .where(lt(attempts.at, new Date(now.getTime() - 86_400_000)))
    .returning({ id: attempts.id });
  return rows.length;
}

/** Visitor IP from the proxy headers (Vercel / nginx), for rate limiting only. */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}
