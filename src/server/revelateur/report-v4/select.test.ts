import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { scoreAnswers } from "@/lib/revelateur/scoring";
import { reportV4Enabled } from "../flag";
import { interpret } from "../interpretation";
import { renderReportPdf } from "../report-render";
import { completeAnswers, renderSelectedReport, type ReportInput } from "./select";
import { DEMO_CASES, toRaw } from "./test-data";

const dense = DEMO_CASES.find((d) => d.slug === "08-dense")!;
function input(): ReportInput {
  const answers = toRaw(dense.answers);
  const result = scoreAnswers(answers);
  return { result, answers, interpretation: interpret(answers, result, dense.openAnswer), firstName: "Camille", openAnswer: dense.openAnswer, confirmedAt: new Date("2026-12-16T10:00:00Z"), ownership: "© test" };
}
const texts = async (pdf: Buffer) => (await PDFDocument.load(pdf)).getPageCount();

describe("Rapport V4 — switch and delivery (Phase 6)", () => {
  const saved = process.env.REVELATEUR_REPORT_V4;
  afterEach(() => (saved === undefined ? delete process.env.REVELATEUR_REPORT_V4 : (process.env.REVELATEUR_REPORT_V4 = saved)));

  it("the switch is off unless REVELATEUR_REPORT_V4 is exactly \"true\"", () => {
    for (const v of [undefined, "", "false", "1", "TRUE", "yes"]) {
      if (v === undefined) delete process.env.REVELATEUR_REPORT_V4;
      else process.env.REVELATEUR_REPORT_V4 = v;
      assert.equal(reportV4Enabled(), false, String(v));
    }
    process.env.REVELATEUR_REPORT_V4 = "true";
    assert.equal(reportV4Enabled(), true);
  });
  it("switch off ⇒ today's report, same pages as the current renderer", async () => {
    const i = input();
    const out = await renderSelectedReport(i, false);
    assert.equal(out.version, "current");
    assert.ok(out.pdf);
    const today = await renderReportPdf({ result: i.result, interpretation: i.interpretation, firstName: i.firstName, openAnswer: i.openAnswer, confirmedAt: i.confirmedAt, ownership: i.ownership });
    assert.equal(await texts(out.pdf), await texts(today.pdf!));
  });
  it("switch on ⇒ the V4 report", async () => {
    const out = await renderSelectedReport(input(), true);
    assert.equal(out.version, "v4");
    assert.ok(out.pdf);
    assert.equal((await PDFDocument.load(out.pdf)).getTitle(), "Rapport — Test Signature JG®");
  });
  it("switch on with incomplete stored answers ⇒ nothing sent, no fallback to the other version", async () => {
    const i = input();
    const partial = { ...i.answers } as Record<string, number>;
    delete partial.Q17;
    assert.equal(completeAnswers(partial), false);
    const out = await renderSelectedReport({ ...i, answers: partial }, true);
    assert.deepEqual([out.version, out.pdf], ["v4", null]);
    assert.equal(completeAnswers({ ...i.answers, Q01: 6 }), false);
    assert.equal(completeAnswers(i.answers), true);
  });
});
