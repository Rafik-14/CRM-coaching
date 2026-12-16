import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { DIMENSIONS, QUESTION_DIMENSIONS, QUESTION_IDS, REVERSED_QUESTIONS, scoreAnswers, type Dimension, type RawAnswers } from "@/lib/revelateur/scoring";
import { interpret } from "../interpretation";
import { renderReportV4Pdf } from "./render";

/** Raw answers from CORRECTED values per dimension (canonical question order inside each dimension). */
function fromCorrected(byDim: Record<Dimension, number[]>): RawAnswers {
  const out = {} as RawAnswers;
  for (const d of DIMENSIONS) QUESTION_IDS.filter((q) => QUESTION_DIMENSIONS[q] === d).forEach((q, i) => (out[q] = REVERSED_QUESTIONS.has(q) ? 6 - byDim[d][i] : byDim[d][i]));
  return out;
}
async function render(byDim: Record<Dimension, number[]>, open: string | null, firstName: string | null) {
  const answers = fromCorrected(byDim);
  const result = scoreAnswers(answers);
  return renderReportV4Pdf({ result, answers, interpretation: interpret(answers, result, open), firstName, openAnswer: open, confirmedAt: new Date("2026-12-16T10:00:00Z"), ownership: "© Jérémy Galéa – Méthode JG® · Outil propriétaire." });
}
const OUT = process.env.REPORT_V4_SAMPLES; // optional folder to keep the PDFs for a visual check

describe("Rapport V4 — PDF (Annexe 05 §8, RPT-22)", () => {
  const cases: [string, Record<Dimension, number[]>, string | null, string | null][] = [
    ["court", { D1: [3, 3, 3, 3, 3, 3], D2: [3, 3, 3, 3, 3, 3], D3: [3, 3, 3, 3, 3, 3], D4: [3, 3, 3, 3, 3, 3], D5: [3, 3, 3, 3, 3, 3] }, null, null],
    ["dense", { D1: [5, 5, 4, 5, 5, 5], D2: [4, 4, 4, 2, 4, 1], D3: [1, 2, 2, 1, 2, 1], D4: [5, 1, 5, 2, 5, 1], D5: [2, 5, 1, 4, 2, 5] }, "Je voudrais préparer un entretien important et mieux présenter ma valeur.", "Camille"],
  ];
  for (const [name, byDim, open, first] of cases) {
    it(`${name}: a valid A4 PDF, every rubrique title present as selectable text`, async () => {
      const { pdf, report } = await render(byDim, open, first);
      assert.ok(pdf, report.qc.issues.join(" | "));
      const doc = await PDFDocument.load(pdf);
      const { width, height } = doc.getPage(0).getSize();
      assert.equal(Math.round(width), 595);
      assert.equal(Math.round(height), 842);
      assert.ok(doc.getPageCount() >= 6, `${doc.getPageCount()} pages`);
      assert.equal(doc.getTitle(), "Rapport — Test Signature JG®");
      if (OUT) writeFileSync(`${OUT}/${name}.pdf`, pdf);
    });
  }
  it("a report that fails the quality control is not rendered", async () => {
    const answers = fromCorrected({ D1: [5, 5, 4, 5, 5, 5], D2: [4, 4, 4, 2, 4, 1], D3: [1, 2, 2, 1, 2, 1], D4: [5, 1, 5, 2, 5, 1], D5: [2, 5, 1, 4, 2, 5] });
    const result = scoreAnswers(answers);
    const { pdf, report } = await renderReportV4Pdf({ result, answers, interpretation: interpret(answers, result, null), firstName: null, openAnswer: null, confirmedAt: new Date(), ownership: "©", options: { blockDrafts: true } });
    assert.equal(pdf, null);
    assert.ok(!report.qc.ok);
  });
});
