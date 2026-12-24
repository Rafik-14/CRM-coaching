import type { Metadata } from "next";
import { Suspense } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Plus } from "lucide-react";
import { Card, SectionHeading } from "@/components/site/blocks";
import { HomeEvents } from "@/components/site/home-events";
import { StepArrow, StepConnector } from "@/components/site/step-arrow";
import { HeroRevealer } from "@/components/site/hero-revealer";
import { CASES, DOMAINS, offerColor } from "@/components/site/content";
import yannick from "@/assets/site/yannick.webp";
import alexandre from "@/assets/site/alexandre.webp";
import { ArrowLink, BookingButton, ButtonLink, Container, DotList, Eyebrow, Section } from "@/components/site/ui";
import hero from "@/assets/site/hero.webp";
import heroPoster from "@/assets/site/hero-poster.png";
import heroStyles from "@/components/site/home-hero.module.css";
import methode from "@/assets/site/methode.webp";
import apropos from "@/assets/site/apropos.webp";
import logoDirection from "@/assets/site/situation-direction.webp";
import logoValeur from "@/assets/site/situation-valeur.webp";
import logoPositionnement from "@/assets/site/situation-positionnement.webp";
import logoMoment from "@/assets/site/situation-moment-decisif.webp";
import { bookingHref } from "@/components/site/nav";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Jérémy Galéa · Méthode JG® — Révéler votre potentiel" },
  description:
    "Ne soyez pas seulement compétent. Soyez évident. Accompagnements individuels, formations et conférences pour vous démarquer, affirmer votre positionnement et convaincre avec impact. France • Suisse.",
  alternates: { canonical: "/" },
};

/** « Votre situation »: one brand colour and one of Jérémy's logos per card. */
const SITUATIONS = [
  {
    title: "Vous cherchez votre direction",
    text: "Mieux vous connaître, donner du sens à votre parcours et identifier ce qui vous distingue pour construire une trajectoire qui vous ressemble.",
    logo: logoDirection,
    color: "var(--jg-navy)",
  },
  {
    title: "Vous souhaitez faire reconnaître votre valeur",
    text: "Mieux valoriser votre expérience, affirmer votre singularité et savoir présenter ce que vous apportez, notamment dans les moments de recrutement ou d’évolution.",
    logo: logoValeur,
    color: "var(--jg-gold-ink)",
  },
  {
    title: "Vous voulez affirmer votre positionnement",
    text: "Clarifier votre identité professionnelle, votre proposition de valeur et votre différence pour être mieux compris et identifié.",
    logo: logoPositionnement,
    color: "var(--jg-teal)",
  },
  {
    title: "Vous devez faire la différence dans un moment décisif",
    text: "Entretien, prise de poste, négociation, prise de parole ou décision stratégique : préparer ces moments pour exprimer votre valeur avec justesse et impact.",
    logo: logoMoment,
    color: "var(--jg-offer-bilan)",
  },
] as const;

/** The three steps, all visible at a glance; same three colours as before (navy, gold, teal). */
const STEPS = [
  {
    title: "Clarifier",
    tone: "bg-navy text-white",
    accent: "text-gold",
    titleTone: "text-white",
    text: "Comprendre où vous en êtes et ce qui compte réellement pour vous.",
    detail: "Avant de vouloir convaincre les autres, il faut comprendre ce qui nous caractérise.",
    points: ["Faire le point sur son parcours", "Identifier ses ressources et ses aspirations", "Comprendre ses enjeux et ses priorités"],
    result: "On comprend mieux où l’on en est.",
  },
  {
    title: "Révéler",
    tone: "bg-gold text-navy",
    accent: "text-navy",
    titleTone: "text-navy",
    text: "Identifier ce qui vous distingue et ce qui constitue votre valeur.",
    detail: "Il ne s’agit pas de devenir quelqu’un d’autre, mais de découvrir ce qui nous rend singulier.",
    points: ["Identifier ses forces et ses particularités", "Faire émerger sa véritable valeur ajoutée", "Clarifier ce qui nous distingue"],
    result: "On comprend mieux ce que l’on apporte.",
  },
  {
    title: "Incarner",
    tone: "bg-[var(--jg-teal)] text-white",
    accent: "text-white",
    titleTone: "text-white",
    text: "Savoir exprimer votre valeur avec justesse, confiance et impact.",
    detail: "Une valeur identifiée doit pouvoir être exprimée et perçue.",
    points: [
      "Savoir présenter sa valeur",
      "Développer une expression cohérente et convaincante",
      "Adopter une posture juste dans les moments importants",
    ],
    result: "On sait mieux faire comprendre et reconnaître sa valeur.",
  },
] as const;

/** Project portraits used in the homepage case-study rows. */
const CASE_PHOTOS: Record<(typeof CASES)[number]["slug"], StaticImageData> = { yannick, alexandre };

/** Each formula's link takes its colour (text and underline), like its name and side line. */
const OFFER_LINK = "text-[var(--offer)] [&_span]:decoration-[var(--offer)]";

/** Shared card hover: a small lift and a softer, deeper shadow. */
const CARD_HOVER =
  "transition-[transform,translate,box-shadow,background-color,border-color] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(23,37,54,0.16)] motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const HERO_DOMAINS = ["Accompagnements individuels", "Conseil", "Formations", "Conférences"] as const;

/** The three formulas of the home page (« MODIFICATIONS SITE WEB », Dec. 2026); each keeps its colour (OFFER_COLORS) on Accompagnements too. */
const OFFERS = [
  {
    slug: "focus-decisif",
    need: "Besoin ciblé",
    name: "Focus Décisif JG®",
    tagline: "Prenez votre place. Maîtrisez votre message. Faites la différence.",
    heading: "Un moment important à préparer ?",
    paragraphs: [
      "Entretien, négociation, prise de poste ou prise de parole.",
      "Le Focus Décisif JG® vous aide à vous présenter, exprimer vos idées et valoriser votre expérience.",
    ],
    goal: "Clarifier votre message, identifier vos arguments essentiels et adopter une posture juste et convaincante.",
    items: [
      "Une séance individuelle ciblée",
      "Un travail préparatoire adapté à votre situation",
      "Des pistes concrètes pour passer à l’action",
    ],
    note: "Format : 1 séance ciblée de 75 minutes.",
    link: "Découvrir le Focus Décisif JG®",
    href: "/accompagnements#focus-decisif",
  },
  {
    slug: "architecture-identitaire",
    need: "Identité et positionnement",
    name: "Architecture Identitaire JG®",
    tagline: "Comprendre ce qui fait réellement votre valeur.",
    heading: "Besoin de prendre du recul sur votre parcours ?",
    paragraphs: [
      "Pour mieux vous connaître et comprendre ce qui vous distingue.",
      "L’Architecture Identitaire JG® vous aide à explorer vos ressources, vos valeurs, vos motivations et les éléments de votre identité professionnelle.",
    ],
    goal: "Clarifier ce qui vous caractérise et poser les bases d’un positionnement cohérent avec qui vous êtes et ce que vous souhaitez apporter.",
    items: [
      "Un travail individuel approfondi",
      "L’exploration de vos ressources et de votre identité",
      "Une clarification de votre valeur et de votre positionnement",
    ],
    note: "Format : 3 séances individuelles de 75 minutes.",
    link: "Découvrir l’Architecture Identitaire JG®",
    href: "/accompagnements#architecture-identitaire",
  },
  {
    slug: "parcours-signature",
    need: "Parcours approfondi",
    name: "Parcours Signature JG®",
    tagline: "Révélez votre potentiel. Incarnez votre identité.",
    heading: "Envie d’aller plus loin qu’un besoin ponctuel ?",
    paragraphs: [
      "Pour construire un positionnement professionnel solide et cohérent.",
      "Le Parcours Signature JG® est une démarche approfondie pour explorer vos mécanismes, révéler vos ressources, dépasser vos freins et construire une identité pleinement assumée.",
    ],
    goal: "Aligner qui vous êtes, ce que vous apportez et la manière dont vous le faites percevoir.",
    items: ["6 séances individuelles", "Le Workbook Signature JG®", "Des exercices et travaux interséances"],
    note: "Format : 6 séances individuelles.",
    link: "Découvrir le Parcours Signature JG®",
    href: "/accompagnements/parcours-signature",
  },
] as const;

function OfferCopy({ offer, dark = false }: { offer: (typeof OFFERS)[number]; dark?: boolean }) {
  return (
    <div className={cn("grid gap-4", dark && "text-white/85")}>
      <h3 className={cn("font-heading text-[17px] leading-snug font-semibold", dark ? "text-white" : "text-navy")}>
        {offer.heading}
      </h3>
      {offer.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {offer.goal && (
        <p className={cn("border-l-2 border-gold pl-4 font-semibold", dark ? "text-white" : "text-navy")}>
          <strong>L’objectif</strong>
          <br />
          {offer.goal}
        </p>
      )}
    </div>
  );
}

function OfferIncludes({ offer, dark = false }: { offer: (typeof OFFERS)[number]; dark?: boolean }) {
  return (
    <div className="jg-small">
      <p className={cn("font-semibold", dark ? "text-white" : "text-navy")}>Votre accompagnement comprend :</p>
      <ul className="mt-2 grid gap-1.5">
        {offer.items.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <Check
              aria-hidden
              className={cn("mt-[3px] size-4 shrink-0", dark ? "text-gold" : "text-[var(--offer)]")}
              strokeWidth={2.5}
            />
            {item}
          </li>
        ))}
      </ul>
      {offer.note && <p className={cn("mt-3 font-semibold", dark ? "text-white" : "text-navy")}>{offer.note}</p>}
    </div>
  );
}

/** Full offer details, used in the phone accordion. */
function OfferBody({ offer }: { offer: (typeof OFFERS)[number] }) {
  return (
    <div className="grid gap-4">
      <OfferCopy offer={offer} />
      <OfferIncludes offer={offer} />
    </div>
  );
}

/** Key sentence on a navy band: white line, gold line, hairline, small label. */
function Punchline({
  first,
  second,
  label,
  tone = "navy",
}: {
  first: string;
  second: string;
  label: string;
  tone?: "white" | "navy";
}) {
  const dark = tone === "navy";
  return (
    <Section tone={tone} size="compact">
      <Container className="text-center">
        <div className={cn("mx-auto", dark && "jg-glow")}>
          <p className={cn("jg-h2 font-heading font-semibold", dark ? "text-white/70" : "text-[var(--jg-anthracite)]/70")}>{first}</p>
          <p className={cn("jg-h2 mt-2 font-heading font-semibold md:mt-3", dark ? "text-gold" : "text-navy")}>{second}</p>
        </div>
        <span
          aria-hidden
          className={cn("mx-auto mt-8 block h-px max-w-[760px]", dark ? "bg-white/25" : "bg-[var(--jg-light-gray)]")}
        />
        <p
          className={cn(
            "mt-5 font-heading text-[13px] font-semibold tracking-[0.16em] uppercase",
            dark ? "text-white/85" : "text-[var(--jg-gold-ink)]",
          )}
        >
          {label}
        </p>
      </Container>
    </Section>
  );
}

/** Structured data for search engines: who Jérémy is and what he offers. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Jérémy Galéa — Méthode JG®",
  slogan: "Révéler votre potentiel",
  url: SITE_URL,
  image: `${SITE_URL}/opengraph-image`,
  areaServed: ["FR", "CH"],
  founder: { "@type": "Person", name: "Jérémy Galéa", jobTitle: "Coach & formateur, créateur de la Méthode JG®" },
  knowsAbout: [...DOMAINS],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      {/* 1 — Poster-inspired hero. The existing site header provides the navigation. */}
      <section className={`${heroStyles.hero} ${heroStyles.posterHero}`} style={{ containerType: "inline-size" }}>
        <div
          className={heroStyles.scene}
          style={{
            position: "relative",
            height: "max(620px, 62.5cqw)",
            maxHeight: 900,
            overflow: "hidden",
            isolation: "isolate",
          }}
        >
          <div aria-hidden="true" className={heroStyles.circle} />
          <p aria-hidden="true" className={`${heroStyles.name} font-heading`}>
            JÉRÉMY
          </p>
          <Image
            src={heroPoster}
            alt="Jérémy Galéa, coach et formateur"
            preload
            quality={90}
            sizes="(min-width: 1280px) 630px, (min-width: 993px) 43.75vw, (min-width: 801px) 434px, 326px"
            className={heroStyles.portrait}
            style={{
              position: "absolute",
              bottom: 0,
              left: "50%",
              width: "auto",
              height: "88%",
              maxWidth: "none",
              transform: "translateX(-42.6%)",
              objectFit: "contain",
              objectPosition: "center bottom",
            }}
          />
          <h1 className={`${heroStyles.headline} font-heading`}>
            Ne soyez pas seulement compétent. Soyez évident.
          </h1>
          <Link href="/methode" className={`${heroStyles.action} ${heroStyles.methodAction}`}>
            <span aria-hidden="true" className={heroStyles.actionCircle}>
              <ArrowUpRight size={23} strokeWidth={1.7} />
            </span>
            <span>
              <strong>La Méthode JG®</strong>
              <br />
              Découvrir
            </span>
          </Link>
          <Link href={bookingHref("accueil-hero")} className={`${heroStyles.action} ${heroStyles.bookingAction}`}>
            Réserver un échange
            <span aria-hidden="true" className={`${heroStyles.actionCircle} ${heroStyles.bookingArrow}`}>
              <ArrowRight size={22} strokeWidth={1.7} />
            </span>
          </Link>
        </div>
      </section>
      <Section
        tone="navy"
        className={`${heroStyles.mobileHero} relative overflow-hidden pt-0 md:pt-16 md:pb-28 lg:pt-20 lg:pb-32`}
      >
        <span aria-hidden className="jg-hero-split pointer-events-none absolute inset-0 hidden lg:block" />
        <svg
          aria-hidden
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-10 w-full md:block lg:h-14"
        >
          <path d="M0 60 C 480 0, 960 0, 1440 60 Z" fill="var(--color-ivory)" />
        </svg>
        <HeroRevealer />
        <Container className="relative grid lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-x-16">
          <div data-hero-reveal-photo className="relative z-10 col-start-1 row-start-1 -mx-5 md:row-start-3 md:mx-auto md:mt-12 md:w-full md:max-w-[520px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
            <div className="overflow-hidden md:rounded-[12px]">
              <Image
                src={hero}
                alt="Jérémy Galéa, coach et formateur, créateur de la Méthode JG®"
                quality={90}
                placeholder="blur"
                sizes="(min-width: 1024px) 520px, (min-width: 640px) 520px, 100vw"
                className="h-[min(82svh,660px)] w-full object-cover object-[50%_18%] jg-settle md:aspect-[4/5] md:h-auto md:object-[50%_25%]"
              />
            </div>
            <span
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(23,37,54,0)_32%,rgba(23,37,54,0.88)_66%,var(--jg-navy)_100%)] md:hidden"
            />
            <svg
              aria-hidden
              className="pointer-events-none absolute -inset-3.5 hidden h-[calc(100%+28px)] w-[calc(100%+28px)] overflow-visible md:block"
            >
              <rect className="jg-frame" width="100%" height="100%" rx="18" fill="none" stroke="var(--color-gold)" strokeWidth="2" pathLength="1" />
            </svg>
          </div>
          <div className="relative z-20 col-start-1 row-start-1 self-end pb-8 md:pb-0 lg:self-end">
            <Eyebrow className="md:hidden [.jg-on-navy_&]:text-gold">Jérémy Galéa · Méthode JG®</Eyebrow>
            <h1 className="jg-h1 mt-3 md:mt-0">
              Ne soyez pas seulement compétent. <em className="jg-type text-gold">
                <span>Soyez évident.</span>
              </em>
            </h1>
            <p className="mt-4 font-heading text-[1.125rem] leading-snug font-semibold text-white md:mt-6 md:text-[1.375rem]">
              Votre valeur existe. Encore <span className="whitespace-nowrap">faut-il</span> qu’elle soit comprise, reconnue et exprimée.
            </p>
          </div>
          <div className="relative z-20 col-start-1 row-start-2 md:mt-6 lg:self-start">
            <p className="max-w-[600px] border-l-2 border-gold/80 pl-5 text-white/85">
              J’accompagne les personnes et les organisations à identifier ce qui les distingue, clarifier leur positionnement
              et exprimer pleinement leur valeur, pour qu’elle soit reconnue au moment où une décision se prend.
            </p>
            <span aria-hidden className="mt-7 block h-px max-w-[600px] bg-white/25" />
            <DotList
              items={HERO_DOMAINS}
              className="mt-6 font-heading text-[13px] font-semibold tracking-[0.08em] text-gold uppercase"
            />
            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
              <ButtonLink href="/methode" variant="accent" className="max-sm:w-full">
                Découvrir la Méthode JG®
              </ButtonLink>
              <ArrowLink href={bookingHref("accueil-hero")}>Échanger sur votre situation</ArrowLink>
            </div>
          </div>
        </Container>
      </Section>

      {/* 2 — Votre situation */}
      <Section tone="ivory">
        <Container>
          <div className="grid items-center gap-9 lg:grid-cols-[minmax(0,0.9fr)_minmax(220px,0.72fr)_minmax(0,1.12fr)] lg:gap-10">
            <div>
              <SectionHeading eyebrow="Votre situation" title="Vous avez de la valeur. Mais est-elle réellement perçue ?">
                <p>Vous avez des ressources, de l’expérience, des idées et du potentiel.</p>
                <p>Pourtant, il arrive que votre valeur ne soit pas pleinement comprise, reconnue ou exprimée.</p>
                <p>
                  Selon votre situation, les enjeux ne sont pas les mêmes. Mais une question revient souvent :{" "}
                  <em>comment faire en sorte que ce que vous êtes et ce que vous apportez soit véritablement perçu ?</em>
                </p>
              </SectionHeading>
              <ArrowLink href="/methode" className="mt-5">
                Découvrir la Méthode JG®
              </ArrowLink>
            </div>
            <Image
              src={methode}
              alt="Jérémy Galéa au travail sur un accompagnement"
              placeholder="blur"
              sizes="(min-width: 1024px) 300px, (min-width: 768px) 520px, 100vw"
              className="aspect-[2/3] w-full rounded-[12px] object-cover"
            />
            <ol className="grid gap-2">
              {SITUATIONS.map((s, i) => (
                <li
                  key={s.title}
                  style={{ "--card": s.color } as React.CSSProperties}
                  className={cn(
                    "group grid grid-cols-[36px_1fr] gap-3 rounded-[12px] border-l-[3px] border-transparent p-4 hover:border-[var(--card)] hover:bg-white",
                    CARD_HOVER,
                  )}
                >
                  <Image src={s.logo} alt="" sizes="36px" className="size-9 shrink-0 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none" />
                  <div>
                    <h3 className="font-heading text-[15px] leading-snug font-semibold text-navy">
                      <span className="mr-1 text-[var(--jg-gold-ink)] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      — {s.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-relaxed">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className={cn("jg-on-navy mt-12 rounded-[12px] bg-navy p-6 text-white md:p-10", CARD_HOVER)}>
            <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center md:gap-8">
              <div>
                <h3 className="font-heading text-[1.25rem] leading-snug font-semibold text-white md:text-[1.5rem]">
                  Et si votre organisation avait, elle aussi, besoin de révéler sa valeur ?
                </h3>
                <p className="mt-3 max-w-[820px] text-white/85">
                  J’accompagne également les entreprises, les équipes et les professionnels RH dans leurs enjeux de
                  positionnement, de développement humain et d’impact relationnel.
                </p>
              </div>
              <ArrowLink href="/pour-qui#entreprises" className="shrink-0 [.jg-on-navy_&]:text-gold">
                Découvrir les accompagnements pour les organisations
              </ArrowLink>
            </div>
          </div>
        </Container>
      </Section>

      {/* 3 — Punchline 01 */}
      <Punchline
        first="On ne choisit pas toujours le plus compétent."
        second="On choisit celui dont la valeur est la plus évidente."
        label="Méthode JG®"
        tone="white"
      />

      {/* 4 — La Méthode JG®, then its three steps (the large diagram is only on the Méthode page) */}
      <Section tone="ivory">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:gap-16">
            <SectionHeading eyebrow="La Méthode JG®" title="Un parcours en 3 étapes pour rendre votre valeur évidente." />
            <div className="jg-prose lg:pt-12">
              <p>
                Une démarche structurée pour mieux comprendre ce qui vous distingue, savoir l’exprimer et le faire
                reconnaître.
              </p>
              <p>
                Vous pouvez ainsi mieux expliquer ce que vous apportez, ce qui vous différencie et la contribution que vous
                souhaitez incarner.
              </p>
              <ArrowLink href="/methode" className="mt-4">
                Comprendre la Méthode JG®
              </ArrowLink>
            </div>
          </div>
          <div className="relative mx-auto mt-12 max-w-[1120px] md:mt-16">
            <ol data-step-list className="grid gap-10 md:gap-12">
              {STEPS.map((step, i) => (
                <li
                  key={step.title}
                  data-step-card={i}
                  className={cn(
                    "relative z-10 grid gap-5 rounded-[14px] p-6 shadow-[0_8px_24px_rgba(23,37,54,0.08)] md:p-8 lg:grid-cols-[1fr_1fr] lg:gap-7",
                    step.tone,
                    CARD_HOVER,
                    i === 0 && "md:w-[76%]",
                    i === 1 && "md:ml-[12%] md:w-[76%]",
                    i === 2 && "md:ml-[24%] md:w-[76%]",
                  )}
                >
                  <div className="lg:border-r lg:border-current/25 lg:pr-7">
                    <h3 className="font-heading text-[1.375rem] leading-tight font-semibold md:text-[1.625rem]">
                      <span className={cn("mr-2 text-[2rem] font-medium tabular-nums md:text-[2.5rem]", step.accent)}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className={step.titleTone}>{step.title}</span>
                    </h3>
                    <p className="mt-2 font-semibold">{step.text}</p>
                    <p className="mt-4 text-[15px] leading-relaxed">{step.detail}</p>
                  </div>
                  <div className="flex flex-col">
                    <ul className="grid gap-2.5">
                      {step.points.map((point) => (
                        <li key={point} className="flex items-start gap-3">
                          <Check aria-hidden className={cn("mt-1 size-4 shrink-0", step.accent)} strokeWidth={3} />
                          {point}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-5 rounded-[8px] bg-black/10 px-4 py-3 font-heading text-[15px] leading-snug font-medium italic">
                      {step.result}
                    </p>
                  </div>
                  {i < STEPS.length - 1 && (
                    <StepArrow
                      direction="down"
                      className="absolute -bottom-[34px] left-1/2 size-[26px] -translate-x-1/2 text-[var(--jg-gold-ink)] md:hidden"
                    />
                  )}
                </li>
              ))}
            </ol>
            <StepConnector from={0} to={1} side="right" className="hidden md:block" />
            <StepConnector from={1} to={2} side="left" className="hidden md:block" />
          </div>
          <blockquote className="mx-auto mt-12 max-w-[940px] text-center font-heading text-[1.25rem] leading-snug text-navy md:mt-16 md:text-[1.625rem]">
            «&nbsp;Parce que votre valeur ne devrait pas seulement exister.{" "}
            <strong className="font-semibold md:block">
              Elle devrait pouvoir se voir, se comprendre et se reconnaître.&nbsp;»
            </strong>
          </blockquote>
        </Container>
      </Section>

      {/* 5 — Punchline 02 */}
      <Punchline
        first="Savoir ce que vous valez est une force."
        second="Savoir le rendre évident est un pouvoir."
        label="Clarifier · Révéler · Incarner"
      />

      {/* 6 — Vos accompagnements */}
      <Section>
        <Container>
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <SectionHeading eyebrow="Vos accompagnements" title="Trois façons de révéler votre valeur.">
              <p>
                <strong>Trois besoins, trois profondeurs d’accompagnement, une même méthode.</strong>
              </p>
            </SectionHeading>
            <div className="jg-prose lg:pt-12">
              <p>
                Que vous ayez besoin de préparer une échéance importante, de mieux comprendre ce qui vous distingue ou de
                construire une identité professionnelle pleinement assumée, je vous propose trois formats d’accompagnement
                adaptés à votre situation et à vos objectifs.
              </p>
              <p>
                Chaque accompagnement repose sur la Méthode JG® et vous aide à mieux comprendre votre valeur, à l’exprimer et à
                la faire reconnaître.
              </p>
            </div>
          </div>
          {/* Phones: fold-out list, the first one open. Each formula keeps its colour (number, line, subtitle). */}
          <div className="mt-8 border-t border-[var(--jg-light-gray)] md:hidden">
            {OFFERS.map((offer, i) => (
              <details
                key={offer.name}
                open={i === 0}
                style={{ "--offer": offerColor(offer.slug) } as React.CSSProperties}
                className="group border-b border-l-4 border-[var(--jg-light-gray)] border-l-[var(--offer)] pl-3"
              >
                <summary className="flex cursor-pointer list-none items-start gap-3 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">
                    <span className="mb-1 block font-heading text-[14px] font-medium text-[var(--offer)]">
                      {String(i + 1).padStart(2, "0")} · {offer.need}
                    </span>
                    <span className="block font-heading text-[15px] font-semibold tracking-[0.04em] text-[var(--offer)] uppercase">{offer.name}</span>
                    <span className="mt-0.5 block font-heading text-[15px] leading-snug font-medium text-[var(--offer)] italic">{offer.tagline}</span>
                  </span>
                  <Plus aria-hidden className="mt-0.5 size-5 shrink-0 text-navy transition-transform duration-200 group-open:rotate-45" />
                </summary>
                <div className="pb-5">
                  <OfferBody offer={offer} />
                  <ArrowLink href={offer.href} className={cn("mt-2", OFFER_LINK)}>
                    {offer.link}
                  </ArrowLink>
                </div>
              </details>
            ))}
          </div>
          {/* Tablet and desktop: one wide row per formula, with the need, approach and outcomes kept distinct. */}
          <ul className="mt-12 hidden gap-5 md:grid">
            {OFFERS.map((offer, i) => {
              const dark = i === OFFERS.length - 1;
              return (
                <li
                  key={offer.name}
                  style={{ "--offer": dark ? "var(--color-gold)" : offerColor(offer.slug) } as React.CSSProperties}
                >
                  <Card
                    className={cn(
                      "border-transparent p-5 hover:border-[var(--offer)] md:p-7",
                      CARD_HOVER,
                      dark ? "bg-navy text-white" : i === 1 ? "bg-[color-mix(in_oklab,var(--jg-light-gray)_45%,white)]" : "bg-ivory",
                    )}
                  >
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)_minmax(0,0.9fr)] lg:divide-x lg:divide-[var(--jg-light-gray)]">
                      <div className="flex flex-col items-start lg:pr-6">
                        <p className={cn("font-heading text-[13px] font-semibold tracking-[0.12em] uppercase", dark ? "text-gold" : "text-[var(--offer)]")}>
                          {String(i + 1).padStart(2, "0")} · {offer.need}
                        </p>
                        <h3 className={cn("jg-h4 mt-3 font-heading font-semibold", dark ? "text-white" : "text-navy")}>{offer.name}</h3>
                        <p className={cn("mt-2 font-heading text-[15px] leading-snug font-medium italic", dark ? "text-white/85" : "text-[var(--offer)]")}>
                          {offer.tagline}
                        </p>
                        {offer.note && (
                          <p className={cn("mt-3 rounded-[6px] px-3 py-2 text-[13px]", dark ? "bg-white/10 text-white" : "bg-white text-navy")}>
                            {offer.note}
                          </p>
                        )}
                        <ArrowLink href={offer.href} className={cn("mt-4", OFFER_LINK, dark && "[.jg-on-navy_&]:text-gold")}>
                          {offer.link}
                        </ArrowLink>
                      </div>
                      <div className="lg:px-6">
                        <OfferCopy offer={offer} dark={dark} />
                      </div>
                      <div className="lg:pl-6">
                        <OfferIncludes offer={offer} dark={dark} />
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
          <div className={cn("mt-12 flex flex-col gap-6 rounded-[12px] bg-ivory p-7 md:flex-row md:items-center md:justify-between md:p-10", CARD_HOVER)}>
            <div>
              <Eyebrow>Vous hésitez entre plusieurs accompagnements ?</Eyebrow>
              <p className="jg-h3 mt-3 font-heading font-semibold text-navy">Commençons par votre situation.</p>
              <p className="mt-2">En 20 minutes, échangeons sur votre besoin, votre objectif et les prochaines étapes possibles.</p>
            </div>
            <div className="shrink-0">
              <BookingButton source="accueil-accompagnements" />
              <p className="jg-small mt-2">20 minutes · Sans engagement</p>
            </div>
          </div>
        </Container>
      </Section>

      {/* 6 bis — Conférences & ateliers (only when there are events) */}
      <Suspense fallback={null}>
        <HomeEvents />
      </Suspense>

      {/* 7 — Transformations */}
      <Section tone="ivory">
        <Container>
          <div className="mx-auto max-w-[900px] text-center">
            <Eyebrow>Transformations</Eyebrow>
            <span aria-hidden className="mx-auto mt-4 block h-0.5 w-12 bg-gold" />
            <h2 className="jg-h2 mt-6">Quand on comprend mieux son parcours, on ne se présente plus de la même manière.</h2>
            <p className="mt-6">
              Révéler ce qui faisait déjà leur valeur a transformé leur manière de se positionner, de décider et d’agir.
            </p>
            <p className="mt-3 font-heading font-semibold text-navy">Deux parcours. Deux situations. Deux transformations.</p>
          </div>
          <ul className="mt-12 grid gap-14 md:gap-16">
            {CASES.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/transformations#${c.slug}`}
                  className={cn(
                    "group grid items-center gap-8 rounded-[16px] p-4 hover:bg-white md:p-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(260px,0.75fr)]",
                    CARD_HOVER,
                    c.slug === "alexandre" && "lg:grid-cols-[minmax(260px,0.75fr)_minmax(0,1.25fr)]",
                  )}
                >
                  <span
                    className={cn(
                      "lg:col-start-1",
                      c.slug === "yannick" && "self-start",
                      c.slug === "alexandre" && "lg:col-start-2 lg:row-start-1",
                    )}
                  >
                    <span className="font-heading text-[13px] font-semibold tracking-[0.16em] text-[var(--jg-gold-ink)] uppercase">
                      Son point de départ
                    </span>
                    <span className="mt-4 block font-heading text-[1.25rem] leading-snug italic text-navy md:text-[1.5rem]">
                      « {c.teaser} »
                    </span>
                    <span className="mt-6 block border-t border-[var(--jg-light-gray)] pt-5">
                      <span className="jg-h4 block font-heading font-semibold text-navy">{c.name}</span>
                      <span className="jg-small block">{c.domain}</span>
                    </span>
                    <span className="mt-5 inline-flex items-center gap-2 font-heading text-[15px] font-semibold text-navy underline decoration-gold decoration-2 underline-offset-[6px]">
                      Lire le cas pratique
                      <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </span>
                  <span
                    className={cn(
                      "relative mx-auto block w-full max-w-[360px] overflow-hidden rounded-[12px] bg-white",
                      c.slug === "yannick" ? "aspect-[2/3]" : "aspect-square",
                      c.slug === "alexandre" && "lg:col-start-1 lg:row-start-1",
                    )}
                  >
                    <Image
                      src={CASE_PHOTOS[c.slug]}
                      alt={c.slug === "yannick" ? "Yannick, portrait en costume" : "Alexandre, portrait souriant"}
                      fill
                      placeholder="blur"
                      sizes="(min-width: 1024px) 360px, (min-width: 768px) 60vw, 100vw"
                      className={cn(
                        "transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none",
                        c.slug === "yannick" ? "object-contain" : "object-cover",
                      )}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center">
            <ButtonLink href="/transformations" variant="accent">
              Découvrir 2 cas pratiques
            </ButtonLink>
          </div>
        </Container>
      </Section>

      {/* 8 — Jérémy Galéa */}
      <Section>
        <Container className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <Image
            src={apropos}
            alt="Jérémy Galéa, assis dans un fauteuil, à l’écoute"
            placeholder="blur"
            sizes="(min-width: 1024px) 460px, 100vw"
            className="aspect-[4/5] w-full max-w-[460px] rounded-[12px] object-cover"
          />
          <div>
            <SectionHeading eyebrow="Créateur de la Méthode JG®" title="Jérémy Galéa">
              <p className="font-heading text-[1.25rem] leading-snug font-medium text-navy">
                Je ne cherche pas à vous faire devenir quelqu’un d’autre.
              </p>
              <p>
                Je cherche à comprendre ce qui fait votre singularité, à révéler ce qui relie votre parcours et à vous aider à
                exprimer pleinement votre valeur.
              </p>
              <p>Depuis plus de 10 ans, j’accompagne des personnes aux parcours et aux situations très différents.</p>
              <p>
                Mon rôle est de vous aider à prendre ce recul, à mettre des mots sur ce qui vous caractérise et à trouver la
                manière juste de le faire reconnaître.
              </p>
              <p>
                Parce qu’un accompagnement réussi ne vous transforme pas en quelqu’un d’autre. Il vous permet de devenir
                pleinement vous-même.
              </p>
            </SectionHeading>
            <ArrowLink href="/a-propos" className="mt-8">
              Découvrir mon parcours
            </ArrowLink>
          </div>
        </Container>
      </Section>

      {/* 9 — Punchline 03 and call to action */}
      <Section tone="navy">
        <Container>
          <div className="max-w-[780px]">
            <Eyebrow className="[.jg-on-navy_&]:text-gold">Méthode JG® · Jérémy Galéa</Eyebrow>
            <span aria-hidden className="mt-4 block h-0.5 w-12 bg-gold" />
            <h2 className="jg-h2 mt-6 max-w-[760px]">
              Je vous aide à rendre votre valeur évidente au moment où une décision se prend.
            </h2>
            <p className="mt-5 font-heading text-[1.125rem] leading-snug font-semibold text-white/85 md:text-[1.25rem]">
              Et si c’était le moment de révéler ce qui vous distingue ?
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <BookingButton
                source="accueil-final"
                label="Échanger sur votre situation"
                variant="accent"
              />
              <ArrowLink href="/methode">Découvrir la Méthode JG®</ArrowLink>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
