import path from "node:path";
import type { ReactNode } from "react";
import { Circle, Document, Font, G, Line, Link, Page, Path, Polygon, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { MONOGRAM_LETTERS, MONOGRAM_MARK, MONOGRAM_VIEWBOX } from "@/components/revelateur/monogram";
import { DIMENSION_NAMES } from "@/lib/revelateur/scoring";
import type { Block, ReportV4, Rubrique } from "./compose";
import { LABELS } from "./params";

/**
 * The V4 PDF (Annexe 05 V4 §7–§8): A4 portrait, embedded fonts, selectable text, clickable links, the
 * 12 rubriques in order with flexible pages. It only lays out a composed ReportV4: it calculates,
 * selects and words nothing (Annexe 05 §3, §9.1).
 *
 * Page rules (§8): no fixed page break; a rubrique heading always travels with its introduction and
 * enjeu (never alone at the bottom of a page); a resource, axis, reading or exercise block is never cut;
 * a chart stays with its title and caption; the body size never shrinks to fit (no page target).
 */

const FONTS = path.join(process.cwd(), "src", "server", "revelateur", "report-fonts");
let fontsReady = false;
function registerFonts() {
  if (fontsReady) return;
  Font.register({
    family: "Montserrat",
    fonts: [
      { src: path.join(FONTS, "montserrat-latin-300-normal.woff"), fontWeight: 300 },
      { src: path.join(FONTS, "montserrat-latin-400-normal.woff"), fontWeight: 400 },
      { src: path.join(FONTS, "montserrat-latin-600-normal.woff"), fontWeight: 600 },
    ],
  });
  Font.register({
    family: "Lato",
    fonts: [
      { src: path.join(FONTS, "lato-latin-300-normal.woff"), fontWeight: 300 },
      { src: path.join(FONTS, "lato-latin-400-normal.woff"), fontWeight: 400 },
      { src: path.join(FONTS, "lato-latin-400-italic.woff"), fontWeight: 400, fontStyle: "italic" },
      { src: path.join(FONTS, "lato-latin-700-normal.woff"), fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]); // never split French words
  fontsReady = true;
}

// Palette of Annexe 05 §7: navy (identity), champagne gold (accent only, never body text), ivory, anthracite.
const NAVY = "#172536", GOLD = "#B8904F", GOLD_LIGHT = "#D4A866", INK = "#343a3f", SOFT = "#5f666c", RULE = "#E4DED0", IVORY = "#F8F6F2";

const s = StyleSheet.create({
  page: { paddingTop: 58, paddingBottom: 66, paddingHorizontal: 56, fontFamily: "Lato", fontSize: 10.5, lineHeight: 1.55, color: INK },
  footerText: { position: "absolute", bottom: 26, left: 56, width: 400, fontSize: 7, color: SOFT, lineHeight: 1.3 },
  // Positioned from the top: a render-prop text anchored with `bottom` overflowed on long reports (@react-pdf 4.9).
  pageNum: { position: "absolute", top: 806, right: 56, fontSize: 7, color: SOFT, lineHeight: 1.3 },
  draftNotice: { position: "absolute", top: 22, left: 56, right: 56, fontSize: 7, color: SOFT, textAlign: "center", letterSpacing: 0.6 },
  // cover
  coverPage: { paddingBottom: 66, fontFamily: "Lato", fontSize: 10.5, lineHeight: 1.55, color: INK },
  coverBand: { backgroundColor: NAVY, paddingHorizontal: 56, paddingTop: 72, paddingBottom: 48 },
  coverBody: { flex: 1, justifyContent: "space-between", paddingHorizontal: 56 },
  kicker: { fontFamily: "Montserrat", fontWeight: 600, fontSize: 8, letterSpacing: 2.2, textTransform: "uppercase", color: GOLD_LIGHT },
  coverTitle: { fontFamily: "Montserrat", fontWeight: 300, fontSize: 32, color: "#ffffff", marginTop: 14, lineHeight: 1.12 },
  coverSub: { fontFamily: "Montserrat", fontSize: 12, color: "#ffffff", marginTop: 10, opacity: 0.85 },
  coverFor: { fontSize: 11, color: GOLD_LIGHT, marginTop: 22 },
  coverLead: { fontFamily: "Montserrat", fontWeight: 300, fontSize: 13, lineHeight: 1.55, color: NAVY, marginBottom: 14 },
  note: { fontSize: 9, color: SOFT, lineHeight: 1.5 },
  // rubrique head
  head: { marginBottom: 10, paddingTop: 18 },
  num: { fontFamily: "Montserrat", fontWeight: 600, fontSize: 9, letterSpacing: 2, color: GOLD },
  title: { fontFamily: "Montserrat", fontWeight: 300, fontSize: 19, color: NAVY, marginTop: 4, lineHeight: 1.22 },
  rule: { height: 1, backgroundColor: GOLD_LIGHT, width: 42, marginTop: 10 },
  intro: { marginBottom: 8 },
  enjeu: { borderLeftWidth: 2, borderLeftColor: NAVY, paddingLeft: 10, marginBottom: 12 },
  enjeuLabel: { fontFamily: "Montserrat", fontWeight: 600, fontSize: 7.5, letterSpacing: 1.4, textTransform: "uppercase", color: NAVY, marginBottom: 2 },
  enjeuText: { fontFamily: "Lato", fontStyle: "italic", color: NAVY },
  // blocks
  p: { marginBottom: 8 },
  soft: { marginBottom: 8, color: SOFT, fontStyle: "italic" },
  opening: { fontFamily: "Montserrat", fontWeight: 300, fontSize: 14, lineHeight: 1.4, color: NAVY, marginBottom: 12 },
  sub: { fontFamily: "Montserrat", fontWeight: 600, fontSize: 10, color: NAVY, marginTop: 6, marginBottom: 4 },
  card: { borderLeftWidth: 2, borderLeftColor: GOLD_LIGHT, backgroundColor: IVORY, paddingVertical: 11, paddingHorizontal: 14, marginBottom: 10 },
  cardKicker: { fontFamily: "Montserrat", fontWeight: 600, fontSize: 7.5, letterSpacing: 1.5, textTransform: "uppercase", color: NAVY, marginBottom: 3 },
  cardTitle: { fontFamily: "Montserrat", fontSize: 13, color: NAVY, marginBottom: 6, lineHeight: 1.25 },
  partLabel: { fontFamily: "Montserrat", fontWeight: 600, fontSize: 7.5, letterSpacing: 1.3, textTransform: "uppercase", color: NAVY, marginTop: 4, marginBottom: 1 },
  crossing: { borderLeftWidth: 2, borderLeftColor: GOLD_LIGHT, paddingLeft: 12, marginBottom: 10 },
  signature: { fontFamily: "Montserrat", fontWeight: 300, fontSize: 14, lineHeight: 1.45, color: NAVY, borderLeftWidth: 2, borderLeftColor: GOLD, paddingLeft: 12, marginVertical: 8 },
  exercise: { borderWidth: 0.8, borderColor: RULE, paddingVertical: 11, paddingHorizontal: 14, marginTop: 2, marginBottom: 10 },
  exKicker: { fontFamily: "Montserrat", fontWeight: 600, fontSize: 7.5, letterSpacing: 1.5, textTransform: "uppercase", color: GOLD, marginBottom: 2 },
  exTitle: { fontFamily: "Montserrat", fontSize: 11.5, color: NAVY, marginBottom: 6 },
  exRow: { marginBottom: 3 },
  exNum: { fontFamily: "Montserrat", fontWeight: 600, color: NAVY },
  cta: { marginTop: 8, alignSelf: "flex-start", backgroundColor: NAVY, color: "#ffffff", fontFamily: "Montserrat", fontWeight: 600, fontSize: 9, letterSpacing: 1.2, textTransform: "uppercase", paddingVertical: 9, paddingHorizontal: 16, textDecoration: "none" },
  // cartography
  carto: { flexDirection: "row", alignItems: "center", marginTop: 2, marginBottom: 4 },
  table: { flex: 1, marginLeft: 16 },
  tr: { flexDirection: "row", borderBottomWidth: 0.6, borderBottomColor: RULE, paddingVertical: 6 },
  tdName: { width: "40%", fontFamily: "Montserrat", fontSize: 9, color: NAVY },
  tdScore: { width: "25%", fontFamily: "Montserrat", fontWeight: 600, fontSize: 9.5, color: NAVY, textAlign: "right", paddingRight: 8 },
  tdLevel: { width: "35%", fontSize: 8.5, color: INK },
  caption: { fontSize: 8, color: SOFT, marginBottom: 8 },
});

const fr1 = (n: number) => n.toFixed(1).replace(".", ",");
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Radar on a fixed 0–100 scale, canonical order D1 → D5, readable in greyscale (values also in the table). */
function Radar({ rows }: { rows: Extract<Block, { t: "cartography" }>["rows"] }) {
  const size = 196, c = size / 2, R = 70;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [c + Math.cos(a) * R * (v / 100), c + Math.sin(a) * R * (v / 100)] as const;
  };
  const ring = (v: number) => rows.map((_, i) => pt(i, v).join(",")).join(" ");
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {[20, 40, 60, 80, 100].map((v) => (
        <Polygon key={v} points={ring(v)} fill="none" stroke={RULE} strokeWidth={v === 100 ? 0.9 : 0.6} />
      ))}
      {rows.map((_, i) => {
        const [x, y] = pt(i, 100);
        return <Line key={i} x1={c} y1={c} x2={x} y2={y} stroke={RULE} strokeWidth={0.6} />;
      })}
      <Polygon points={rows.map((r, i) => pt(i, r.score).join(",")).join(" ")} fill={GOLD_LIGHT} fillOpacity={0.28} stroke={NAVY} strokeWidth={1.2} />
      {rows.map((r, i) => {
        const [x, y] = pt(i, r.score);
        return <Circle key={r.dimension} cx={x} cy={y} r={2.2} fill={NAVY} />;
      })}
      {rows.map((r, i) => {
        const [x, y] = pt(i, 126);
        return (
          <Text key={`l${r.dimension}`} x={x} y={y + 3} style={{ fontSize: 7, fontFamily: "Montserrat" }} fill={NAVY} textAnchor="middle">
            {r.dimension}
          </Text>
        );
      })}
    </Svg>
  );
}

function Monogram({ size, light }: { size: number; light?: boolean }) {
  const [, , w, h] = MONOGRAM_VIEWBOX.split(" ").map(Number);
  return (
    <Svg width={size} height={(size * h) / w} viewBox={MONOGRAM_VIEWBOX}>
      <G>
        <Path d={MONOGRAM_LETTERS} fill={light ? "#ffffff" : NAVY} fillRule="evenodd" />
        <Path d={MONOGRAM_MARK} fill={GOLD_LIGHT} fillRule="evenodd" />
      </G>
    </Svg>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case "opening":
      return <Text style={s.opening}>{b.text.text}</Text>;
    case "transition":
      return <Text style={s.soft}>{b.text.text}</Text>;
    case "fallback":
      return <Text style={s.soft}>{b.text.text}</Text>;
    case "text":
      return (
        <View wrap={false}>
          {b.label ? <Text style={s.sub}>{b.label}</Text> : null}
          <Text style={s.p}>{b.text.text}</Text>
        </View>
      );
    case "configuration":
      return (
        <View style={s.card} wrap={false}>
          <Text style={s.cardKicker}>{b.kicker ? `${LABELS["01"].configuration} · ${b.kicker}` : LABELS["01"].configuration}</Text>
          <Text style={s.cardTitle}>{b.title.text}</Text>
          {b.texts.map((t, i) => (
            <Text key={i} style={{ marginBottom: 4 }}>
              {t.text}
            </Text>
          ))}
          {!b.kicker && b.dimensions.length ? <Text style={[s.note, { marginTop: 2 }]}>{b.dimensions.map((d) => DIMENSION_NAMES[d]).join(" · ")}</Text> : null}
        </View>
      );
    case "cartography":
      return (
        <View wrap={false}>
          <View style={s.carto}>
            <Radar rows={b.rows} />
            <View style={s.table}>
              {b.rows.map((r) => (
                <View key={r.dimension} style={s.tr}>
                  <Text style={s.tdName}>{`${r.dimension} · ${r.name}`}</Text>
                  <Text style={s.tdScore}>{`${fr1(r.score)} / 100`}</Text>
                  <Text style={s.tdLevel}>{r.level}</Text>
                </View>
              ))}
            </View>
          </View>
          <Text style={s.caption}>{`Échelle fixe de 0 à 100 · ${b.rows.map((r) => `${r.name} ${fr1(r.score)}`).join(" · ")}`}</Text>
        </View>
      );
    case "reading":
      return (
        <View wrap={false} style={{ marginBottom: 4 }}>
          <Text style={s.sub}>{b.label}</Text>
          {b.texts.map((t, i) => (
            <Text key={i} style={s.p}>
              {t.text}
            </Text>
          ))}
        </View>
      );
    case "crossing":
      return (
        <View style={s.crossing} wrap={false}>
          <Text>{b.text.text}</Text>
        </View>
      );
    case "resource":
      return (
        <View style={s.card} wrap={false}>
          <Text style={s.cardKicker}>{DIMENSION_NAMES[b.dimension]}</Text>
          <Text style={s.cardTitle}>{b.title.text}</Text>
          {b.texts.map((t, i) => (
            <Text key={i} style={{ marginBottom: 4 }}>
              {t.text}
            </Text>
          ))}
          <Text style={s.partLabel}>{LABELS["09"].use}</Text>
          {b.use.map((t, i) => (
            <Text key={i} style={{ marginBottom: 3 }}>
              {t.text}
            </Text>
          ))}
        </View>
      );
    case "vigilance":
      return (
        <View style={s.card} wrap={false}>
          <Text style={s.cardKicker}>{DIMENSION_NAMES[b.dimension]}</Text>
          <Text style={{ marginBottom: 4 }}>{b.constat.text}</Text>
          <Text style={s.partLabel}>{LABELS["10"].understand}</Text>
          {b.understand.map((t, i) => (
            <Text key={i} style={{ marginBottom: 3 }}>
              {t.text}
            </Text>
          ))}
        </View>
      );
    case "axis":
      return (
        <View style={s.card} wrap={false}>
          <Text style={s.cardKicker}>{b.tag ? `${b.label} · ${b.tag}` : b.label}</Text>
          <Text style={s.cardTitle}>{b.title.text}</Text>
          {b.parts.map((p) => (
            <View key={p.label}>
              <Text style={s.partLabel}>{p.label}</Text>
              <Text style={{ marginBottom: 3 }}>{p.text.text}</Text>
            </View>
          ))}
          {b.support ? <Text style={[s.note, { marginTop: 4 }]}>{b.support.text}</Text> : null}
        </View>
      );
    case "signature":
      return (
        <View wrap={false}>
          <Text style={s.sub}>{LABELS["12"].signature}</Text>
          {b.sentence ? <Text style={s.signature}>{b.sentence.text}</Text> : null}
          {b.template ? <Text style={s.p}>{b.template.text}</Text> : null}
          {b.after ? <Text style={[s.note, s.p]}>{b.after.text}</Text> : null}
        </View>
      );
    case "quote":
      return (
        <View wrap={false}>
          <Text style={s.p}>{b.intro.text}</Text>
          <Text style={s.crossing}>{`« ${b.text} »`}</Text>
        </View>
      );
    case "recommendation":
      return (
        <View wrap={false} style={{ marginBottom: 8 }}>
          <Text style={s.sub}>{LABELS["12"].recommendation}</Text>
          <View style={s.card}>
            <Text style={s.cardTitle}>{b.name}</Text>
            <Text>{b.text.text}</Text>
            <Link src={b.ctaUrl} style={s.cta}>
              {b.ctaLabel}
            </Link>
            <Text style={[s.note, { marginTop: 6 }]}>{b.ctaNote.text}</Text>
          </View>
        </View>
      );
    case "exercise":
      return (
        <View wrap={false}>
          <View style={s.exercise}>
            <Text style={s.exKicker}>Mise en pratique</Text>
            <Text style={s.exTitle}>{b.title}</Text>
            {b.questions ? (
              b.questions.map((q, i) => (
                <Text key={i} style={s.exRow}>
                  <Text style={s.exNum}>{`${i + 1}.  `}</Text>
                  {q}
                </Text>
              ))
            ) : (
              <Text>{cap(b.raw)}</Text>
            )}
          </View>
        </View>
      );
  }

}

/** Headings shown once before a run of resource / vigilance cards (Annexe 05 §4 bis.4 labels). */
const RUN_LABEL: Partial<Record<Block["t"], string>> = { resource: LABELS["09"].resource, vigilance: LABELS["10"].point };

function RubriqueView({ r, closing }: { r: Rubrique; closing?: ReactNode }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < r.blocks.length; i++) {
    const b = r.blocks[i], prev = r.blocks[i - 1], next = r.blocks[i + 1];
    // A run heading (« Ressource(s) retenue(s) », « Point(s) de vigilance ») stays with its first card.
    if (RUN_LABEL[b.t] && prev?.t !== b.t) {
      out.push(
        <View key={i} wrap={false}>
          <Text style={s.sub}>{RUN_LABEL[b.t]}</Text>
          <BlockView b={b} />
        </View>,
      );
      continue;
    }
    // The chart's title stays with the chart and its caption (§8).
    if (b.t === "text" && next?.t === "cartography") {
      out.push(
        <View key={i} wrap={false}>
          <BlockView b={b} />
          <BlockView b={next} />
        </View>,
      );
      i++;
      continue;
    }
    out.push(<BlockView key={i} b={b} />);
  }
  // The closing signature travels with the report's last block: it never sits alone on a final page.
  if (closing) {
    const last = out.pop();
    out.push(
      <View key="closing" wrap={false}>
        {last}
        {closing}
      </View>,
    );
  }
  const [first, ...rest] = out;
  return (
    <>
      {/* Heading + introduction + enjeu + first block travel together: a title never stays alone at the bottom of a page. */}
      <View wrap={false}>
        <View style={s.head}>
          <Text style={s.num}>{r.code}</Text>
          <Text style={s.title}>{r.title}</Text>
          <View style={s.rule} />
        </View>
        <Text style={s.intro}>{r.intro}</Text>
        <View style={s.enjeu}>
          <Text style={s.enjeuLabel}>L’enjeu</Text>
          <Text style={s.enjeuText}>{r.enjeu}</Text>
        </View>
        {first}
      </View>
      {rest}
    </>
  );
}

export function ReportV4Document({ report, ownership, date, draftNotice }: { report: ReportV4; ownership: string; date: string; draftNotice: boolean }) {
  registerFonts();
  const closing = (
    <View style={{ marginTop: 6, flexDirection: "row", alignItems: "center" }}>
      <Monogram size={22} />
      <Text style={[s.kicker, { color: NAVY, marginLeft: 10 }]}>Jérémy Galéa · Méthode JG®</Text>
    </View>
  );
  // Two independent fixed texts (a fixed row View triggered a layout overflow in @react-pdf 4.9 on long reports).
  const footer = [
    <Text key="own" style={s.footerText} fixed>
      {ownership}
    </Text>,
    <Text key="num" style={s.pageNum} fixed render={({ pageNumber, totalPages }) => (pageNumber > 1 ? `${pageNumber} / ${totalPages}` : "")} />,
  ];
  const notice = draftNotice ? (
    <Text style={s.draftNotice} fixed>
      VERSION DE TRAVAIL · CERTAINS TEXTES SONT EN ATTENTE DE VALIDATION
    </Text>
  ) : null;
  return (
    <Document
      title="Rapport — Test Signature JG®"
      author="Jérémy Galéa — Méthode JG®"
      subject="Le Révélateur"
      keywords={`rapport ${report.versions.report}; annexe 05 ${report.versions.annex05}; bibliothèque ${report.versions.library}; moteur ${report.versions.interpretationEngine}`}
      creator="Méthode JG®"
      producer="Méthode JG®"
      language="fr"
    >
      <Page size="A4" style={s.coverPage}>
        <View style={s.coverBand}>
          <Monogram size={46} light />
          <Text style={[s.kicker, { marginTop: 26 }]}>Test Signature JG® · Le Révélateur</Text>
          <Text style={s.coverTitle}>Votre rapport personnalisé</Text>
          <Text style={s.coverSub}>Une première cartographie de votre valeur</Text>
          {report.firstName ? <Text style={s.coverFor}>{report.firstName}</Text> : null}
        </View>
        <View style={s.coverBody}>
          <View style={{ marginTop: 34 }}>
            <Text style={s.coverLead}>{report.intro.text}</Text>
            <Text style={s.note}>{report.method.text}</Text>
          </View>
          <View>
            <Text style={[s.kicker, { color: GOLD }]}>Révéler votre potentiel</Text>
            <Text style={[s.note, { marginTop: 4 }]}>{date}</Text>
          </View>
        </View>
        {notice}
        {footer}
      </Page>
      <Page size="A4" style={s.page} wrap>
        {report.rubriques.map((r, i) => (
          <RubriqueView key={r.code} r={r} closing={i === report.rubriques.length - 1 ? closing : undefined} />
        ))}
        {notice}
        {footer}
      </Page>
    </Document>
  );
}
