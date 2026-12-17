/**
 * Generates the 8 demo reports of the V4 Révélateur (Note d'implémentation §8) from FICTIONAL answers,
 * with, for each one, a trace file: every personalised sentence, its source and the answers that support it.
 *
 *   npx tsx scripts/report-v4-demos.ts <output folder>
 *
 * Nothing is sent and nothing is written to the database.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { QUESTION_IDS, scoreAnswers } from "../src/lib/revelateur/scoring";
import { interpret } from "../src/server/revelateur/interpretation";
import type { Block } from "../src/server/revelateur/report-v4/compose";
import { renderReportV4Pdf } from "../src/server/revelateur/report-v4/render";
import {
  DEMO_CASES,
  toRaw,
} from "../src/server/revelateur/report-v4/test-data";

const OWNERSHIP =
  "© Jérémy Galéa — Méthode JG® — Outil propriétaire. Exemple fictif.";
const out = process.argv[2];
if (!out)
  throw new Error("usage: npx tsx scripts/report-v4-demos.ts <output folder>");
mkdirSync(out, { recursive: true });

function describeBlock(b: Block): string {
  const ev =
    "evidence" in b && b.evidence.length
      ? ` — réponses : ${b.evidence.join(", ")}`
      : "";
  const pr = "proof" in b ? ` — preuve : ${b.proof}` : "";
  switch (b.t) {
    case "opening":
      return `- **Ouverture** [${b.text.source} ${b.text.key}]${ev}${pr}\n  > ${b.text.text}`;
    case "transition":
      return `- **Transition neutre** [${b.text.source} ${b.text.key}]\n  > ${b.text.text}`;
    case "configuration":
      return `- **Configuration** ${b.kicker ?? ""} « ${b.title.text} » (${b.dimensions.join(", ") || "—"}) [${b.title.source}]`;
    case "cartography":
      return `- **Cartographie** ${b.rows.map((r) => `${r.dimension} ${r.score.toFixed(1)} (${r.level})`).join(" · ")}`;
    case "text":
      return `- **Texte**${b.label ? ` « ${b.label} »` : ""} [${b.text.source} ${b.text.key}]\n  > ${b.text.text}`;
    case "reading":
      return `- **Lecture « ${b.label} »** (${b.facets.join(", ")})${ev}${pr}\n${b.texts.map((t) => `  > [${t.source} ${t.key}] ${t.text}`).join("\n")}`;
    case "crossing":
      return `- **Croisement ${b.code} (${b.direction})** [${b.text.source} ${b.text.key}]${ev}${pr}\n  > ${b.text.text}`;
    case "resource":
      return `- **Ressource ${b.code} / ${b.dimension}** « ${b.title.text} »${ev}${pr}`;
    case "vigilance":
      return `- **Vigilance ${b.dimension}** [${b.constat.source} ${b.constat.key}]${ev}${pr}\n  > ${b.constat.text}`;
    case "axis":
      return `- **Axe ${b.code} (${b.priority})** « ${b.title.text} »${ev}${pr}`;
    case "signature":
      return b.sentence
        ? `- **Signature** (${b.elements.join(" + ")})${ev}\n  > ${b.sentence.text}`
        : `- **Signature** : pas assez d’éléments convergents → amorce à compléter [${b.template?.key}]`;
    case "recommendation":
      return `- **Recommandation** ${b.name} [${b.text.key}]`;
    case "quote":
      return `- **Réponse ouverte citée**`;
    case "fallback":
      return `- **Repli approuvé** [${b.text.source} ${b.text.key}]`;
    case "exercise":
      return `- **Exercice** « ${b.title} » (Annexe 05)`;
  }
}

async function main() {
  const summary: string[] = [
    "| Cas | Configuration | Ressources | Axes | Croisements | Vigilance | Pages | Contrôle |",
    "|---|---|---|---|---|---|---|---|",
  ];
  for (const d of DEMO_CASES) {
    const answers = toRaw(d.answers);
    const result = scoreAnswers(answers);
    const interpretation = interpret(answers, result, d.openAnswer);
    const { pdf, report } = await renderReportV4Pdf({
      result,
      answers,
      interpretation,
      firstName: d.firstName,
      openAnswer: d.openAnswer,
      confirmedAt: new Date("2026-12-16T10:00:00Z"),
      ownership: OWNERSHIP,
    });
    if (!pdf)
      throw new Error(
        `${d.slug}: quality control failed — ${report.qc.issues.join(" | ")}`,
      );
    writeFileSync(path.join(out, `Demo-${d.slug}.pdf`), pdf);
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [])
      .length;
    const all = report.rubriques.flatMap((r) => r.blocks);
    const count = (t: Block["t"]) => all.filter((b) => b.t === t).length;
    summary.push(
      `| ${d.title} | ${result.configuration.code}${result.configuration.profile ? ` ${result.configuration.profile}` : ""} | ${count("resource")} | ${count("axis")} | ${count("crossing")} | ${count("vigilance")} | ${pages} | ${report.qc.ok ? "OK" : "KO"}${report.qc.warnings.length ? ` (${report.qc.warnings.length} avert.)` : ""} |`,
    );
    const trace = [
      `# Trace — ${d.title} (exemple fictif)`,
      "",
      `Prénom : ${d.firstName ?? "—"} · Réponse ouverte : ${d.openAnswer ? `« ${d.openAnswer} » (non affichée, option B6)` : "—"}`,
      "",
      `Réponses (brutes, Q01–Q30) : ${QUESTION_IDS.map((q) => `${q}=${answers[q]}`).join(" ")}`,
      "",
      `Scores (moteur 02, inchangés) : ${result.dimensions.map((x) => `${x.dimension} ${x.displayScore.toFixed(1)}`).join(" · ")} — configuration ${result.configuration.code}`,
      "",
      `Moteur 03 : ressources ${interpretation.resources.map((r) => `${r.resourceCode}/${r.dimension}`).join(", ") || "aucune"} · axes ${interpretation.axes.map((a) => `${a.axisCode} (${a.priority})`).join(", ") || "aucun"} · croisements ${interpretation.crossings.map((c) => `${c.crossingCode} ${c.direction}`).join(", ") || "aucun"}`,
      "",
      `Versions : ${Object.entries(report.versions)
        .map(([k, v]) => `${k} ${v}`)
        .join(" · ")}`,
      "",
      `Contrôle qualité : ${report.qc.ok ? "OK" : "KO"}${report.qc.warnings.length ? ` — avertissements : ${report.qc.warnings.join(" ; ")}` : ""}`,
      "",
      `Sources : A05 = texte fixe de l’Annexe 05 · B04 = bibliothèque approuvée · BR = texte existant du rapport actuel · DRAFT = brouillon à valider (A1)`,
      "",
      ...report.rubriques.flatMap((r) => [
        `## ${r.code} — ${r.title}`,
        "",
        ...r.blocks.map(describeBlock),
        "",
      ]),
    ];
    writeFileSync(path.join(out, `Trace-${d.slug}.md`), trace.join("\n"));
    console.log(`${d.slug}: ${pages} pages`);
  }
  writeFileSync(
    path.join(out, "SOMMAIRE.md"),
    [
      "# Rapports de démonstration V4 (données fictives)",
      "",
      ...summary,
      "",
    ].join("\n"),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
