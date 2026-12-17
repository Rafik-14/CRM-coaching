import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scoreAnswers, type Dimension } from "@/lib/revelateur/scoring";
import { interpret } from "../interpretation";
import { band, RESOURCE_CATEGORY_ORDER } from "../interpretation-params";
import { composeReportV4, textsOf, type Block, type ReportV4 } from "./compose";
import { RUBRIQUES } from "./fixed-texts";
import { CROSSING_CASES, DEMO_CASES, fromTotals, randomSets, T_TOTALS, toRaw, type ByDim } from "./test-data";

/**
 * Recette automatisée RPT-24 … RPT-51 (Annexe 06 V4, §7). One `it` per case, named by its RPT id so the
 * recette table (docs/supervisor/RECETTE-RAPPORT-V4.md) can point at it. RPT-44 and RPT-51 also need a
 * human reading (Annexe 06 asks for readers who do not know the method): only their automatable part is here.
 */
type Built = { report: ReportV4; result: ReturnType<typeof scoreAnswers>; interpretation: ReturnType<typeof interpret>; answers: ReturnType<typeof toRaw> };
function build(by: ByDim, open: string | null = null, options = {}): Built {
  const answers = toRaw(by);
  const result = scoreAnswers(answers);
  const interpretation = interpret(answers, result, open);
  const report = composeReportV4({ result, answers, interpretation, firstName: "Alex", openAnswer: open, bookingUrl: "https://example.test/reserver", options });
  return { report, result, interpretation, answers };
}
const rub = (r: ReportV4, code: string) => r.rubriques.find((x) => x.code === code)!.blocks;
const of = <K extends Block["t"]>(bs: Block[], t: K) => bs.filter((b): b is Extract<Block, { t: K }> => b.t === t);
const all = (r: ReportV4) => r.rubriques.flatMap((x) => x.blocks);
const personal = (r: ReportV4, code?: string) => textsOf(code ? r.rubriques.filter((x) => x.code === code) : r.rubriques).filter((t) => t.source !== "A05").map((t) => t.text);
const same = (v: number) => [v, v, v, v, v, v];
const flat = (v: number): ByDim => ({ D1: same(v), D2: same(v), D3: same(v), D4: same(v), D5: same(v) });
const demo = (slug: string) => DEMO_CASES.find((d) => d.slug.endsWith(slug))!;
const buildDemo = (slug: string) => build(demo(slug).answers, demo(slug).openAnswer);
const RANDOM = randomSets(1000);
const DIM_OF_RUB: Record<string, Dimension> = { "02": "D1", "03": "D2", "04": "D3", "05": "D4", "06": "D5" };

describe("Recette V4 — architecture (RPT-24 … RPT-39)", () => {
  it("RPT-24 — the 12 rubriques, in order, none missing or duplicated", () => {
    for (const d of DEMO_CASES) assert.deepEqual(build(d.answers).report.rubriques.map((r) => [r.code, r.title]), RUBRIQUES.map((r) => [r.code, r.title]), d.slug);
  });
  it("RPT-25 — introductions and enjeux are the approved texts, word for word", () => {
    for (const d of DEMO_CASES) build(d.answers).report.rubriques.forEach((r, i) => assert.deepEqual([r.intro, r.enjeu], [RUBRIQUES[i].intro, RUBRIQUES[i].enjeu]));
  });
  it("RPT-26 — portrait & cartography on T01, T04, T05, T06, T07: engine configuration, D1–D5, one decimal, engine levels, no global score", () => {
    for (const k of ["T01", "T04", "T05", "T06", "T07"] as const) {
      const { report, result } = build(fromTotals(T_TOTALS[k]));
      const [carto] = of(rub(report, "01"), "cartography");
      assert.deepEqual(carto.rows.map((x) => x.dimension), ["D1", "D2", "D3", "D4", "D5"], k);
      carto.rows.forEach((x, i) => {
        assert.equal(x.score, result.dimensions[i].displayScore, k);
        assert.equal(Math.round(x.score * 10) / 10, x.score);
      });
      const [cfg] = of(rub(report, "01"), "configuration");
      assert.deepEqual([...cfg.dimensions].sort(), [...result.configuration.dimensions].sort(), k);
      // (The approved scale note says « ni une note ni un classement »: a negation, so ranking words are tested as affirmations only.)
      assert.ok(!personal(report).some((t) => /score global|note globale|score moyen|meilleur que|comparé aux autres|\d+(,\d)? ?\/ ?100 en moyenne/i.test(t)), k);
    }
  });
  it("RPT-27 — rubriques 02–06 read the answers: same score, different answers ⇒ different text; never the score alone", () => {
    const a = build({ ...flat(3), D1: [5, 5, 5, 1, 1, 1] }), b = build({ ...flat(3), D1: [1, 1, 1, 5, 5, 5] });
    assert.equal(a.result.dimensions[0].displayScore, b.result.dimensions[0].displayScore);
    assert.notDeepEqual(personal(a.report, "02"), personal(b.report, "02"));
    for (const d of DEMO_CASES) {
      const { report, answers } = build(d.answers);
      for (const [code, dim] of Object.entries(DIM_OF_RUB))
        for (const r of of(rub(report, code), "reading")) {
          assert.ok(r.evidence.length >= 2, `${d.slug} ${code}`);
          assert.ok(r.evidence.every((q) => q in answers), d.slug);
          assert.ok(r.facets.every((f) => f.startsWith(dim)), `${d.slug} ${code} ${r.facets}`);
        }
    }
  });
  it("RPT-28 — rubrique 07 speaks of declared attention only, never of how others really perceive the person", () => {
    for (const by of [demo("dense").answers, { ...flat(3), D2: [5, 1, 5, 1, 5, 1], D4: [1, 5, 1, 5, 1, 5] }, ...RANDOM.slice(0, 200)])
      for (const t of personal(build(by).report, "07")) assert.doesNotMatch(t, /les autres (vous )?(perçoivent|voient|pensent)|on vous perçoit|apparence|non[- ]verbal|charisme|tenue vestimentaire/i);
  });
  it("RPT-29 — rubrique 08 stays on the situations explored: no stress resistance or global emotional regulation", () => {
    for (const by of [demo("dense").answers, { ...flat(3), D5: [5, 1, 5, 1, 5, 1] }, ...RANDOM.slice(0, 200)])
      for (const t of personal(build(by).report, "08")) assert.doesNotMatch(t, /résistance au stress|gestion du stress|régulation émotionnelle|en toutes circonstances|toujours|jamais/i);
  });
  it("RPT-30 — zero resource: rubrique 09 invents none and stays coherent", () => {
    const { report, interpretation } = buildDemo("sans-ressource");
    assert.equal(interpretation.resources.length, 0);
    assert.equal(of(rub(report, "09"), "resource").length, 0);
    assert.ok(report.qc.ok, report.qc.issues.join(" | "));
  });
  it("RPT-31 — one or two resources, a third candidate is never shown", () => {
    const three = build(CROSSING_CASES["C04.positive"]);
    assert.ok(three.interpretation.qualityControl.excluded.some((e) => e.kind === "resource" && /plafond/.test(e.reason)), "three candidates");
    assert.equal(of(all(three.report), "resource").length, 2);
    const counts = new Set(RANDOM.map((by) => of(all(build(by).report), "resource").length));
    assert.deepEqual([...counts].sort(), [0, 1, 2]);
  });
  it("RPT-32 — a low score alone gives no vigilance point; convergent low answers do", () => {
    const isolated = build({ ...flat(3), D3: [1, 3, 3, 3, 3, 3] });
    assert.equal(of(rub(isolated.report, "10"), "vigilance").length, 0);
    const convergent = build({ ...flat(3), D3: [1, 1, 1, 1, 3, 3] });
    assert.ok(of(rub(convergent.report, "10"), "vigilance").some((v) => v.dimension === "D3"));
  });
  it("RPT-33 — zero to two axes, primary first, Constat → Enjeu → Levier → Perspective, a third candidate never shown", () => {
    const three = build(CROSSING_CASES["C02.positive"]);
    assert.ok(three.interpretation.qualityControl.excluded.some((e) => e.kind === "axis" && /plafond/.test(e.reason)), "three candidates");
    const counts = new Set<number>();
    for (const by of RANDOM) {
      const axes = of(all(build(by).report), "axis");
      counts.add(axes.length);
      if (axes.length) assert.equal(axes[0].priority, "primary");
      for (const a of axes) assert.deepEqual(a.parts.map((p) => p.label.toLowerCase()), ["constat", "enjeu", "levier", "perspective"]);
    }
    assert.deepEqual([...counts].sort(), [0, 1, 2]);
  });
  it("RPT-34 — signature from ≥ 2 convergent elements in the first person, nothing fabricated otherwise; a concrete next step", () => {
    const dense = buildDemo("dense").report;
    const [sig] = of(rub(dense, "12"), "signature");
    assert.ok(sig.sentence && sig.elements.length >= 2 && /^J’apporte /.test(sig.sentence.text));
    const short = build(flat(3)).report;
    const [none] = of(rub(short, "12"), "signature");
    assert.equal(none.sentence, null);
    assert.ok(none.template);
    for (const r of [dense, short]) assert.ok(of(rub(r, "12"), "text").length >= 1, "next step present");
  });
  it("RPT-35 — crossings: C01/C02 in 07, C03/C04 in 08, never on a gap alone, two at most, no rubrique of their own", () => {
    for (const by of [...Object.values(CROSSING_CASES), ...RANDOM]) {
      const { report, interpretation } = build(by);
      const shown = report.rubriques.flatMap((r) => of(r.blocks, "crossing").map((c) => [r.code, c.code] as const));
      assert.ok(shown.length <= 2);
      for (const [code, c] of shown) assert.equal(code, /C0[12]/.test(c) ? "07" : "08");
      assert.deepEqual(shown.map(([, c]) => c).sort(), interpretation.crossings.map((c) => c.crossingCode).sort());
    }
  });
  for (const [rpt, code, rubrique, dims] of [
    ["RPT-36", "C01", "07", ["D1", "D3"]],
    ["RPT-37", "C02", "07", ["D2", "D4"]],
    ["RPT-38", "C03", "08", ["D3", "D5"]],
    ["RPT-39", "C04", "08", ["D1", "D5"]],
  ] as const)
    it(`${rpt} — ${code} (${dims.join(" × ")}) only in rubrique ${rubrique}, wording follows the sign; omitted without concordant answers`, () => {
      for (const dir of ["positive", "negative"] as const) {
        const { report, result } = build(CROSSING_CASES[`${code}.${dir}`]);
        const c = of(rub(report, rubrique), "crossing").find((x) => x.code === code);
        assert.ok(c, `${code}.${dir} shown`);
        assert.equal(c.direction, dir);
        const gap = result.dimensions.find((d) => d.dimension === dims[0])!.displayScore - result.dimensions.find((d) => d.dimension === dims[1])!.displayScore;
        assert.equal(gap > 0 ? "positive" : "negative", dir);
        assert.ok(c.evidence.some((q) => dims.some((d) => q.startsWith("Q") && result.dimensions.find((x) => x.dimension === d))));
        assert.ok(!report.rubriques.filter((r) => r.code !== rubrique).some((r) => of(r.blocks, "crossing").some((x) => x.code === code)));
      }
      // Same kind of gap, no concordant answers ⇒ omitted.
      const gapOnly = RANDOM.map((by) => build(by)).find(({ result, interpretation }) => {
        const s = (d: string) => result.dimensions.find((x) => x.dimension === d)!.displayScore;
        return Math.abs(s(dims[0]) - s(dims[1])) >= 20 && !interpretation.crossings.some((x) => x.crossingCode === code);
      });
      assert.ok(gapOnly, "a gap ≥ 20 without the crossing exists in the random sets");
      assert.ok(!of(all(gapOnly.report), "crossing").some((x) => x.code === code));
    });
});

describe("Recette V4 — editorial requirements (RPT-40 … RPT-51)", () => {
  it("RPT-40 — opening sentences are traceable to individual answers, or the approved neutral transition / nothing", () => {
    for (const by of [...DEMO_CASES.map((d) => d.answers), ...RANDOM.slice(0, 300)]) {
      const { report } = build(by);
      for (const r of report.rubriques) {
        for (const o of of(r.blocks, "opening")) assert.ok(o.evidence.length >= 2, r.code);
        assert.ok(of(r.blocks, "opening").length + of(r.blocks, "transition").length <= 1, r.code);
      }
      assert.ok(!personal(report).some((t) => /waouh|incroyable|exceptionnel|extraordinaire|formidable/i.test(t)));
    }
  });
  it("RPT-41 — rubriques 02–06 separate « already mobilised » and « could be developed » when the answers allow", () => {
    const { report } = build({ D1: [5, 5, 5, 1, 1, 3], D2: [5, 1, 5, 1, 5, 1], D3: [5, 5, 1, 1, 3, 3], D4: [1, 1, 5, 5, 3, 3], D5: [5, 5, 5, 1, 1, 1] });
    for (const code of Object.keys(DIM_OF_RUB)) {
      const sides = new Set(of(rub(report, code), "reading").map((r) => r.side));
      assert.deepEqual([...sides].sort(), ["already", "more"], code);
    }
  });
  it("RPT-42 — rubriques 02 to 12 carry their Annexe 05 exercise, 01 none; no therapy or promise of result", () => {
    for (const d of DEMO_CASES) {
      const { report } = build(d.answers);
      report.rubriques.forEach((r, i) => {
        const ex = of(r.blocks, "exercise");
        assert.equal(ex.length, r.code === "01" ? 0 : 1, `${d.slug} ${r.code}`);
        if (ex[0]) assert.equal(ex[0].raw, RUBRIQUES[i].exercise!.raw);
      });
      assert.ok(!personal(report).some((t) => /thérap|guéri|garanti|résultat assuré/i.test(t)));
    }
  });
  it("RPT-43 — goal-oriented wording: no « ne plus / cesser de / arrêter de » in personalised texts", () => {
    for (const by of [...DEMO_CASES.map((d) => d.answers), ...RANDOM.slice(0, 300)]) for (const t of personal(build(by).report)) assert.doesNotMatch(t, /\bne plus\b|cesser de|arrêter de/i);
  });
  // « facette » is kept: it is in the approved fallback text (library B04) — listed for Jérémy's reading (RECETTE §RPT-44).
  it("RPT-44 — plain language (automatable part): no question numbers, codes, scores or technical words in 02–12", () => {
    for (const d of DEMO_CASES) {
      const { report } = build(d.answers);
      for (const r of report.rubriques.filter((x) => x.code !== "01"))
        for (const t of personal(report, r.code)) assert.doesNotMatch(t, /\bQ\d\d\b|\bD[1-5]\b|RESOURCE_|AXIS_|\bC0[1-4]\b|\bscore\b|\bitem\b|\bpercentile\b/i, `${d.slug} ${r.code}: ${t}`);
    }
  });
  it("RPT-45 — no repetition across the 12 rubriques, even in a dense report", () => {
    const { report } = buildDemo("dense");
    const long = textsOf(report.rubriques).map((t) => t.text).filter((t) => t.length > 80);
    assert.equal(new Set(long).size, long.length);
    assert.ok(report.qc.ok, report.qc.issues.join(" | "));
  });
  it("RPT-46 — resources: 0–2, allowed categories, each backed by several answers, no filler", () => {
    for (const by of RANDOM) {
      const { report, interpretation } = build(by);
      const res = of(all(report), "resource");
      assert.ok(res.length <= 2);
      assert.deepEqual(res.map((r) => r.code), interpretation.resources.map((r) => r.resourceCode));
      for (const r of res) {
        assert.ok((RESOURCE_CATEGORY_ORDER as readonly string[]).includes(r.code));
        assert.ok(r.evidence.length >= 2 && r.use.length >= 1);
      }
    }
  });
  it("RPT-47 — vigilance only when backed by convergent low answers; no diagnosis, permanent trait or weakness", () => {
    for (const by of [...DEMO_CASES.map((d) => d.answers), ...RANDOM]) {
      const { report, answers } = build(by);
      for (const v of of(rub(report, "10"), "vigilance")) {
        assert.ok(v.evidence.length >= 2);
        assert.ok(v.evidence.every((q) => band(q === "Q03" || q === "Q07" || q === "Q11" || q === "Q19" ? 6 - answers[q] : answers[q]) === "L"), `${v.dimension} ${v.evidence}`);
        assert.ok(v.understand.length >= 1, "opens on a perspective");
      }
      assert.ok(!personal(report, "10").some((t) => /faiblesse|diagnostic|vous êtes (incapable|timide|anxieu)|toujours été|par nature/i.test(t)));
    }
  });
  it("RPT-48 — axes: ≤ 1 primary + ≤ 1 complementary, full frame, an experiment in rubrique 11; never imposed by the lowest score", () => {
    let lowestWithoutAxis = 0;
    for (const by of RANDOM) {
      const { report, result } = build(by);
      const axes = of(rub(report, "11"), "axis");
      assert.ok(axes.filter((a) => a.priority === "primary").length <= 1 && axes.filter((a) => a.priority === "complementary").length <= 1);
      assert.equal(of(rub(report, "11"), "exercise").length, 1);
      const lowest = [...result.dimensions].sort((a, b) => a.displayScore - b.displayScore)[0].dimension;
      if (!axes.some((a) => a.code.includes(lowest) || a.title.key.includes(lowest))) lowestWithoutAxis++;
    }
    assert.ok(lowestWithoutAxis > 0, "some reports have no axis on their lowest dimension");
  });
  it("RPT-49 — signature traceable, ≥ 2 convergent elements, never fabricated when the proof is short", () => {
    for (const by of [...DEMO_CASES.map((d) => d.answers), ...RANDOM]) {
      const [sig] = of(rub(build(by).report, "12"), "signature");
      if (sig.sentence) {
        assert.ok(sig.elements.length >= 2 && sig.evidence.length >= 4);
        assert.match(sig.sentence.text, /^J’apporte /);
      } else assert.ok(sig.template);
    }
  });
  it("RPT-50 — next step & recommendation: open answer adds context, never proof nor score change; at most one offer, no price", () => {
    const by = demo("dense").answers;
    const base = build(by, null);
    for (const open of ["Je voudrais préparer un entretien important et mieux présenter ma valeur.", "Je ne sais pas trop.", null, "Rien de particulier, je voulais juste faire le test."]) {
      const r = build(by, open);
      assert.deepEqual(r.result, base.result);
      assert.ok(of(rub(r.report, "12"), "recommendation").length <= 1);
      assert.ok(!personal(r.report, "12").some((t) => /€|\bprix\b|tarif|offre limitée|dès maintenant|urgent/i.test(t)));
      assert.equal(of(all(r.report), "quote").length, 0, "open answer hidden by default (B6)");
      for (const b of all(r.report)) if ("evidence" in b) assert.ok(b.evidence.every((q) => /^Q\d\d$/.test(q)));
    }
  });
  it("RPT-51 — representative reports (8 demos) pass the full quality control (human reading still required)", () => {
    for (const d of DEMO_CASES) {
      const { report } = build(d.answers, d.openAnswer);
      assert.ok(report.qc.ok, `${d.slug}: ${report.qc.issues.join(" | ")}`);
    }
  });
  it("property — 1 000 pseudo-random answer sets all pass the quality control", () => {
    const failed = RANDOM.map((by, i) => [i, build(by).report.qc] as const).filter(([, qc]) => !qc.ok);
    assert.deepEqual(failed.map(([i, qc]) => `${i}: ${qc.issues[0]}`), []);
  });
});
