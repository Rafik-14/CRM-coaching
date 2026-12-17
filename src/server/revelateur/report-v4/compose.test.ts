import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DIMENSIONS, QUESTION_DIMENSIONS, QUESTION_IDS, REVERSED_QUESTIONS, scoreAnswers, type Dimension, type QuestionId, type RawAnswers } from "@/lib/revelateur/scoring";
import { interpret } from "../interpretation";
import { LIBRARY } from "../library";
import { checkReportV4, composeReportV4, textsOf, type Block, type ReportV4 } from "./compose";
import { GENERAL, RUBRIQUES } from "./fixed-texts";

/** Raw answers from CORRECTED values per dimension, in canonical question order of the dimension. */
function fromCorrected(byDim: Record<Dimension, number[]>): RawAnswers {
  const out = {} as RawAnswers;
  for (const d of DIMENSIONS) {
    const qs = QUESTION_IDS.filter((q) => QUESTION_DIMENSIONS[q] === d);
    qs.forEach((q, i) => (out[q] = REVERSED_QUESTIONS.has(q) ? 6 - byDim[d][i] : byDim[d][i]));
  }
  return out;
}
/** Same reference totals as editorial.test.ts (annexe 02 §13). */
function fromTotals(totals: number[]): RawAnswers {
  const byDim = {} as Record<Dimension, number[]>;
  DIMENSIONS.forEach((d, di) => {
    const base = Math.floor(totals[di] / 6), extra = totals[di] - base * 6;
    byDim[d] = [0, 1, 2, 3, 4, 5].map((i) => base + (i >= 6 - extra ? 1 : 0));
  });
  return fromCorrected(byDim);
}
const T = {
  T01: [18, 18, 18, 18, 18], T02: [12, 24, 24, 24, 24], T03: [12, 13, 24, 24, 24], T04: [12, 13, 13, 24, 24],
  T05: [21, 24, 22, 23, 24], T06: [21, 26, 24, 25, 26], T07: [12, 16, 21, 24, 25], T08: [12, 16, 18, 24, 24],
};
const all = (v: number) => [v, v, v, v, v, v];
const flat = (v: number) => ({ D1: all(v), D2: all(v), D3: all(v), D4: all(v), D5: all(v) });

function build(a: RawAnswers, open: string | null = null, options = {}): ReportV4 {
  const result = scoreAnswers(a);
  const interpretation = interpret(a, result, open);
  return composeReportV4({ result, answers: a, interpretation, firstName: null, openAnswer: open, bookingUrl: "https://example.test/reserver", options });
}
const rub = (r: ReportV4, code: string) => r.rubriques.find((x) => x.code === code)!.blocks;
const of = <K extends Block["t"]>(bs: Block[], t: K) => bs.filter((b): b is Extract<Block, { t: K }> => b.t === t);

describe("Rapport V4 — structure and fixed texts (RPT-24, RPT-25)", () => {
  for (const [name, totals] of Object.entries(T)) {
    it(`${name}: 12 rubriques in Annexe 05 order, fixed texts identical, control passes`, () => {
      const r = build(fromTotals(totals));
      assert.deepEqual(r.rubriques.map((x) => [x.code, x.title, x.intro, x.enjeu]), RUBRIQUES.map((x) => [x.code, x.title, x.intro, x.enjeu]));
      assert.ok(r.qc.ok, r.qc.issues.join(" | "));
    });
  }
  it("the annex's 12 titles are the Note d’implémentation's list", () => {
    assert.deepEqual(RUBRIQUES.map((r) => r.code), ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"]);
    assert.equal(RUBRIQUES[0].title, "Votre portrait général");
    assert.equal(RUBRIQUES[11].title, "Votre signature de valeur et votre prochaine étape");
  });
  it("general intro and transition of Annexe 05 §6 are the library texts word for word", () => {
    assert.equal(GENERAL.intro, LIBRARY.fixed.intro);
    assert.equal(GENERAL.transition, LIBRARY.fixed.transition);
  });
  it("the control blocks a paraphrased introduction", () => {
    const r = build(fromTotals(T.T07));
    const tampered = { ...r, rubriques: r.rubriques.map((x) => (x.code === "03" ? { ...x, intro: x.intro + " " } : x)) };
    const qc = checkReportV4(tampered, interpret(fromTotals(T.T07), scoreAnswers(fromTotals(T.T07)), null));
    assert.ok(!qc.ok && qc.issues.some((i) => i.includes("03")));
  });
});

describe("Rapport V4 — nothing recalculated (Note §6)", () => {
  it("does not modify the saved snapshot nor the engine output", () => {
    const a = fromTotals(T.T07);
    const result = scoreAnswers(a);
    const interpretation = interpret(a, result, "préparer un entretien");
    const before = JSON.stringify({ result, interpretation });
    composeReportV4({ result, answers: a, interpretation, firstName: "Alex", openAnswer: "préparer un entretien", bookingUrl: "https://example.test" });
    assert.equal(JSON.stringify({ result, interpretation }), before);
  });
  it("rubrique 01 shows the five saved scores to one decimal, in D1–D5 order, no global score", () => {
    const a = fromTotals(T.T07);
    const r = build(a);
    const carto = of(rub(r, "01"), "cartography")[0];
    assert.deepEqual(carto.rows.map((x) => [x.dimension, x.score]), scoreAnswers(a).dimensions.map((d) => [d.dimension, d.displayScore]));
    assert.ok(!/score global|moyenne|total/i.test(JSON.stringify(rub(r, "01"))));
    assert.equal(of(rub(r, "01"), "cartography").length, 1);
  });
});

describe("Rapport V4 — rubriques 02–06 read the answers, never the score (RPT-27, RPT-41)", () => {
  it("same scores, different answers ⇒ different readings", () => {
    // D1 total 18 both times: 3,3,3,3,3,3 vs 5,5,1,1,3,3.
    const x = build(fromCorrected({ ...flat(4), D1: all(3) }));
    const y = build(fromCorrected({ ...flat(4), D1: [5, 5, 1, 1, 3, 3] }));
    assert.equal(scoreAnswers(fromCorrected({ ...flat(4), D1: all(3) })).dimensions[0].score, scoreAnswers(fromCorrected({ ...flat(4), D1: [5, 5, 1, 1, 3, 3] })).dimensions[0].score);
    assert.equal(of(rub(x, "02"), "reading").length, 0);
    assert.ok(of(rub(y, "02"), "reading").length >= 1);
  });
  it("a single high answer is not enough", () => {
    const r = build(fromCorrected({ ...flat(3), D2: [5, 3, 3, 3, 3, 3] }));
    assert.equal(of(rub(r, "03"), "reading").length, 0);
  });
  it("every reading cites at least two answers of its own dimension", () => {
    const r = build(fromCorrected({ D1: [5, 4, 2, 5, 1, 2], D2: [4, 4, 4, 2, 2, 3], D3: [1, 2, 5, 5, 3, 4], D4: [5, 5, 5, 1, 1, 3], D5: [2, 2, 4, 4, 4, 5] }));
    for (const [code, d] of [["02", "D1"], ["03", "D2"], ["04", "D3"], ["05", "D4"], ["06", "D5"]] as const)
      for (const b of of(rub(r, code), "reading")) {
        assert.ok(b.evidence.length >= 2);
        assert.ok(b.evidence.every((q: QuestionId) => QUESTION_DIMENSIONS[q] === d));
      }
    assert.ok(r.qc.ok, r.qc.issues.join(" | "));
  });
  it("a heterogeneous dimension keeps both readings, at a nuanced level", () => {
    const r = build(fromCorrected({ ...flat(4), D3: [5, 5, 1, 1, 5, 1] }));
    const reads = of(rub(r, "04"), "reading");
    assert.deepEqual(reads.map((b) => b.side).sort(), ["already", "more"]);
    assert.ok(reads.every((b) => b.proof === "NUANCE"));
  });
  it("no reading at all ⇒ the approved fallback, used only once in the report (B4)", () => {
    const r = build(fromCorrected(flat(3)));
    const fallbacks = r.rubriques.flatMap((x) => of(x.blocks, "fallback"));
    assert.equal(fallbacks.length, 1);
    assert.equal(fallbacks[0].text.text, LIBRARY.fixed.noEvidence);
  });
});

describe("Rapport V4 — crossings only in 07 / 08 (RPT-35 … RPT-39)", () => {
  it("C01 (D1 high, D3 low) appears in rubrique 07 with the positive wording", () => {
    const r = build(fromCorrected({ D1: all(5), D2: all(4), D3: [1, 1, 2, 2, 1, 2], D4: all(4), D5: all(4) }));
    const c = of(rub(r, "07"), "crossing");
    assert.ok(c.some((x) => x.code === "C01" && x.direction === "positive" && x.text.text === LIBRARY.crossings.C01.positive));
    for (const code of ["01", "02", "03", "04", "05", "06", "08", "09", "10", "11", "12"]) assert.equal(of(rub(r, code), "crossing").length, 0);
  });
  it("C03 / C04 appear in rubrique 08 only, two crossings at most", () => {
    const r = build(fromCorrected({ D1: all(5), D2: all(4), D3: all(5), D4: all(4), D5: [1, 2, 1, 2, 1, 2] }));
    const c8 = of(rub(r, "08"), "crossing");
    assert.ok(c8.length >= 1 && c8.every((x) => x.code === "C03" || x.code === "C04"));
    assert.ok(r.rubriques.flatMap((x) => of(x.blocks, "crossing")).length <= 2);
    assert.ok(r.qc.ok, r.qc.issues.join(" | "));
  });
  it("a numeric gap without supporting answers shows no crossing", () => {
    const r = build(fromCorrected({ D1: [5, 5, 5, 5, 3, 3], D2: all(4), D3: [3, 3, 3, 3, 3, 3], D4: all(4), D5: all(4) }));
    assert.equal(r.rubriques.flatMap((x) => of(x.blocks, "crossing")).length, 0);
  });
});

describe("Rapport V4 — resources, vigilance, axes (RPT-30 … RPT-33, RPT-46 … RPT-48)", () => {
  it("shows exactly the engine's resources, axes and crossings — nothing forced", () => {
    for (const totals of Object.values(T)) {
      const a = fromTotals(totals);
      const result = scoreAnswers(a);
      const it2 = interpret(a, result, null);
      const r = composeReportV4({ result, answers: a, interpretation: it2, firstName: null, openAnswer: null, bookingUrl: "https://x.test" });
      assert.deepEqual(of(rub(r, "09"), "resource").map((b) => b.code), it2.resources.map((x) => x.resourceCode));
      assert.deepEqual(of(rub(r, "11"), "axis").map((b) => b.code), it2.axes.map((x) => x.axisCode));
    }
  });
  it("a low score alone gives no vigilance point; two concordant low answers do", () => {
    const one = build(fromCorrected({ ...flat(4), D2: [2, 3, 3, 3, 3, 3] }));
    assert.equal(of(rub(one, "10"), "vigilance").length, 0);
    const two = build(fromCorrected({ ...flat(4), D2: [4, 4, 4, 2, 4, 1] })); // Q08 + Q24 low: same facet
    const v = of(rub(two, "10"), "vigilance");
    assert.equal(v.length, 1);
    assert.equal(v[0].dimension, "D2");
  });
  it("vigilance points are capped (B2 option) and can be switched off", () => {
    const low = build(fromCorrected(flat(1)));
    assert.equal(of(rub(low, "10"), "vigilance").length, 2);
    const none = build(fromCorrected(flat(1)), null, { vigilanceSource: "none" });
    assert.equal(of(rub(none, "10"), "vigilance").length, 0);
  });
  it("axes keep the Constat → Enjeu → Levier → Perspective order", () => {
    const r = build(fromCorrected({ D1: [2, 2, 1, 2, 2, 2], D2: all(4), D3: all(4), D4: all(4), D5: all(4) }));
    for (const a of of(rub(r, "11"), "axis")) assert.deepEqual(a.parts.map((p) => p.label), ["Constat", "Enjeu", "Levier", "Perspective"]);
  });
});

describe("Rapport V4 — exercises, signature, recommendation (RPT-34, RPT-42, RPT-49, RPT-50)", () => {
  it("rubrique 01 has no exercise; 02 to 12 each have the Annexe 05 exercise", () => {
    const r = build(fromTotals(T.T07));
    assert.equal(of(rub(r, "01"), "exercise").length, 0);
    for (const x of RUBRIQUES.slice(1)) assert.deepEqual(of(rub(r, x.code), "exercise").map((e) => e.title), [x.exercise.title]);
  });
  it("signature in the first person from at least two convergent elements", () => {
    const r = build(fromCorrected({ D1: all(5), D2: all(5), D3: all(3), D4: all(3), D5: all(3) }));
    const s = of(rub(r, "12"), "signature")[0];
    assert.ok(s.sentence?.text.startsWith("J’apporte"));
    assert.ok(s.elements.length >= 2);
  });
  it("insufficient convergence ⇒ the open template, no fabricated signature", () => {
    const r = build(fromCorrected(flat(3)));
    const s = of(rub(r, "12"), "signature")[0];
    assert.equal(s.sentence, null);
    assert.ok(s.template);
  });
  it("one recommendation at most, never with a price; open answer hidden by default (B6)", () => {
    const open = "Je voudrais préparer un entretien important et mieux présenter ma valeur.";
    const r = build(fromTotals(T.T07), open);
    assert.ok(of(rub(r, "12"), "recommendation").length <= 1);
    assert.ok(!/€|\bprix\b/i.test(JSON.stringify(r.rubriques)));
    assert.ok(!JSON.stringify(r.rubriques).includes(open));
    const quoted = build(fromTotals(T.T07), open, { openAnswer: "quoted" });
    assert.ok(JSON.stringify(quoted.rubriques).includes(open));
  });
});

describe("Rapport V4 — drafts and repetition (A1, B9, RPT-45)", () => {
  it("every personalised wording is listed as a draft; the B9 option can block them", () => {
    const r = build(fromTotals(T.T07));
    assert.ok(r.draftsUsed.length > 0);
    assert.ok(r.qc.warnings.some((w) => w.includes("brouillon")));
    assert.ok(!build(fromTotals(T.T07), null, { blockDrafts: true }).qc.ok);
  });
  it("no long paragraph is repeated across the 12 rubriques, even in a dense report", () => {
    const r = build(fromCorrected({ D1: [5, 5, 1, 5, 2, 1], D2: [2, 4, 5, 1, 5, 2], D3: [1, 2, 4, 5, 1, 5], D4: [5, 1, 5, 2, 5, 1], D5: [2, 5, 1, 4, 2, 5] }));
    const long = textsOf(r.rubriques).map((t) => t.text).filter((t) => t.length > 80);
    assert.equal(new Set(long).size, long.length);
    assert.ok(r.qc.ok, r.qc.issues.join(" | "));
  });
});
