"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

/*
 * « De la valeur réelle à la valeur perçue » (Méthode page): Jérémy's diagram rebuilt as real text instead of a picture (navy theme),
 * so it stays sharp, readable by screen readers and search engines. Styles live in globals.css (.jg-vs*).
 * It plays once when it scrolls into view; without JavaScript or with « reduce motion » it simply shows, finished.
 */

const icon = "jg-vs-ico";

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" className={icon} aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" />
    </svg>
  );
}
function IconCompass() {
  return (
    <svg viewBox="0 0 24 24" className={icon} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </svg>
  );
}
function IconBulb() {
  return (
    <svg viewBox="0 0 24 24" className={icon} aria-hidden>
      <path d="M9 18h6M10 21h4M12 6a5 5 0 0 0-3.4 8.7c.7.6.9 1.3.9 2.3h5c0-1 .2-1.7.9-2.3A5 5 0 0 0 12 6zM12 2v1.5M4.5 5l1 1M19.5 5l-1 1M3 11h1.5M19.5 11H21" />
    </svg>
  );
}
function IconSummit() {
  return (
    <svg viewBox="0 0 24 24" className={icon} aria-hidden>
      <path d="m2.5 20 6.5-10 4 5.5 2.5-3 6 7.5z" />
      <path d="M15 12V3.5l4 1.8-4 1.8" />
    </svg>
  );
}
function IconGem() {
  return (
    <svg viewBox="0 0 24 24" className={icon} aria-hidden>
      <path d="M6 5h12l3 4.5L12 21 3 9.5z" />
      <path d="M3 9.5h18M9.5 5 12 21l2.5-16" />
    </svg>
  );
}

function Ring({ delay, r = 46 }: { delay: number; r?: number }) {
  return (
    <svg viewBox="0 0 100 100" className="jg-vs-ring" aria-hidden>
      <circle cx="50" cy="50" r={r} pathLength={1} style={{ transitionDelay: `${delay}s` }} />
    </svg>
  );
}

function Arrow({ delay, gradient }: { delay: number; gradient: string }) {
  return (
    <div className="jg-vs-arrow" aria-hidden>
      <svg viewBox="0 0 64 24">
        <path d="M4 12H58M50 5l8 7-8 7" pathLength={1} stroke={`url(#${gradient})`} style={{ transitionDelay: `${delay}s` }} />
      </svg>
    </div>
  );
}

const STEPS = [
  { name: "Clarifier", hint: "Comprendre", Icon: IconCompass },
  { name: "Révéler", hint: "Donner du sens", Icon: IconBulb },
  { name: "Incarner", hint: "Rendre visible", Icon: IconSummit },
] as const;

export function SchemaValeur({ className }: { className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const gradient = useId().replace(/:/g, "");

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Only hold it back when it is still below the screen, so nothing visible on arrival flickers.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.8) return;
    el.dataset.armed = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.dataset.play = "";
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <figure ref={ref} aria-label="Schéma : de la valeur réelle à la valeur perçue" className={cn("jg-vs", className)}>
      <svg width="0" height="0" className="absolute" aria-hidden>
        <defs>
          <linearGradient id={gradient} x1="0" x2="1">
            <stop offset="0" stopColor="#c98d35" />
            <stop offset="1" stopColor="#e6b25c" />
          </linearGradient>
        </defs>
      </svg>
      <span className="jg-vs-beams" aria-hidden />
      <div className="jg-vs-in">
        <div className="jg-vs-brand jg-vs-rise">
          {/* eslint-disable-next-line @next/next/no-img-element -- small decorative SVG from /public */}
          <img src="/brand/jg-monogram-white.svg" alt="" width={58} height={58} />
          <p>MÉTHODE JG®</p>
          <i aria-hidden />
        </div>
        <p className="jg-vs-title jg-vs-rise" style={{ transitionDelay: "0.2s" }}>
          Vous avez déjà de la valeur.
          <span>Mon rôle est de la rendre évidente.</span>
        </p>

        <div className="jg-vs-row">
          <div className="jg-vs-orb jg-vs-o1 jg-vs-rise" style={{ transitionDelay: "0.5s" }}>
            <Ring delay={0.7} />
            <div className="jg-vs-body">
              <IconUser />
              <p className="jg-vs-cap">Votre</p>
              <p className="jg-vs-name">Valeur réelle</p>
              <hr />
              <ul>
                <li>Expérience</li>
                <li>Compétences</li>
                <li>Forces</li>
                <li>Potentiel</li>
              </ul>
            </div>
          </div>

          <Arrow delay={1.3} gradient={gradient} />

          <div className="jg-vs-orb jg-vs-o2 jg-vs-rise" style={{ transitionDelay: "1s" }}>
            <Ring delay={1.2} r={47} />
            <span className="jg-vs-sat" aria-hidden>
              <span />
            </span>
            <div className="jg-vs-body">
              <p className="jg-vs-cap">Méthode JG®</p>
              <hr />
              <ol className="jg-vs-steps">
                {STEPS.map(({ name, hint, Icon }, i) => (
                  <li key={name} style={{ transitionDelay: `${1.6 + i * 0.2}s` }}>
                    <Icon />
                    <b>{name}</b>
                    <small>{hint}</small>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <Arrow delay={2.2} gradient={gradient} />

          <div className="jg-vs-orb jg-vs-o3 jg-vs-rise" style={{ transitionDelay: "2s" }}>
            <Ring delay={2.2} />
            <svg viewBox="0 0 70 20" className="jg-vs-spark" aria-hidden>
              <line x1="35" y1="2" x2="35" y2="10" />
              <line x1="18" y1="6" x2="23" y2="12" />
              <line x1="52" y1="6" x2="47" y2="12" />
            </svg>
            <div className="jg-vs-body">
              <IconGem />
              <p className="jg-vs-cap">Votre</p>
              <p className="jg-vs-name">Valeur perçue</p>
              <hr />
              <ul>
                <li>Claire</li>
                <li>Crédible</li>
                <li>Évidente</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="jg-vs-foot jg-vs-rise" style={{ transitionDelay: "2.6s" }}>
          <p className="jg-vs-foot-title">
            <i aria-hidden />
            Votre valeur existe.
            <i aria-hidden />
          </p>
          <p>La décision se joue dans la façon dont elle est perçue.</p>
        </div>
      </div>
    </figure>
  );
}
