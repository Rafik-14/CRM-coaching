import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { auth } from "@/server/auth";
import { db } from "@/server/db";

/**
 * Wakes the server and the database while the coach is still typing (called by the login form on display).
 * After a quiet period both are asleep, and the first request pays for it: that used to be the login itself.
 * Public, returns nothing and reads no data.
 */
export async function GET() {
  await connection();
  try {
    await Promise.all([auth.$context, db.execute(sql`select 1`)]);
  } catch {
    // Only a head start: the login reports real problems itself.
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
