import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { scoreAnswers } from "@/lib/revelateur/scoring";
import { interpret } from "../interpretation";
import { composeReportV4 } from "./compose";
import { DEMO_CASES, fromTotals, randomSets, T_TOTALS, toRaw, type ByDim } from "./test-data";

/**
 * Proof that the V4 report changes NOTHING upstream (Note d'implémentation §6, plan §5): for the same
 * answers, the scores, levels, configuration (document 02) and the engine decisions (document 03) are
 * byte-identical to those of `main` before this work. The golden file holds one SHA-256 per case of
 * JSON.stringify({ result, interpretation }); it was generated from main @ 19584dc (engine files are
 * identical on this branch: `git diff main -- src/lib src/server/revelateur/*.ts` is empty).
 * Regenerate only after a validated rule change: UPDATE_ENGINE_GOLDEN=1 npx tsx --test <this file>.
 */
const GOLDEN = path.join(process.cwd(), "src", "server", "revelateur", "report-v4", "engine-golden.json");
const OPEN = [null, "Je voudrais préparer un entretien important.", "Mieux prendre ma place dans mon équipe et oser dire non.", "Je ne sais pas trop, j'aimerais avancer."];

function cases(): [string, ByDim, string | null][] {
  const out: [string, ByDim, string | null][] = [];
  for (const [k, t] of Object.entries(T_TOTALS)) for (const [i, o] of OPEN.entries()) out.push([`${k}.open${i}`, fromTotals(t), o]);
  for (const d of DEMO_CASES) out.push([`demo.${d.slug}`, d.answers, d.openAnswer]);
  randomSets(1000).forEach((by, i) => out.push([`random.${i}`, by, OPEN[i % OPEN.length]]));
  return out;
}
const hashOf = (by: ByDim, open: string | null) => {
  const answers = toRaw(by);
  const result = scoreAnswers(answers);
  const interpretation = interpret(answers, result, open);
  return createHash("sha256").update(JSON.stringify({ result, interpretation })).digest("hex");
};

describe("Rapport V4 — non-régression des moteurs 02 et 03", () => {
  it("scores, configuration and engine decisions are byte-identical to main for 1 040 answer sets", () => {
    const now = Object.fromEntries(cases().map(([id, by, open]) => [id, hashOf(by, open)]));
    if (process.env.UPDATE_ENGINE_GOLDEN === "1") writeFileSync(GOLDEN, JSON.stringify({ generatedFrom: "main @ 19584dc", count: Object.keys(now).length, hashes: now }, null, 1) + "\n");
    const golden = JSON.parse(readFileSync(GOLDEN, "utf8")) as { hashes: Record<string, string> };
    assert.equal(Object.keys(now).length, Object.keys(golden.hashes).length);
    const diff = Object.keys(golden.hashes).filter((id) => golden.hashes[id] !== now[id]);
    assert.deepEqual(diff, [], `changed: ${diff.slice(0, 10).join(", ")}`);
  });
  it("composing the report never modifies the saved snapshot or the engine output", () => {
    for (const [, by, open] of cases().slice(0, 200)) {
      const answers = toRaw(by);
      const result = scoreAnswers(answers);
      const interpretation = interpret(answers, result, open);
      const before = JSON.stringify({ answers, result, interpretation });
      composeReportV4({ result, answers, interpretation, firstName: "Alex", openAnswer: open, bookingUrl: "https://example.test" });
      assert.equal(JSON.stringify({ answers, result, interpretation }), before);
    }
  });
});
