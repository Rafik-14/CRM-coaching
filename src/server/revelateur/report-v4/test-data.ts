import { DIMENSIONS, QUESTION_DIMENSIONS, QUESTION_IDS, REVERSED_QUESTIONS, type Dimension, type RawAnswers } from "@/lib/revelateur/scoring";

/**
 * FICTIONAL data for the V4 tests, the recette (Annexe 06 V4) and the demo PDFs. No real participant.
 * Answers are given as CORRECTED values per dimension, in the canonical question order of the dimension
 * (D1 = Q01 Q02 Q03 Q04 Q21 Q22, D2 = Q05 Q06 Q07 Q08 Q23 Q24, …); `toRaw` applies the reversal of Q03,
 * Q07, Q11 and Q19 so the stored raw answers are realistic.
 */
export type ByDim = Record<Dimension, number[]>;

export function toRaw(by: ByDim): RawAnswers {
  const out = {} as RawAnswers;
  for (const d of DIMENSIONS) QUESTION_IDS.filter((q) => QUESTION_DIMENSIONS[q] === d).forEach((q, i) => (out[q] = REVERSED_QUESTIONS.has(q) ? 6 - by[d][i] : by[d][i]));
  return out;
}

/** Reference data sets T01–T08 of annexe 02 §13 (corrected totals per dimension). */
export const T_TOTALS = {
  T01: [18, 18, 18, 18, 18], T02: [12, 24, 24, 24, 24], T03: [12, 13, 24, 24, 24], T04: [12, 13, 13, 24, 24],
  T05: [21, 24, 22, 23, 24], T06: [21, 26, 24, 25, 26], T07: [12, 16, 21, 24, 25], T08: [12, 16, 18, 24, 24],
} as const;
export function fromTotals(totals: readonly number[]): ByDim {
  const by = {} as ByDim;
  DIMENSIONS.forEach((d, di) => {
    const base = Math.floor(totals[di] / 6), extra = totals[di] - base * 6;
    by[d] = [0, 1, 2, 3, 4, 5].map((i) => base + (i >= 6 - extra ? 1 : 0));
  });
  return by;
}

/** Deterministic pseudo-random answer sets (same seed ⇒ same sets on every machine). */
export function randomSets(count: number, seed = 12345): ByDim[] {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const out: ByDim[] = [];
  for (let k = 0; k < count; k++) {
    const by = {} as ByDim;
    for (const d of DIMENSIONS) {
      const base = 1 + rnd() * 4;
      by[d] = [0, 1, 2, 3, 4, 5].map(() => Math.max(1, Math.min(5, Math.round(base + (rnd() - 0.5) * 2.6))));
    }
    out.push(by);
  }
  return out;
}

export type DemoCase = { slug: string; title: string; firstName: string | null; openAnswer: string | null; answers: ByDim };

/** The 8 demo reports asked by the Note d'implémentation §8 (fictional data). */
export const DEMO_CASES: DemoCase[] = [
  {
    slug: "01-equilibre",
    title: "Cas équilibré",
    firstName: "Alex",
    openAnswer: null,
    answers: { D1: [4, 3, 4, 2, 3, 3], D2: [3, 4, 3, 3, 2, 4], D3: [3, 3, 4, 3, 3, 3], D4: [4, 4, 3, 2, 3, 3], D5: [3, 3, 3, 4, 3, 3] },
  },
  {
    slug: "02-configuration-plurielle",
    title: "Configuration plurielle",
    firstName: "Sam",
    openAnswer: "Je ne sais pas trop, j'aimerais avancer.",
    answers: { D1: [3, 3, 5, 4, 5, 4], D2: [1, 1, 2, 2, 2, 1], D3: [1, 1, 1, 1, 2, 3], D4: [1, 3, 1, 2, 2, 1], D5: [1, 1, 2, 2, 1, 1] },
  },
  {
    slug: "03-profil-06",
    title: "Profil 06 — La Valeur incarnée",
    firstName: null,
    openAnswer: null,
    answers: { D1: [4, 4, 5, 3, 3, 5], D2: [5, 3, 4, 3, 3, 5], D3: [4, 3, 4, 2, 5, 4], D4: [3, 3, 3, 4, 4, 4], D5: [4, 4, 4, 3, 4, 2] },
  },
  {
    slug: "04-sans-ressource",
    title: "Sans ressource retenue",
    firstName: "Dominique",
    openAnswer: "Mieux comprendre ce qui me distingue et le mettre en mots.",
    answers: { D1: [1, 1, 1, 1, 1, 1], D2: [4, 5, 3, 4, 4, 3], D3: [3, 1, 2, 3, 2, 3], D4: [4, 3, 3, 4, 4, 4], D5: [2, 2, 2, 3, 1, 3] },
  },
  {
    slug: "05-sans-axe",
    title: "Sans axe retenu",
    firstName: "Claude",
    openAnswer: null,
    answers: { D1: [5, 4, 4, 5, 5, 5], D2: [4, 4, 5, 5, 5, 4], D3: [5, 4, 5, 4, 2, 3], D4: [2, 4, 2, 3, 4, 4], D5: [5, 5, 4, 4, 5, 4] },
  },
  {
    slug: "06-contradictions",
    title: "Réponses contrastées (contradictions)",
    firstName: "Lou",
    openAnswer: "Prendre ma place dans ma nouvelle équipe.",
    answers: { D1: [2, 2, 4, 3, 2, 2], D2: [3, 1, 1, 1, 2, 1], D3: [2, 3, 2, 3, 4, 4], D4: [2, 4, 4, 3, 3, 2], D5: [4, 2, 4, 4, 3, 2] },
  },
  {
    slug: "07-court",
    title: "Rapport court (aucune tendance nette)",
    firstName: null,
    openAnswer: null,
    answers: { D1: [3, 3, 3, 3, 3, 3], D2: [3, 3, 3, 3, 3, 3], D3: [3, 3, 3, 3, 3, 3], D4: [3, 3, 3, 3, 3, 3], D5: [3, 3, 3, 3, 3, 3] },
  },
  {
    slug: "08-dense",
    title: "Rapport dense (2 ressources, 2 axes, 2 croisements)",
    firstName: "Camille",
    openAnswer: "Je voudrais préparer un entretien important et mieux présenter ma valeur.",
    answers: { D1: [2, 3, 1, 3, 1, 3], D2: [2, 1, 2, 3, 3, 3], D3: [5, 5, 4, 4, 4, 5], D4: [4, 4, 4, 4, 5, 4], D5: [2, 1, 2, 1, 1, 2] },
  },
];

/** Answer sets that make the engine keep each crossing in each direction (found by search on randomSets). */
export const CROSSING_CASES: Record<string, ByDim> = {
  "C01.positive": { D1: [4, 5, 5, 4, 3, 4], D2: [4, 3, 2, 4, 4, 4], D3: [1, 2, 3, 2, 2, 3], D4: [4, 4, 4, 4, 4, 4], D5: [2, 1, 1, 3, 2, 2] },
  "C01.negative": { D1: [2, 3, 1, 3, 1, 3], D2: [2, 1, 2, 3, 3, 3], D3: [5, 5, 4, 4, 4, 5], D4: [4, 4, 4, 4, 5, 4], D5: [2, 1, 2, 1, 1, 2] },
  "C02.positive": { D1: [4, 3, 4, 2, 3, 4], D2: [4, 4, 5, 5, 3, 5], D3: [2, 1, 2, 1, 1, 1], D4: [4, 2, 1, 2, 2, 3], D5: [1, 1, 1, 1, 2, 1] },
  "C02.negative": { D1: [4, 3, 4, 4, 5, 5], D2: [1, 1, 1, 2, 1, 2], D3: [5, 5, 4, 4, 5, 3], D4: [4, 4, 4, 3, 5, 5], D5: [2, 1, 2, 2, 2, 1] },
  "C03.positive": { D1: [2, 3, 1, 3, 1, 3], D2: [2, 1, 2, 3, 3, 3], D3: [5, 5, 4, 4, 4, 5], D4: [4, 4, 4, 4, 5, 4], D5: [2, 1, 2, 1, 1, 2] },
  "C03.negative": { D1: [2, 2, 2, 3, 3, 3], D2: [2, 1, 1, 1, 1, 1], D3: [1, 1, 3, 1, 2, 1], D4: [3, 5, 4, 4, 4, 5], D5: [4, 5, 4, 5, 5, 5] },
  "C04.positive": { D1: [3, 4, 5, 4, 4, 3], D2: [5, 5, 5, 4, 5, 4], D3: [3, 3, 4, 4, 4, 2], D4: [3, 3, 2, 3, 4, 4], D5: [2, 4, 2, 2, 2, 2] },
  "C04.negative": { D1: [1, 2, 1, 1, 2, 1], D2: [4, 3, 3, 3, 4, 3], D3: [4, 5, 3, 3, 5, 5], D4: [2, 4, 3, 4, 4, 3], D5: [5, 5, 5, 3, 5, 4] },
};
