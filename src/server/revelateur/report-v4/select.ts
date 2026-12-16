import { QUESTION_IDS, type RawAnswers, type ScoringResult } from "@/lib/revelateur/scoring";
import type { Interpretation } from "../interpretation";
import { renderReportPdf } from "../report-render";
import { renderReportV4Pdf } from "./render";

export type ReportInput = {
  result: ScoringResult;
  /** Stored raw answers (revelateur_answers). Needed by V4 only: every personal sentence traces to them. */
  answers: Partial<RawAnswers>;
  interpretation: Interpretation;
  firstName: string | null;
  openAnswer: string | null;
  confirmedAt: Date;
  ownership: string;
};
export type ReportOutcome = { version: "current" | "v4"; pdf: Buffer | null; issues: string[] };

/** True when the 30 answers are all present and in 1–5 (the V4 report never guesses a missing answer). */
export function completeAnswers(a: Partial<RawAnswers>): a is RawAnswers {
  return QUESTION_IDS.every((q) => Number.isInteger(a[q]) && a[q]! >= 1 && a[q]! <= 5);
}

/**
 * Chooses the report to send. With the V4 switch off, exactly today's report. With it on, the V4 report;
 * if its quality control fails, or the stored answers are incomplete, nothing is sent (pdf = null), as for
 * today's report (v2.0 §2 step 8). No silent fallback to the other version: the two reports never mix.
 */
export async function renderSelectedReport(input: ReportInput, useV4: boolean): Promise<ReportOutcome> {
  if (!useV4) {
    const out = await renderReportPdf({
      result: input.result,
      interpretation: input.interpretation,
      firstName: input.firstName,
      openAnswer: input.openAnswer,
      confirmedAt: input.confirmedAt,
      ownership: input.ownership,
    });
    return { version: "current", pdf: out.pdf, issues: out.content.qc.issues };
  }
  if (!completeAnswers(input.answers)) return { version: "v4", pdf: null, issues: ["réponses enregistrées incomplètes"] };
  const out = await renderReportV4Pdf({ ...input, answers: input.answers });
  return { version: "v4", pdf: out.pdf, issues: out.report.qc.issues };
}
