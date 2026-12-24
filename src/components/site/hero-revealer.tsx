"use client";

import { useEffect, useRef } from "react";
import styles from "./hero-revealer.module.css";

const WORDS = [
  "singularité",
  "ressources",
  "valeur",
  "parcours",
  "potentiel",
  "identité",
  "positionnement",
  "impact",
] as const;

const SIZES = [34, 22, 28, 20, 40, 24, 30] as const;

/* A dense, fixed field (no randomness, so server and client render the same). */
const ROWS = Array.from({ length: 24 }, (_, row) =>
  Array.from({ length: 16 }, (_, col) => ({
    text: WORDS[(row * 3 + col) % WORDS.length],
    size: SIZES[(row * 2 + col * 3) % SIZES.length],
  })),
);

export function HeroRevealer() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const hero = layer?.parentElement;
    if (!layer || !hero) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let frame = 0;
    let holdUntil = 0;
    let visible = true;
    const current = { x: hero.clientWidth * 0.2, y: hero.clientHeight * 0.3 };
    const target = { ...current };

    const paint = () => {
      layer.style.setProperty("--x", `${current.x.toFixed(1)}px`);
      layer.style.setProperty("--y", `${current.y.toFixed(1)}px`);
    };

    const tick = (time: number) => {
      // Touch screens: the light wanders on its own until a finger places it.
      if (!canHover && Date.now() > holdUntil) {
        target.x = hero.clientWidth * (0.5 + 0.38 * Math.sin(time / 3800));
        target.y = hero.clientHeight * (0.6 + 0.3 * Math.sin(time / 5300));
      }
      current.x += (target.x - current.x) * 0.12;
      current.y += (target.y - current.y) * 0.12;
      paint();
      const settled = canHover && Math.abs(target.x - current.x) + Math.abs(target.y - current.y) < 0.5;
      frame = settled || !visible ? 0 : window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (!frame) frame = window.requestAnimationFrame(tick);
    };

    const aim = (event: PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      target.x = event.clientX - rect.left;
      target.y = event.clientY - rect.top;
      holdUntil = Date.now() + 4000;
      // Coming in from outside: light up where the cursor is, without sweeping across.
      if (canHover && layer.dataset.on !== "true") {
        Object.assign(current, target);
        paint();
      }
      layer.dataset.on = "true";
      start();
    };

    const leave = () => {
      if (canHover) layer.dataset.on = "false";
    };

    paint();
    if (!canHover) layer.dataset.on = "true";

    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) start();
    });
    observer.observe(hero);
    hero.addEventListener("pointermove", aim);
    hero.addEventListener("pointerdown", aim);
    hero.addEventListener("pointerleave", leave);

    return () => {
      observer.disconnect();
      hero.removeEventListener("pointermove", aim);
      hero.removeEventListener("pointerdown", aim);
      hero.removeEventListener("pointerleave", leave);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={layerRef} aria-hidden className={`${styles.layer} font-heading`}>
      {ROWS.map((row, r) => (
        <div key={r} className={styles.row} style={{ marginLeft: `${-((r * 67) % 190)}px` }}>
          {row.map((word, i) => (
            <span key={i} style={{ fontSize: word.size }}>
              {word.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
