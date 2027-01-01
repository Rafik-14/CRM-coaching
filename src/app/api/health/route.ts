import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/server/db";

/** Is the app up, with its database? For Docker's health check and the outside monitor. Public: gives no detail. */
export async function GET() {
  await connection();
  let ok = true;
  try {
    await db.execute(sql`select 1`);
  } catch (e) {
    ok = false;
    console.error("[health] database not reachable", e instanceof Error ? e.message : e);
  }
  return Response.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
