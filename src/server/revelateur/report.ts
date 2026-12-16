import "server-only";
import { eq } from "drizzle-orm";
import type { RawAnswers } from "@/lib/revelateur/scoring";
import { db } from "@/server/db";
import { revelateurAnswers, revelateurDeliveries, revelateurResults, revelateurSessions } from "@/server/db/schema";
import { reportV4Enabled } from "./flag";
import { interpret } from "./interpretation";
import { OWNERSHIP_NOTICE } from "./questionnaire";
import { renderSelectedReport } from "./report-v4/select";

/**
 * The personalised PDF report (annexe 05), built from the frozen result snapshot and the stored
 * interpretation only: nothing is recalculated, so a re-send gives the same report (v2.0 §4). It is not
 * stored; it is rebuilt identically when (re)sent. If the editorial control fails, nothing is sent
 * (v2.0 §2 step 8: « en cas d'anomalie, bloquer l'envoi automatique »).
 */
export async function buildReportPdf(sessionId: string): Promise<Buffer | null> {
  const [result, session, delivery] = await Promise.all([
    db.query.revelateurResults.findFirst({ where: eq(revelateurResults.sessionId, sessionId) }),
    db.query.revelateurSessions.findFirst({ where: eq(revelateurSessions.id, sessionId) }),
    db.query.revelateurDeliveries.findFirst({ where: eq(revelateurDeliveries.sessionId, sessionId) }),
  ]);
  if (!result || !session || session.status !== "complete") return null;

  // The stored answers: needed by the V4 report (traceability) and, for passations confirmed before the
  // engine existed, to interpret them once (deterministic). Not read otherwise (switch off = today's path).
  const useV4 = reportV4Enabled();
  let answers = {} as RawAnswers;
  if (useV4 || !result.interpretation) {
    const rows = await db.select().from(revelateurAnswers).where(eq(revelateurAnswers.sessionId, sessionId));
    answers = Object.fromEntries(rows.map((r) => [r.questionId, r.rawValue])) as RawAnswers;
  }
  let interpretation = result.interpretation;
  if (!interpretation) {
    interpretation = interpret(answers, result.snapshot, session.openAnswer);
    await db
      .update(revelateurResults)
      .set({ interpretation, interpretationEngineVersion: interpretation.meta.interpretationEngineVersion })
      .where(eq(revelateurResults.id, result.id));
  }

  // REVELATEUR_REPORT_V4=true sends the V4 report (12 rubriques); otherwise today's report, unchanged.
  const out = await renderSelectedReport(
    {
      result: result.snapshot,
      answers,
      interpretation,
      firstName: delivery?.firstName ?? null,
      openAnswer: session.openAnswer,
      confirmedAt: session.confirmedAt ?? result.createdAt,
      ownership: OWNERSHIP_NOTICE,
    },
    useV4,
  );
  if (!out.pdf) console.warn(`[revelateur] ${out.version} report blocked by the editorial control (${out.issues.length} issue(s))`);
  return out.pdf;
}
