import type { Dimension, QuestionId } from "@/lib/revelateur/scoring";

/**
 * Parameters of the V4 editorial layer (docs/supervisor/MAPPING-RAPPORT-V4.md §2–§3).
 *
 * Nothing here changes the scoring (document 02) or the interpretation engine (document 03): these
 * rules only decide which WORDINGS of the report are shown, from the stored individual answers.
 * Everything marked PROPOSÉ is not in the annexes and must be validated by Jérémy Galéa (point B1).
 * The OPTIONS are provisional defaults for the open points B2–B9: each can be switched without code
 * changes elsewhere, and none of them is a decision.
 */
export const PARAMS_V4_STATUS = "PROPOSÉ — à valider par Jérémy Galéa" as const;

export type FacetV4 = { key: string; dimension: Dimension; questions: QuestionId[] };

/** PROPOSÉ (B1) — reading facets of rubriques 02 to 06, three per dimension. */
export const FACETS_V4: readonly FacetV4[] = [
  { key: "D1.QUALITES", dimension: "D1", questions: ["Q01", "Q03", "Q21"] },
  { key: "D1.CONTRIBUTION", dimension: "D1", questions: ["Q02"] },
  { key: "D1.SINGULARITE", dimension: "D1", questions: ["Q04", "Q22"] },
  { key: "D2.IDEES", dimension: "D2", questions: ["Q05", "Q07"] },
  { key: "D2.PLACE", dimension: "D2", questions: ["Q06", "Q23"] },
  { key: "D2.PRIORITES", dimension: "D2", questions: ["Q08", "Q24"] },
  { key: "D3.PRESENTER", dimension: "D3", questions: ["Q09", "Q25"] },
  { key: "D3.CONCRET", dimension: "D3", questions: ["Q10", "Q11"] },
  { key: "D3.STRUCTURER", dimension: "D3", questions: ["Q12", "Q26"] },
  { key: "D4.CONFIANCE", dimension: "D4", questions: ["Q13", "Q27"] },
  { key: "D4.AJUSTEMENT", dimension: "D4", questions: ["Q14", "Q16", "Q28"] },
  { key: "D4.IDEES", dimension: "D4", questions: ["Q15"] },
  { key: "D5.ENJEU", dimension: "D5", questions: ["Q17", "Q19", "Q29"] },
  { key: "D5.COHERENCE", dimension: "D5", questions: ["Q18", "Q20"] },
  { key: "D5.IMPREVU", dimension: "D5", questions: ["Q30"] },
];

/**
 * PROPOSÉ (B1) — proof thresholds of the « two readings ». Counts are of corrected answers in a band
 * (H = 4–5, V = 3, B = 1–2). A V answer alone never counts.
 *   SUFFISANT: ≥ sameFacet answers of the band in one facet, or ≥ dimension answers in the dimension.
 *   NUANCÉ:    exactly 2 answers on different facets, or (« more » side) 1 B + 1 V in one facet.
 *   Otherwise the block is omitted. A heterogeneous dimension is NUANCÉ at most.
 */
export const READING_RULE = { sameFacet: 2, dimension: 3, minimum: 2 } as const;

/** PROPOSÉ — rubrique 07: the two sides compared (Annexe 05: Q09, Q12, Q13, Q14, Q27). */
export const IMAGE_SIDES = { message: ["Q09", "Q12"], interlocuteur: ["Q13", "Q14", "Q27"] } as const satisfies Record<string, QuestionId[]>;

/** Rubrique 08: the four situations explored (Annexe 05: Q17, Q19, Q29, Q30). Situations are grouped, never read one answer at a time. */
export const STAKES_QUESTIONS: readonly QuestionId[] = ["Q17", "Q19", "Q29", "Q30"];

/** Questions each rubrique may cite as evidence (02–06 = its dimension; 07, 08 = Annexe 05 + crossing dimensions). */
export const CROSSINGS_BY_RUBRIQUE: Record<"07" | "08", readonly string[]> = { "07": ["C01", "C02"], "08": ["C03", "C04"] };

export type OptionsV4 = {
  /** B2 — source of the rubrique 10 points: « facets » = ≥ 2 B answers in one facet (or ≥ 3 in a dimension); « none » = no point shown. */
  vigilanceSource: "facets" | "none";
  /** B2 — cap on rubrique 10 points (the annex says « ne pas multiplier » without a number). */
  maxVigilance: number;
  /** B4 — « noEvidenceOnce »: the approved fallback (doc 04 §3.5) at most once, other empty blocks omitted; « perRubrique »: draft fallbacks per rubrique. */
  fallback: "noEvidenceOnce" | "perRubrique";
  /** B5 — show the exercise when the rubrique has no personal element (09 without resource, 10 without point, 11 without axis). */
  exerciseWhenEmpty: boolean;
  /** B6 — open answer in rubrique 12: « hidden » (context for the recommendation only) or « quoted » verbatim. */
  openAnswer: "hidden" | "quoted";
  /** B8 — rubrique 01 profile text: « short » = title + text; « full » = + déclic and perspective. */
  profileText: "short" | "full";
  /** A3 — label an axis kept in a « développée » configuration as « axe de consolidation » in rubrique 11. */
  consolidationLabel: boolean;
  /** B9 — the quality control blocks any report that still contains a draft text. */
  blockDrafts: boolean;
};

/** Provisional defaults: none of them is a decision (see MAPPING-RAPPORT-V4.md §8). */
export const DEFAULT_OPTIONS_V4: OptionsV4 = {
  vigilanceSource: "facets",
  maxVigilance: 2,
  fallback: "noEvidenceOnce",
  exerciseWhenEmpty: true,
  openAnswer: "hidden",
  profileText: "short",
  consolidationLabel: false,
  blockDrafts: false,
};

/** Block headings — VERBATIM from Annexe 05 V4 §4 bis.4. */
export const LABELS = {
  "01": { configuration: "Configuration", cartographie: "Cartographie", lecture: "Lecture d’ensemble" },
  "02": { already: "Ce que vous avez déjà appris à reconnaître", more: "Ce que vous pourriez davantage reconnaître" },
  "03": { already: "Ce que vous affirmez déjà", more: "Ce que vous pourriez davantage affirmer" },
  "04": { already: "Ce que vous parvenez déjà à faire comprendre", more: "Ce qui pourrait gagner en clarté" },
  "05": { already: "Ce que vous apportez déjà dans vos relations", more: "Ce qui pourrait enrichir davantage vos échanges" },
  "06": { already: "Ce que vous parvenez déjà à mettre en action", more: "Ce qui pourrait prendre davantage forme dans vos actions" },
  "07": { already: "Ce que votre communication exprime déjà", more: "Ce qui pourrait gagner en cohérence" },
  "08": { already: "Ce que vous parvenez déjà à mobiliser", more: "Ce qui pourrait être davantage mobilisé" },
  "09": { resource: "Ressource(s) retenue(s)", use: "Ce que cette ressource peut vous permettre" },
  "10": { point: "Point(s) de vigilance", understand: "Comprendre pour faire évoluer" },
  "11": { primary: "Axe prioritaire", complementary: "Axe complémentaire" },
  "12": { signature: "Votre signature de valeur", next: "Votre prochaine étape", recommendation: "Recommandation JG®" },
} as const;

export const DIMENSION_RUBRIQUE: Record<Dimension, "02" | "03" | "04" | "05" | "06"> = { D1: "02", D2: "03", D3: "04", D4: "05", D5: "06" };
