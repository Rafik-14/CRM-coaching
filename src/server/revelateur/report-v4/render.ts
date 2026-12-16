import { renderToBuffer } from "@react-pdf/renderer";
import { bookingHref } from "@/components/site/nav";
import type { RawAnswers, ScoringResult } from "@/lib/revelateur/scoring";
import type { Interpretation } from "../interpretation";
import { composeReportV4, type ReportV4 } from "./compose";
import { ReportV4Document } from "./document";
import type { OptionsV4 } from "./params";

/** Base URL of the public site for the booking button (never the staging address in production). */
const siteUrl = () => (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/$/, "");

/**
 * V4 report: composes the 12 rubriques from the saved data, runs the blocking quality control, then lays
 * out the PDF. Returns pdf = null when the control fails (Annexe 05 §2: never send an incomplete report).
 * The file name stays the neutral REPORT_FILENAME of emails.ts (decision A5 open).
 */
export async function renderReportV4Pdf(input: {
  result: ScoringResult;
  answers: RawAnswers;
  interpretation: Interpretation;
  firstName: string | null;
  openAnswer: string | null;
  confirmedAt: Date;
  /** Ownership notice (v2.0 §5), printed on every page. */
  ownership: string;
  options?: Partial<OptionsV4>;
  /** Prints « version de travail » on every page. Default: on whenever a draft text is used (A1 open). */
  draftNotice?: boolean;
}): Promise<{ pdf: Buffer | null; report: ReportV4 }> {
  const report = composeReportV4({
    result: input.result,
    answers: input.answers,
    interpretation: input.interpretation,
    firstName: input.firstName,
    openAnswer: input.openAnswer,
    bookingUrl: `${siteUrl()}${bookingHref("test-signature-jg")}`,
    options: input.options,
  });
  if (!report.qc.ok) return { pdf: null, report };
  const date = input.confirmedAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
  const draftNotice = input.draftNotice ?? report.draftsUsed.length > 0;
  const pdf = await renderToBuffer(ReportV4Document({ report, ownership: input.ownership, date, draftNotice }));
  return { pdf, report };
}
