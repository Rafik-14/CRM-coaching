import {
  correctedValue,
  DIMENSION_NAMES,
  DIMENSIONS,
  LEVELS,
  PROFILE_NAMES,
  QUESTION_DIMENSIONS,
  QUESTION_IDS,
  type Dimension,
  type QuestionId,
  type RawAnswers,
  type ScoringResult,
} from "@/lib/revelateur/scoring";
import { chooseRecommendation } from "../editorial";
import { CONFIGURATION_TEXTS, EMPTY_TEXTS, NEXT_STEP_TEXTS, OFFERS, SECONDARY_PROFILE_LINE, SIGNATURE_TEXTS, type OfferKey } from "../editorial-drafts";
import { band, type Band } from "../interpretation-params";
import type { Interpretation } from "../interpretation";
import { LIBRARY, LIBRARY_VERSION } from "../library";
import { AXIS, DRAFTS_V4_VERSION, FACET_TEXTS, IMAGE, NEUTRAL_TRANSITION, NUANCE_TEXT, PORTRAIT, RESOURCE, SIGNATURE, STAKES, VIGILANCE } from "./drafts";
import { ANNEX05_VERSION, GENERAL, RUBRIQUES, type FixedRubrique } from "./fixed-texts";
import {
  CROSSINGS_BY_RUBRIQUE,
  DEFAULT_OPTIONS_V4,
  DIMENSION_RUBRIQUE,
  FACETS_V4,
  IMAGE_SIDES,
  LABELS,
  READING_RULE,
  STAKES_QUESTIONS,
  type FacetV4,
  type OptionsV4,
} from "./params";

/**
 * Editorial composition of the V4 report (Annexe 05 V4 §4 and §4 bis; mapping MAPPING-RAPPORT-V4.md).
 *
 * Input: the SAVED data only — the score snapshot (document 02), the stored interpretation (document 03),
 * the stored individual answers, the open answer and the first name. Nothing here recalculates a score,
 * a level, the configuration, a resource, an axis or a crossing: those are read as they were saved.
 * Output: a typed structure of the 12 rubriques. The PDF template (phase 4) only lays it out.
 *
 * Every text carries its source: A05 (Annexe 05 verbatim), B04 (library verbatim), BR (existing draft),
 * DRAFT (new draft, A1). Every personal block carries the answers that justify it.
 */
export const REPORT_V4_VERSION = "4.0-dev.1";

export type Source = "A05" | "B04" | "BR" | "DRAFT";
export type Proof = "SUFFISANT" | "NUANCE";
export type Text = { text: string; source: Source; key: string };

export type Block =
  | { t: "opening"; text: Text; evidence: QuestionId[]; proof: Proof }
  | { t: "transition"; text: Text }
  | { t: "configuration"; kicker: string | null; title: Text; texts: Text[]; dimensions: Dimension[] }
  | { t: "cartography"; rows: { dimension: Dimension; name: string; score: number; level: string }[] }
  | { t: "text"; label: string | null; text: Text }
  | { t: "reading"; side: "already" | "more"; label: string; texts: Text[]; facets: string[]; evidence: QuestionId[]; proof: Proof }
  | { t: "crossing"; code: string; direction: "positive" | "negative"; text: Text; evidence: QuestionId[]; proof: Proof }
  | { t: "resource"; code: string; dimension: Dimension; title: Text; texts: Text[]; use: Text[]; evidence: QuestionId[]; proof: Proof }
  | { t: "vigilance"; dimension: Dimension; constat: Text; understand: Text[]; evidence: QuestionId[]; proof: Proof }
  | { t: "axis"; code: string; priority: "primary" | "complementary"; label: string; tag: string | null; title: Text; parts: { label: string; text: Text }[]; support: Text | null; evidence: QuestionId[]; proof: Proof }
  | { t: "signature"; sentence: Text | null; template: Text | null; after: Text | null; elements: Dimension[]; evidence: QuestionId[] }
  | { t: "recommendation"; offer: OfferKey; name: string; text: Text; ctaLabel: string; ctaUrl: string; ctaNote: Text }
  | { t: "quote"; intro: Text; text: string }
  | { t: "fallback"; text: Text }
  | { t: "exercise"; title: string; questions: string[] | null; raw: string };

export type Rubrique = { code: string; title: string; intro: string; enjeu: string; blocks: Block[] };

export type ReportV4 = {
  versions: { report: string; annex05: string; library: string; drafts: string; interpretationEngine: string; scoringEngine: string; questionnaire: string };
  firstName: string | null;
  intro: Text;
  method: Text;
  rubriques: Rubrique[];
  draftsUsed: string[];
  options: OptionsV4;
  qc: { ok: boolean; issues: string[]; warnings: string[] };
};

export type ComposeInput = {
  result: ScoringResult;
  answers: RawAnswers;
  interpretation: Interpretation;
  firstName: string | null;
  openAnswer: string | null;
  bookingUrl: string;
  options?: Partial<OptionsV4>;
};

const b04 = (key: string, text: string): Text => ({ text, source: "B04", key });
const br = (key: string, text: string): Text => ({ text, source: "BR", key });
const dr = (key: string, text: string): Text => ({ text, source: "DRAFT", key });
const uniq = <T,>(xs: T[]) => [...new Set(xs)];

// ---------------------------------------------------------------------------
// Readings of the individual answers (rubriques 02–08, 10, 12) — params.ts, PROPOSÉ (B1)
// ---------------------------------------------------------------------------

type Bands = Record<QuestionId, Band>;
type Reading = { proof: Proof; facets: FacetV4[]; evidence: QuestionId[] };

function bandsOf(answers: RawAnswers): Bands {
  return Object.fromEntries(QUESTION_IDS.map((q) => [q, band(correctedValue(q, answers[q]))])) as Bands;
}

/** « Ce qui est déjà là »: H answers of a dimension. */
function readAlready(d: Dimension, b: Bands, hetero: boolean): Reading | null {
  const facets = FACETS_V4.filter((f) => f.dimension === d);
  const highs = facets.flatMap((f) => f.questions.filter((q) => b[q] === "H"));
  if (highs.length < READING_RULE.minimum) return null;
  const sameFacet = facets.some((f) => f.questions.filter((q) => b[q] === "H").length >= READING_RULE.sameFacet);
  const proof: Proof = !hetero && (sameFacet || highs.length >= READING_RULE.dimension) ? "SUFFISANT" : "NUANCE";
  const cited = facets
    .map((f) => ({ f, n: f.questions.filter((q) => b[q] === "H").length }))
    .filter((x) => x.n > 0)
    .sort((x, y) => y.n - x.n)
    .slice(0, 2)
    .map((x) => x.f);
  const evidence = cited.flatMap((f) => f.questions.filter((q) => b[q] === "H"));
  return evidence.length >= READING_RULE.minimum ? { proof, facets: cited, evidence } : null;
}

/** « Ce qui pourrait l’être davantage »: B answers (or 1 B + 1 V in one facet). */
function readMore(d: Dimension, b: Bands, hetero: boolean): Reading | null {
  const facets = FACETS_V4.filter((f) => f.dimension === d);
  const lows = facets.flatMap((f) => f.questions.filter((q) => b[q] === "L"));
  const n = (f: FacetV4, v: Band) => f.questions.filter((q) => b[q] === v).length;
  const sameFacet = facets.some((f) => n(f, "L") >= READING_RULE.sameFacet);
  let proof: Proof | null = null;
  if (sameFacet || lows.length >= READING_RULE.dimension) proof = "SUFFISANT";
  else if (lows.length >= READING_RULE.minimum || facets.some((f) => n(f, "L") >= 1 && n(f, "M") >= 1)) proof = "NUANCE";
  if (!proof) return null;
  if (hetero) proof = "NUANCE";
  const cited = facets
    .map((f) => ({ f, s: n(f, "L") * 2 + (n(f, "L") >= 1 ? n(f, "M") : 0) }))
    .filter((x) => n(x.f, "L") > 0)
    .sort((x, y) => y.s - x.s)
    .slice(0, 2)
    .map((x) => x.f);
  const evidence = cited.flatMap((f) => f.questions.filter((q) => b[q] === "L" || (b[q] === "M" && n(f, "L") >= 1 && n(f, "L") < READING_RULE.sameFacet)));
  return evidence.length >= READING_RULE.minimum ? { proof, facets: cited, evidence: uniq(evidence) } : null;
}

// ---------------------------------------------------------------------------

export function composeReportV4(input: ComposeInput): ReportV4 {
  const opt: OptionsV4 = { ...DEFAULT_OPTIONS_V4, ...input.options };
  const { result, interpretation: it } = input;
  const cfg = result.configuration;
  const b = bandsOf(input.answers);
  const hetero = (d: Dimension) => !!result.dimensions.find((x) => x.dimension === d)?.heterogeneous;
  const already = Object.fromEntries(DIMENSIONS.map((d) => [d, readAlready(d, b, hetero(d))])) as Record<Dimension, Reading | null>;
  const more = Object.fromEntries(DIMENSIONS.map((d) => [d, readMore(d, b, hetero(d))])) as Record<Dimension, Reading | null>;

  // B4: the approved fallback (doc 04 §3.5) is used at most once; later empty blocks are omitted.
  let noEvidenceUsed = false;
  let nuanceShown = false; // the contradiction note is printed once per report (no repetition)
  const fallback = (draftKey: string | null, draftText: string | null): Block[] => {
    if (opt.fallback === "perRubrique" && draftKey && draftText) return [{ t: "fallback", text: dr(draftKey, draftText) }];
    if (noEvidenceUsed) return [];
    noEvidenceUsed = true;
    return [{ t: "fallback", text: b04("fixed.noEvidence", LIBRARY.fixed.noEvidence) }];
  };
  const exercise = (r: FixedRubrique): Block[] =>
    r.exercise.title ? [{ t: "exercise", title: r.exercise.title, questions: r.exercise.questions ? [...r.exercise.questions] : null, raw: r.exercise.raw }] : [];
  const fixed = (code: string) => RUBRIQUES.find((r) => r.code === code)!;

  // ---- 01 Portrait général -------------------------------------------------------------------------
  const r01: Block[] = [];
  {
    // Opening only if a well-supported strength and a well-supported direction exist in two dimensions.
    const strong = DIMENSIONS.filter((d) => already[d]?.proof === "SUFFISANT").sort((x, y) => already[y]!.evidence.length - already[x]!.evidence.length)[0];
    const grow = DIMENSIONS.filter((d) => d !== strong && more[d]?.proof === "SUFFISANT").sort((x, y) => more[y]!.evidence.length - more[x]!.evidence.length)[0];
    if (strong && grow) {
      r01.push({
        t: "opening",
        text: dr(`portrait.opening.${strong}.${grow}`, `${PORTRAIT.strength[strong]} ${PORTRAIT.direction[grow]}`),
        evidence: [...already[strong]!.evidence, ...more[grow]!.evidence],
        proof: "SUFFISANT",
      });
    }
    const profile = cfg.profile ? LIBRARY.profiles[cfg.profile] : null;
    if (profile) {
      const texts = [b04(`profiles.${cfg.profile}.text`, profile.text)];
      if (opt.profileText === "full") texts.push(b04(`profiles.${cfg.profile}.declic`, profile.declic), b04(`profiles.${cfg.profile}.perspective`, profile.perspective));
      if (cfg.secondaryProfile) texts.push(br("secondaryProfile", SECONDARY_PROFILE_LINE(PROFILE_NAMES[cfg.secondaryProfile])));
      r01.push({ t: "configuration", kicker: `Profil ${cfg.profile!.slice(1)}`, title: b04(`profiles.${cfg.profile}.title`, profile.title), texts, dimensions: cfg.dimensions });
    } else {
      const c = CONFIGURATION_TEXTS[cfg.code as "JOINT" | "PLURAL" | "DEVELOPED"];
      r01.push({ t: "configuration", kicker: null, title: br(`configuration.${cfg.code}.title`, c.title), texts: [br(`configuration.${cfg.code}.text`, c.text)], dimensions: cfg.dimensions });
    }
    r01.push({ t: "text", label: LABELS["01"].cartographie, text: b04("fixed.dimensions", LIBRARY.fixed.dimensions) });
    r01.push({
      t: "cartography",
      rows: result.dimensions.map((x) => ({ dimension: x.dimension, name: DIMENSION_NAMES[x.dimension], score: x.displayScore, level: LEVELS[x.level] })),
    });
    r01.push({ t: "text", label: null, text: dr("portrait.scale", PORTRAIT.scale) });
    // Amplitude ≤ 20 points ⇔ Δtotal × 100 ≤ 480 (exact, same rule as document 02; display rounding never decides).
    const totals = result.dimensions.map((x) => x.correctedTotal);
    const balanced = (Math.max(...totals) - Math.min(...totals)) * 100 <= 480;
    r01.push({ t: "text", label: LABELS["01"].lecture, text: dr(`portrait.${balanced ? "balanced" : "contrasted"}`, balanced ? PORTRAIT.balanced : PORTRAIT.contrasted) });
    r01.push({ t: "text", label: null, text: dr("portrait.repere", PORTRAIT.repere) });
  }

  // ---- 02–06 one dimension each -------------------------------------------------------------------
  const dimensionRubrique = (d: Dimension): Block[] => {
    const code = DIMENSION_RUBRIQUE[d];
    const out: Block[] = [];
    const al = already[d], mo = more[d];
    if (al?.proof === "SUFFISANT") out.push({ t: "opening", text: dr(`facet.${al.facets[0].key}.openAlready`, FACET_TEXTS[al.facets[0].key].openAlready), evidence: al.evidence, proof: "SUFFISANT" });
    else if (mo?.proof === "SUFFISANT") out.push({ t: "opening", text: dr(`facet.${mo.facets[0].key}.openMore`, FACET_TEXTS[mo.facets[0].key].openMore), evidence: mo.evidence, proof: "SUFFISANT" });
    else if (al || mo) out.push({ t: "transition", text: dr("neutralTransition", NEUTRAL_TRANSITION) });
    if (al) out.push({ t: "reading", side: "already", label: LABELS[code].already, texts: al.facets.map((f) => dr(`facet.${f.key}.already`, FACET_TEXTS[f.key].already)), facets: al.facets.map((f) => f.key), evidence: al.evidence, proof: al.proof });
    if (mo) out.push({ t: "reading", side: "more", label: LABELS[code].more, texts: mo.facets.map((f) => dr(`facet.${f.key}.more`, FACET_TEXTS[f.key].more)), facets: mo.facets.map((f) => f.key), evidence: mo.evidence, proof: mo.proof });
    if (!nuanceShown && al && mo && al.facets.some((f) => mo.facets.includes(f))) {
      nuanceShown = true;
      out.push({ t: "text", label: null, text: dr("nuance", NUANCE_TEXT) });
    }
    if (!al && !mo) out.push(...fallback(null, null));
    return [...out, ...exercise(fixed(code))];
  };

  // Composed now, in report order, so that the one-time fallback (B4) goes to the first rubrique that needs it.
  const dimensionBlocks = Object.fromEntries(DIMENSIONS.map((d) => [d, dimensionRubrique(d)])) as Record<Dimension, Block[]>;

  const crossingsOf = (rub: "07" | "08"): Block[] =>
    it.crossings
      .filter((c) => CROSSINGS_BY_RUBRIQUE[rub].includes(c.crossingCode))
      .map((c) => ({
        t: "crossing" as const,
        code: c.crossingCode,
        direction: c.direction,
        text: b04(`crossings.${c.crossingCode}.${c.direction}`, LIBRARY.crossings[c.crossingCode as keyof typeof LIBRARY.crossings][c.direction]),
        evidence: [...c.evidence],
        proof: c.proofLevel,
      }));

  // ---- 07 Image renvoyée ---------------------------------------------------------------------------
  const r07: Block[] = [];
  {
    const side = (qs: readonly QuestionId[], v: Band) => qs.filter((q) => b[q] === v);
    const mH = side(IMAGE_SIDES.message, "H"), iH = side(IMAGE_SIDES.interlocuteur, "H");
    const mB = side(IMAGE_SIDES.message, "L"), iB = side(IMAGE_SIDES.interlocuteur, "L");
    const highs = [...mH, ...iH];
    const alreadyOk = highs.length >= 2 && mH.length >= 1 && iH.length >= 1;
    const proof: Proof = highs.length >= 3 ? "SUFFISANT" : "NUANCE";
    if (alreadyOk && proof === "SUFFISANT") r07.push({ t: "opening", text: dr("image.openAlready", IMAGE.openAlready), evidence: highs, proof });
    if (alreadyOk) r07.push({ t: "reading", side: "already", label: LABELS["07"].already, texts: [dr("image.already", IMAGE.already)], facets: ["message", "interlocuteur"], evidence: highs, proof });
    // A contrast only if one side is clearly high and the other clearly low (never a single answer).
    if (mH.length >= 2 && iB.length >= 2) r07.push({ t: "reading", side: "more", label: LABELS["07"].more, texts: [dr("image.messageAhead", IMAGE.messageAhead)], facets: ["message>interlocuteur"], evidence: [...mH, ...iB], proof: "NUANCE" });
    else if (iH.length >= 2 && mB.length >= 2) r07.push({ t: "reading", side: "more", label: LABELS["07"].more, texts: [dr("image.listenerAhead", IMAGE.listenerAhead)], facets: ["interlocuteur>message"], evidence: [...iH, ...mB], proof: "NUANCE" });
    r07.push(...crossingsOf("07"));
    if (!r07.length) r07.push(...fallback(null, null));
    r07.push(...exercise(fixed("07")));
  }

  // ---- 08 Enjeux qui augmentent --------------------------------------------------------------------
  const r08: Block[] = [];
  {
    const list = (qs: QuestionId[]) => {
      const names = qs.map((q) => STAKES.situations[q]);
      return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
    };
    const hs = STAKES_QUESTIONS.filter((q) => b[q] === "H"), ls = STAKES_QUESTIONS.filter((q) => b[q] === "L");
    if (hs.length >= 3) r08.push({ t: "opening", text: dr("stakes.openAlready", STAKES.openAlready), evidence: hs, proof: "SUFFISANT" });
    if (hs.length >= 2) r08.push({ t: "reading", side: "already", label: LABELS["08"].already, texts: [dr(`stakes.already.${hs.join("+")}`, STAKES.already(list(hs)))], facets: hs, evidence: hs, proof: hs.length >= 3 ? "SUFFISANT" : "NUANCE" });
    if (ls.length >= 2) r08.push({ t: "reading", side: "more", label: LABELS["08"].more, texts: [dr(`stakes.more.${ls.join("+")}`, STAKES.more(list(ls)))], facets: ls, evidence: ls, proof: ls.length >= 3 ? "SUFFISANT" : "NUANCE" });
    r08.push(...crossingsOf("08"));
    if (!r08.length) r08.push(...fallback(null, null));
    r08.push(...exercise(fixed("08")));
  }

  // ---- 09 Forces distinctives ----------------------------------------------------------------------
  const r09: Block[] = [];
  {
    const first = it.resources.find((r) => r.proofLevel === "SUFFISANT");
    if (first) r09.push({ t: "opening", text: dr(`resource.open.${first.dimension}`, RESOURCE.open[first.dimension]), evidence: [...first.evidence], proof: "SUFFISANT" });
    // The library has one text per category: two resources of the same category print it once (no repetition).
    const shown = new Set<string>();
    for (const r of it.resources) {
      const lib = LIBRARY.resources[r.resourceCode];
      const firstOfCategory = !shown.has(r.resourceCode);
      shown.add(r.resourceCode);
      r09.push({
        t: "resource",
        code: r.resourceCode,
        dimension: r.dimension,
        title: b04(`resources.${r.resourceCode}.title`, lib.title),
        texts: [...(firstOfCategory ? [b04(`resources.${r.resourceCode}.text`, lib.text)] : []), dr(`resource.variant.${r.dimension}`, RESOURCE.variant[r.dimension])],
        use: [...(firstOfCategory ? [b04(`resources.${r.resourceCode}.lead`, lib.lead)] : []), dr(`resource.use.${r.dimension}`, RESOURCE.use[r.dimension])],
        evidence: [...r.evidence],
        proof: r.proofLevel,
      });
    }
    if (!it.resources.length) r09.push(...fallback("resource.fallback", RESOURCE.fallback));
    if (it.resources.length || opt.exerciseWhenEmpty) r09.push(...exercise(fixed("09")));
  }

  // ---- 10 Ce qui peut freiner (B2: no engine output exists; « facets » rule is PROPOSÉ) --------------
  type Point = { dimension: Dimension; evidence: QuestionId[]; proof: Proof };
  const points: Point[] = [];
  if (opt.vigilanceSource === "facets") {
    for (const d of DIMENSIONS) {
      const facets = FACETS_V4.filter((f) => f.dimension === d);
      const lowsByFacet = facets.map((f) => f.questions.filter((q) => b[q] === "L"));
      const lows = lowsByFacet.flat();
      const same = lowsByFacet.some((l) => l.length >= READING_RULE.sameFacet);
      if (!same && lows.length < READING_RULE.dimension) continue; // several concordant answers, never a score
      points.push({ dimension: d, evidence: lows, proof: same && !hetero(d) ? "SUFFISANT" : "NUANCE" });
    }
    points.sort((x, y) => (x.proof === y.proof ? 0 : x.proof === "SUFFISANT" ? -1 : 1) || y.evidence.length - x.evidence.length || DIMENSIONS.indexOf(x.dimension) - DIMENSIONS.indexOf(y.dimension));
    points.splice(opt.maxVigilance);
  }
  const r10: Block[] = [];
  {
    if (points[0]?.proof === "SUFFISANT") r10.push({ t: "opening", text: dr(`vigilance.open.${points[0].dimension}`, VIGILANCE.open[points[0].dimension]), evidence: points[0].evidence, proof: "SUFFISANT" });
    const support = it.resources[0] ?? null;
    for (const [i, p] of points.entries()) {
      const understand = [dr(`vigilance.understand.${p.dimension}`, VIGILANCE.understand[p.dimension])];
      if (support && i === 0) understand.push(dr("vigilance.support", VIGILANCE.support(DIMENSION_NAMES[support.dimension])));
      r10.push({ t: "vigilance", dimension: p.dimension, constat: dr(`vigilance.constat.${p.dimension}`, VIGILANCE.constat[p.dimension]), understand, evidence: p.evidence, proof: p.proof });
    }
    if (!points.length) r10.push(...fallback("vigilance.fallback", VIGILANCE.fallback));
    if (points.length || opt.exerciseWhenEmpty) r10.push(...exercise(fixed("10")));
  }

  // ---- 11 Potentiel d’évolution --------------------------------------------------------------------
  const r11: Block[] = [];
  {
    const primary = it.axes.find((a) => a.priority === "primary");
    if (primary?.proofLevel === "SUFFISANT") r11.push({ t: "opening", text: dr(`axis.open.${primary.axisCode}`, AXIS.open(primary.title)), evidence: [...primary.evidence], proof: "SUFFISANT" });
    const supportShown = new Set<string>();
    for (const a of it.axes) {
      const lib = LIBRARY.axes[a.axisCode as keyof typeof LIBRARY.axes];
      const consolidation = opt.consolidationLabel && cfg.code === "DEVELOPED";
      // The same supporting resource is named once, on the first axis it supports (no repetition).
      const res = a.supportingResource && !supportShown.has(a.supportingResource) ? it.resources.find((r) => r.facet === a.supportingResource) : null;
      if (res) supportShown.add(res.facet);
      r11.push({
        t: "axis",
        code: a.axisCode,
        priority: a.priority,
        label: consolidation ? AXIS.consolidation : a.priority === "primary" ? LABELS["11"].primary : LABELS["11"].complementary,
        tag: a.proofLevel === "NUANCE" ? AXIS.nuance : null,
        title: b04(`axes.${a.axisCode}.title`, lib.title),
        parts: (["constat", "enjeu", "levier", "perspective"] as const).map((k) => ({ label: k.charAt(0).toUpperCase() + k.slice(1), text: b04(`axes.${a.axisCode}.${k}`, lib[k]) })),
        support: res ? dr("axis.support", AXIS.support(DIMENSION_NAMES[res.dimension])) : null,
        evidence: [...a.evidence],
        proof: a.proofLevel,
      });
    }
    if (!it.axes.length) r11.push(...fallback("emptyAxes", EMPTY_TEXTS.axes));
    if (it.axes.length || opt.exerciseWhenEmpty) r11.push(...exercise(fixed("11")));
  }

  // ---- 12 Signature et prochaine étape ------------------------------------------------------------
  const r12: Block[] = [];
  {
    // Convergent elements: kept resources first, then well-supported « already » readings — one per dimension.
    const elements: { d: Dimension; evidence: QuestionId[] }[] = [];
    for (const r of it.resources) if (!elements.some((e) => e.d === r.dimension)) elements.push({ d: r.dimension, evidence: [...r.evidence] });
    for (const d of DIMENSIONS) if (already[d]?.proof === "SUFFISANT" && !elements.some((e) => e.d === d)) elements.push({ d, evidence: already[d]!.evidence });
    const els = elements.slice(0, 3);
    if (els.length >= 2) {
      r12.push({ t: "opening", text: dr(`signature.open.${els[0].d}.${els[1].d}`, SIGNATURE.open(SIGNATURE.shortLabel[els[0].d], SIGNATURE.shortLabel[els[1].d])), evidence: uniq(els.flatMap((e) => e.evidence)), proof: "SUFFISANT" });
      const [x, y, z] = els.map((e) => SIGNATURE.fragments[e.d]);
      const sentence = z ? `J’apporte ${x.contribution} grâce à ${y.maniere}, avec une attention particulière à ${z.repere}.` : `J’apporte ${x.contribution} grâce à ${y.maniere}.`;
      r12.push({ t: "signature", sentence: dr(`signature.${els.map((e) => e.d).join("+")}`, sentence), template: null, after: b04("fixed.afterSignature", LIBRARY.fixed.afterSignature), elements: els.map((e) => e.d), evidence: uniq(els.flatMap((e) => e.evidence)) });
    } else {
      r12.push({ t: "signature", sentence: null, template: br("signature.openTemplate", SIGNATURE_TEXTS.openTemplate), after: null, elements: els.map((e) => e.d), evidence: [] });
    }
    const primary = it.axes.find((a) => a.priority === "primary");
    const next = primary
      ? br("nextStep.fromAxis", NEXT_STEP_TEXTS.fromAxis(primary.title))
      : points[0]
        ? dr("nextStep.fromVigilance", SIGNATURE.nextFromVigilance(DIMENSION_NAMES[points[0].dimension]))
        : br("nextStep.chooseFacet", NEXT_STEP_TEXTS.chooseFacet);
    r12.push({ t: "text", label: LABELS["12"].next, text: next });
    const open = input.openAnswer?.trim();
    if (open && opt.openAnswer === "quoted") r12.push({ t: "quote", intro: dr("signature.openAnswerIntro", SIGNATURE.openAnswerIntro), text: open });
    const offer = chooseRecommendation(input.openAnswer, it);
    if (offer) {
      const o = OFFERS[offer];
      r12.push({ t: "recommendation", offer, name: o.name, text: br(`offers.${offer}`, o.text), ctaLabel: NEXT_STEP_TEXTS.ctaLabel, ctaUrl: input.bookingUrl, ctaNote: br("nextStep.ctaNote", NEXT_STEP_TEXTS.ctaNote) });
    }
    r12.push({ t: "text", label: null, text: b04("fixed.transition", LIBRARY.fixed.transition) });
    r12.push(...exercise(fixed("12")));
  }

  const byCode: Record<string, Block[]> = {
    "01": r01,
    "02": dimensionBlocks.D1,
    "03": dimensionBlocks.D2,
    "04": dimensionBlocks.D3,
    "05": dimensionBlocks.D4,
    "06": dimensionBlocks.D5,
    "07": r07,
    "08": r08,
    "09": r09,
    "10": r10,
    "11": r11,
    "12": r12,
  };
  const rubriques: Rubrique[] = RUBRIQUES.map((r) => ({ code: r.code, title: r.title, intro: r.intro, enjeu: r.enjeu, blocks: byCode[r.code] }));

  const report: Omit<ReportV4, "qc"> = {
    versions: {
      report: REPORT_V4_VERSION,
      annex05: ANNEX05_VERSION,
      library: LIBRARY_VERSION,
      drafts: DRAFTS_V4_VERSION,
      interpretationEngine: it.meta.interpretationEngineVersion,
      scoringEngine: result.scoringEngineVersion,
      questionnaire: result.questionnaireVersion,
    },
    firstName: input.firstName?.trim() || null,
    intro: b04("fixed.intro", LIBRARY.fixed.intro),
    method: b04("fixed.method", LIBRARY.fixed.method),
    rubriques,
    draftsUsed: uniq(textsOf(rubriques).filter((t) => t.source === "DRAFT" || t.source === "BR").map((t) => t.key)),
    options: opt,
  };
  return { ...report, qc: checkReportV4(report, it) };
}

// ---------------------------------------------------------------------------
// Quality control (blocking pattern of editorial.ts, extended to the 12 rubriques — mapping §5)
// ---------------------------------------------------------------------------

export function textsOf(rubriques: Rubrique[]): Text[] {
  const out: Text[] = [];
  for (const r of rubriques)
    for (const bl of r.blocks) {
      switch (bl.t) {
        case "opening":
        case "transition":
        case "text":
        case "crossing":
        case "fallback":
          out.push(bl.text);
          break;
        case "configuration":
          out.push(bl.title, ...bl.texts);
          break;
        case "reading":
          out.push(...bl.texts);
          break;
        case "resource":
          out.push(bl.title, ...bl.texts, ...bl.use);
          break;
        case "vigilance":
          out.push(bl.constat, ...bl.understand);
          break;
        case "axis":
          out.push(bl.title, ...bl.parts.map((p) => p.text), ...(bl.support ? [bl.support] : []));
          break;
        case "signature":
          for (const t of [bl.sentence, bl.template, bl.after]) if (t) out.push(t);
          break;
        case "recommendation":
          out.push(bl.text, bl.ctaNote);
          break;
        case "quote":
          out.push(bl.intro);
          break;
      }
    }
  return out;
}

const FORBIDDEN = [/vous devez/i, /il faut absolument/i, /vous devriez/i, /faiblesse/i, /vous manquez/i, /vous n.êtes pas capable/i, /coaching/i, /€|\bprix\b/i, /\{[a-z_]+\}/i, /\bQ\d\d\b/, /diagnostic/i];
/** RPT-43: wordings centred on the counter-objective — a warning, the reviewer decides. */
const COUNTER_GOAL = [/\bne plus\b/i, /\bcesser de\b/i, /\barrêter de\b/i];

/** Answers each rubrique may cite. */
function allowedEvidence(code: string): Set<QuestionId> | null {
  const dimOf = Object.entries({ "02": "D1", "03": "D2", "04": "D3", "05": "D4", "06": "D5" }).find(([c]) => c === code)?.[1];
  if (dimOf) return new Set(QUESTION_IDS.filter((q) => QUESTION_DIMENSIONS[q] === dimOf));
  if (code === "07") return new Set(QUESTION_IDS.filter((q) => ["D1", "D2", "D3", "D4"].includes(QUESTION_DIMENSIONS[q]))); // Q09 Q12 Q13 Q14 Q27 + C01/C02 dimensions
  if (code === "08") return new Set(QUESTION_IDS.filter((q) => ["D1", "D3", "D5"].includes(QUESTION_DIMENSIONS[q]))); // Q17 Q19 Q29 Q30 + C03/C04 dimensions
  return null;
}

export function checkReportV4(r: Omit<ReportV4, "qc">, it: Interpretation): { ok: boolean; issues: string[]; warnings: string[] } {
  const issues: string[] = [];
  const warnings: string[] = [];

  // RPT-24 / RPT-25: 12 rubriques, exact order, fixed texts identical to Annexe 05.
  if (r.rubriques.length !== 12) issues.push("Le rapport doit compter douze rubriques.");
  r.rubriques.forEach((x, i) => {
    const ref = RUBRIQUES[i];
    if (!ref || x.code !== ref.code || x.title !== ref.title) issues.push(`Rubrique ${i + 1} : titre ou ordre non conforme.`);
    else if (x.intro !== ref.intro || x.enjeu !== ref.enjeu) issues.push(`Rubrique ${ref.code} : introduction ou enjeu différent de l’Annexe 05.`);
  });
  if (r.intro.text !== GENERAL.intro) issues.push("Introduction générale différente de l’Annexe 05 §6.");

  const blocks = (code: string) => r.rubriques.find((x) => x.code === code)?.blocks ?? [];
  const all = r.rubriques.flatMap((x) => x.blocks.map((bl) => ({ code: x.code, bl })));

  // Caps and placement (RPT-31, RPT-33, RPT-35).
  const res = all.filter((x) => x.bl.t === "resource");
  const axes = all.filter((x) => x.bl.t === "axis");
  const cross = all.filter((x) => x.bl.t === "crossing");
  if (res.length > 2 || res.some((x) => x.code !== "09")) issues.push("Ressources : deux au maximum, en rubrique 09 seulement.");
  if (axes.length > 2 || axes.some((x) => x.code !== "11") || axes.filter((x) => x.bl.t === "axis" && x.bl.priority === "primary").length > 1) issues.push("Axes : deux au maximum (un prioritaire), en rubrique 11 seulement.");
  if (cross.length > 2) issues.push("Plus de deux croisements.");
  for (const x of cross) if (x.bl.t === "crossing" && !CROSSINGS_BY_RUBRIQUE[x.code as "07" | "08"]?.includes(x.bl.code)) issues.push(`Croisement ${x.bl.code} hors de sa rubrique (${x.code}).`);
  // Nothing forced: what is shown is exactly what the engine kept.
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
  if (!same(res.map((x) => (x.bl.t === "resource" ? `${x.bl.code}.${x.bl.dimension}` : "")), it.resources.map((x) => `${x.resourceCode}.${x.dimension}`))) issues.push("Ressources différentes de celles du moteur 03.");
  if (!same(axes.map((x) => (x.bl.t === "axis" ? x.bl.code : "")), it.axes.map((x) => x.axisCode))) issues.push("Axes différents de ceux du moteur 03.");
  if (!same(cross.map((x) => (x.bl.t === "crossing" ? x.bl.code : "")).sort(), it.crossings.map((x) => x.crossingCode).sort())) issues.push("Croisements différents de ceux du moteur 03.");
  if (blocks("12").filter((bl) => bl.t === "recommendation").length > 1) issues.push("Plus d’une recommandation.");
  if (blocks("01").some((bl) => bl.t === "exercise")) issues.push("La rubrique 01 ne reçoit pas d’exercice.");

  // Traceability (Note §4): every personal block rests on at least two answers, inside its rubrique's scope.
  for (const { code, bl } of all) {
    if (!("evidence" in bl) || bl.t === "signature") continue;
    if (bl.evidence.length < 2) issues.push(`Rubrique ${code} : bloc « ${bl.t} » appuyé sur moins de deux réponses.`);
    const allowed = allowedEvidence(code);
    if (allowed && bl.evidence.some((q) => !allowed.has(q))) issues.push(`Rubrique ${code} : preuve hors du périmètre de la rubrique.`);
  }
  const sig = blocks("12").find((bl) => bl.t === "signature");
  if (sig?.t === "signature" && sig.sentence && (sig.elements.length < 2 || sig.evidence.length < 2)) issues.push("Signature sans deux éléments convergents.");

  // Wording rules (RPT-43, RPT-45) and no score in rubriques 02–12.
  const texts = textsOf(r.rubriques);
  for (const t of texts) {
    for (const f of FORBIDDEN) if (f.test(t.text)) issues.push(`Formulation interdite (${f}) : « ${t.text.slice(0, 60)}… »`);
    for (const f of COUNTER_GOAL) if (f.test(t.text)) warnings.push(`Formulation centrée sur le contre-objectif (${f}) : « ${t.text.slice(0, 60)}… »`);
  }
  for (const x of r.rubriques.filter((x) => x.code !== "01"))
    for (const t of textsOf([x])) if (/\b\d{1,3}[,.]\d\b|\/ ?100\b/.test(t.text)) issues.push(`Rubrique ${x.code} : un score apparaît dans le texte.`);
  const seen = new Map<string, number>();
  for (const t of texts.filter((t) => t.text.length > 80)) seen.set(t.text, (seen.get(t.text) ?? 0) + 1);
  for (const [t, n] of seen) if (n > 1) issues.push(`Texte répété : « ${t.slice(0, 50)}… »`);

  // B9: drafts are always listed; blocking only if the option says so.
  if (r.draftsUsed.length) (r.options.blockDrafts ? issues : warnings).push(`${r.draftsUsed.length} texte(s) en brouillon, à valider par Jérémy Galéa.`);

  return { ok: issues.length === 0, issues, warnings };
}
