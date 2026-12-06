"use client";

import { useEffect, useRef, useState } from "react";
import { MONOGRAM_LETTERS, MONOGRAM_MARK } from "@/components/revelateur/monogram";

/**
 * Login page, right panel: the JG® monogram is finished like a CAD sketch (the cursor traces the end of the G,
 * then the gold arrow, the camera follows), the logo lifts, the name and signature appear, then the cover slides
 * up and shows the panel underneath. Plays once per browser tab; a click skips it; never with reduced motion.
 * Silent: browsers do not play sound before the visitor interacts with the page.
 */
const SEEN = "jg-login-sketch-seen";
const NS = "http://www.w3.org/2000/svg";
const IVORY = "#f4efe6";
const GOLD = "#d4a866";
// Timeline in seconds.
const T = {
  inEnd: 1.0, toG: [1.0, 1.8], g: [1.8, 4.4], gFill: [4.4, 4.85], toA: [4.85, 5.75], a: [5.75, 6.85], aFill: [6.85, 7.2],
  fin: [7.2, 8.6], lev: [8.3, 10.0], name: [9.4, 10.8], rule: [10.2, 10.9], tag: [10.7, 11.9], slide: [12.6, 13.5],
} as const;
type Span = readonly [number, number];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t: number, [a, b]: Span) => clamp((t - a) / (b - a));
const eio = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = (k: number) => 1 - Math.pow(1 - k, 3);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const NAME = "Jérémy Galéa";

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent.appendChild(e);
  return e;
}

/** Splits the letters path (relative « m » moves) into absolute sub-paths: J stem, top of G, J tail, G. */
function subPaths(svg: SVGSVGElement, d: string) {
  const raw = d.split(/(?=m)/), parts = [raw[0]], tmp = el("path", {}, svg);
  for (let i = 1; i < raw.length; i++) {
    tmp.setAttribute("d", parts[i - 1]);
    const e = tmp.getPointAtLength(tmp.getTotalLength());
    const m = raw[i].match(/^m(-?[\d.]+)[ ,]?(-?[\d.]+)/)!;
    parts.push(`M${(e.x + +m[1]).toFixed(2)} ${(e.y + +m[2]).toFixed(2)}` + raw[i].slice(m[0].length));
  }
  tmp.remove();
  return parts;
}

export function LogoSketchCover() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const darkRef = useRef<HTMLDivElement>(null);
  const liteRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const skip = useRef(false);

  useEffect(() => {
    const box = root.current, svg = svgRef.current;
    if (!box || !svg) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try { seen = sessionStorage.getItem(SEEN) === "1"; } catch {}
    // Not shown on small screens (panel hidden), with reduced motion, or a second time in this tab.
    if (reduced || seen || box.offsetWidth === 0) {
      const id = requestAnimationFrame(() => setGone(true));
      return () => cancelAnimationFrame(id);
    }

    // ---- build the scene ----
    const scene = svg.querySelector("#jg-scene")!, logo = el("g", {}, scene), shine = el("g", { opacity: 0 }, scene), ui = el("g", {}, svg);
    const parts = subPaths(svg, MONOGRAM_LETTERS);
    const fills = parts.map((d) => el("path", { d, fill: IVORY, "fill-rule": "evenodd" }, logo));
    const mark = el("path", { d: MONOGRAM_MARK, fill: GOLD }, logo);
    const G = fills[3];
    [...parts, MONOGRAM_MARK].forEach((d) => el("path", { d, fill: "url(#jg-sheen)", "fill-rule": "evenodd" }, shine));
    el("path", { d: parts[3], fill: "none", stroke: IVORY, "stroke-opacity": 0.4, "stroke-width": 2.2, "stroke-dasharray": "16 10" }, ui);
    el("path", { d: MONOGRAM_MARK, fill: "none", stroke: GOLD, "stroke-opacity": 0.5, "stroke-width": 2.2, "stroke-dasharray": "16 10" }, ui);
    const lenG = G.getTotalLength(), lenA = mark.getTotalLength();
    const strG = el("path", { d: parts[3], fill: "none", stroke: IVORY, "stroke-linejoin": "round", "stroke-linecap": "round" }, ui);
    const strA = el("path", { d: MONOGRAM_MARK, fill: "none", stroke: GOLD, "stroke-linejoin": "round", "stroke-linecap": "round" }, ui);
    const G0 = G.getPointAtLength(0), A0 = mark.getPointAtLength(0), Gend = G.getPointAtLength(lenG), Aend = mark.getPointAtLength(lenA);
    el("rect", { x: G0.x - 6, y: G0.y - 6, width: 12, height: 12, fill: "none", stroke: IVORY, "stroke-width": 2, class: "jg-a1", opacity: 0 }, ui);
    el("rect", { x: A0.x - 6, y: A0.y - 6, width: 12, height: 12, fill: "none", stroke: GOLD, "stroke-width": 2, class: "jg-a2", opacity: 0 }, ui);
    const ripple = el("circle", { r: 0, fill: "none", stroke: "#fff", opacity: 0 }, ui);
    const cur = el("g", {}, svg);
    el("path", { d: "M0 0L0 30L8 23L13.5 35L19 32.5L13.5 21L24 21Z", fill: "#fff", stroke: "#0b1622", "stroke-width": 1.8, "stroke-linejoin": "round" }, cur);
    const letters = NAME.split("").map((c) => {
      const i = document.createElement("span");
      i.textContent = c === " " ? " " : c;
      i.style.cssText = "display:inline-block;opacity:0;will-change:transform,filter,opacity";
      nameRef.current!.appendChild(i);
      return i;
    });
    const CLICKS = [T.g[0], T.gFill[0], T.a[0], T.aFill[0]];

    // ---- camera (scale in px per logo unit, fitted to the panel) ----
    const fit = () => {
      const W = box.offsetWidth, H = box.offsetHeight;
      return { W, H, s: Math.min((0.6 * H) / 930, (0.78 * W) / 880) };
    };
    const FULL = { cx: 1478, cy: 806 };
    const cursorAt = (t: number) => {
      const start = { x: 1700, y: 1180 };
      if (t < T.toG[0]) return start;
      if (t < T.toG[1]) { const k = eio(prog(t, T.toG)); return { x: lerp(start.x, G0.x, k), y: lerp(start.y, G0.y, k) }; }
      if (t < T.g[1]) return G.getPointAtLength(lenG * prog(t, T.g));
      if (t < T.toA[0]) return Gend;
      if (t < T.toA[1]) { const k = eio(prog(t, T.toA)); return { x: lerp(Gend.x, A0.x, k), y: lerp(Gend.y, A0.y, k) }; }
      if (t < T.a[1]) return mark.getPointAtLength(lenA * prog(t, T.a));
      const k = eio(prog(t, T.fin)); return { x: lerp(Aend.x, 1900, k), y: lerp(Aend.y, 1180, k) };
    };
    const follow = (t: number, span: Span) => {
      let x = 0, y = 0;
      for (let i = 0; i < 10; i++) { const p = cursorAt(clamp(t - i * 0.03, span[0], span[1])); x += p.x; y += p.y; }
      return { cx: x / 10, cy: y / 10 };
    };
    const camAt = (t: number, s0: number, H: number) => {
      const zG = s0 * 2.2, zA = s0 * 2.8, sF = s0 * 0.8, finalCy = FULL.cy + (0.5 - 0.38) * H / sF;
      if (t < T.toG[0]) return { ...FULL, s: lerp(s0 * 1.06, s0, eout(prog(t, [0, T.toG[0]]))) };
      if (t < T.toG[1]) { const k = eio(prog(t, T.toG)); return { cx: lerp(FULL.cx, G0.x, k), cy: lerp(FULL.cy, G0.y, k), s: lerp(s0, zG, k) }; }
      if (t < T.toA[0]) return { ...follow(t, T.g), s: zG };
      if (t < T.toA[1]) { const f = follow(T.toA[0], T.g), k = eio(prog(t, T.toA)); return { cx: lerp(f.cx, A0.x, k), cy: lerp(f.cy, A0.y, k), s: lerp(zG, zA, k) }; }
      if (t < T.fin[0]) return { ...follow(t, T.a), s: zA };
      const f = follow(T.fin[0], T.a), k = eio(prog(t, T.fin));
      return { cx: lerp(f.cx, FULL.cx, k), cy: lerp(f.cy, finalCy, k), s: lerp(zA, sF, k) };
    };

    const render = (t: number) => {
      const { W, H, s: s0 } = fit();
      const c = camAt(t, s0, H), w = W / c.s, h = H / c.s;
      svg.setAttribute("viewBox", `${c.cx - w / 2} ${c.cy - h / 2} ${w} ${h}`);
      const p = cursorAt(t);
      let press = 1, rip = -1;
      for (const ct of CLICKS) { const d = t - ct; if (d > -0.08 && d < 0.12) press = Math.min(press, 0.82 + 0.18 * Math.abs(d < 0 ? d / 0.08 : d / 0.12)); if (d >= 0 && d < 0.45) rip = d / 0.45; }
      cur.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${(press * 1.15) / c.s})`);
      cur.setAttribute("opacity", String(t < T.fin[0] ? prog(t, [0.5, 1.0]) : 1 - prog(t, [T.fin[0], T.fin[0] + 0.5])));
      if (rip >= 0) { ripple.setAttribute("cx", String(p.x)); ripple.setAttribute("cy", String(p.y)); ripple.setAttribute("r", String((6 + 40 * eout(rip)) / c.s)); ripple.setAttribute("stroke-width", String(2 / c.s)); ripple.setAttribute("opacity", String(0.8 * (1 - rip))); }
      else ripple.setAttribute("opacity", "0");
      const sw = String(2.6 / c.s);
      strG.setAttribute("stroke-dasharray", `${lenG * prog(t, T.g)} ${lenG + 20}`); strG.setAttribute("stroke-width", sw);
      strA.setAttribute("stroke-dasharray", `${lenA * prog(t, T.a)} ${lenA + 20}`); strA.setAttribute("stroke-width", sw);
      ui.querySelector(".jg-a1")!.setAttribute("opacity", t >= T.g[0] ? "1" : "0");
      ui.querySelector(".jg-a2")!.setAttribute("opacity", t >= T.a[0] ? "1" : "0");
      G.style.opacity = String(eout(prog(t, T.gFill)));
      mark.style.opacity = String(eout(prog(t, T.aFill)));
      const uiOp = 1 - eio(prog(t, [T.fin[0] + 0.2, T.fin[0] + 1]));
      ui.style.opacity = String(uiOp);
      (svg.querySelector("#jg-grid") as SVGGElement).style.opacity = String(lerp(1, 0.35, eio(prog(t, T.fin))));
      hudRef.current!.style.opacity = String(uiOp);
      hudRef.current!.textContent = `Esquisse1 · ${t < T.aFill[1] ? "sous-contrainte" : "entièrement contrainte"}   X ${((p.x - 1291.7) / 10).toFixed(1)}  Y ${((1270 - p.y) / 10).toFixed(1)} mm`;
      // light: fade in, a dip on the final pull-back, soft lifts when shapes fill
      darkRef.current!.style.opacity = String(clamp(1 - eout(prog(t, [0, T.inEnd])) + 0.38 * Math.sin(Math.PI * prog(t, T.fin))));
      let lite = 0;
      for (const sp of [[T.gFill[0], T.gFill[0] + 0.7], [T.aFill[0], T.aFill[0] + 0.7], [T.fin[1] - 0.3, T.fin[1] + 0.9]] as Span[]) lite += 0.32 * Math.sin(Math.PI * prog(t, sp));
      liteRef.current!.style.opacity = String(clamp(lite));
      // levitation + sheen
      const lv = prog(t, T.lev);
      scene.setAttribute("transform", `translate(0 ${-14 * eio(lv) + 3 * Math.sin(t * 2.2) * eio(lv)})`);
      const sh = prog(t, [T.lev[0] + 0.4, T.lev[1] + 0.4]), sx = lerp(900, 2100, eio(sh));
      shine.setAttribute("opacity", String(Math.sin(Math.PI * sh) * 0.9));
      const g = svg.querySelector("#jg-sheen")!;
      g.setAttribute("x1", String(sx - 250)); g.setAttribute("x2", String(sx + 250));
      // text
      letters.forEach((L, i) => { const k = eout(prog(t, [T.name[0] + i * 0.075, T.name[0] + i * 0.075 + 0.8])); L.style.opacity = String(k); L.style.transform = `translateY(${(1 - k) * 30}px)`; L.style.filter = `blur(${(1 - k) * 9}px)`; });
      ruleRef.current!.style.width = `${200 * eio(prog(t, T.rule))}px`;
      const kt = eout(prog(t, T.tag));
      tagRef.current!.style.opacity = String(kt);
      tagRef.current!.style.letterSpacing = `${lerp(0.7, 0.34, kt)}em`;
      // the cover slides up and reveals the panel
      box.style.transform = `translateY(${-100 * eio(prog(t, T.slide))}%)`;
    };

    let raf = 0, t0 = performance.now();
    const loop = (now: number) => {
      if (skip.current) { t0 = now - T.slide[0] * 1000; skip.current = false; }
      const t = (now - t0) / 1000;
      render(t);
      if (t < T.slide[0] - 0.5) raf = requestAnimationFrame(loop);
      else {
        // Seen once the drawing is complete (or skipped): marked here, not at start, so a re-run of the effect still plays.
        try { sessionStorage.setItem(SEEN, "1"); } catch {}
        if (t < T.slide[1]) raf = requestAnimationFrame(loop);
        else setGone(true);
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (gone) return null;
  return (
    <div
      ref={root}
      aria-hidden
      onClick={() => (skip.current = true)}
      className="absolute inset-0 z-10 cursor-pointer overflow-hidden bg-navy will-change-transform"
      title="Passer l’animation"
    >
      <svg ref={svgRef} className="absolute inset-0 size-full" viewBox="1000 310 980 960" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="jg-g1" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1.4" /></pattern>
          <pattern id="jg-g2" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M200 0H0V200" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="2" /></pattern>
          <linearGradient id="jg-sheen" gradientUnits="userSpaceOnUse" x1="0" y1="300" x2="300" y2="900">
            <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g id="jg-grid"><rect x="-2000" y="-2000" width="7000" height="6000" fill="url(#jg-g1)" /><rect x="-2000" y="-2000" width="7000" height="6000" fill="url(#jg-g2)" /></g>
        <g id="jg-scene" />
      </svg>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,transparent_45%,rgba(3,8,15,.55)_100%)]" />
      <div className="absolute inset-x-0 top-[66%] text-center">
        <div ref={nameRef} className="font-heading text-[clamp(30px,3.2vw,58px)] font-light tracking-[.06em] whitespace-nowrap text-[#f4efe6]" />
        <div ref={ruleRef} className="mx-auto mt-5 h-[1.5px] w-0 bg-gold" />
        <div ref={tagRef} className="mt-5 font-heading text-[clamp(12px,1vw,17px)] font-medium whitespace-nowrap text-gold uppercase opacity-0">
          Révéler votre potentiel
        </div>
      </div>
      <div ref={hudRef} className="absolute bottom-8 left-10 font-heading text-[11px] font-medium tracking-[.14em] whitespace-pre text-gold/75 uppercase" />
      <div ref={liteRef} className="pointer-events-none absolute inset-0 bg-white opacity-0 mix-blend-soft-light" />
      <div ref={darkRef} className="pointer-events-none absolute inset-0 bg-[#03070d]" />
    </div>
  );
}
