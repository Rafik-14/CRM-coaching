import type { Metadata } from "next";
import { Suspense } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, ChevronRight, Gem, Plus, Rocket, Search } from "lucide-react";
import { Card, SectionHeading } from "@/components/site/blocks";
import { HomeEvents } from "@/components/site/home-events";
import { CASES, DOMAINS, offerColor } from "@/components/site/content";
import yannick from "@/assets/site/yannick.webp";
import alexandre from "@/assets/site/alexandre.webp";
import { ArrowLink, BookingButton, ButtonLink, Container, DotList, Eyebrow, Section } from "@/components/site/ui";
import hero from "@/assets/site/hero.webp";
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
    icon: Search,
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
    icon: Gem,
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
    icon: Rocket,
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

/** Small round photo on each case-study card (Jérémy, V4). */
const CASE_PHOTOS: Record<(typeof CASES)[number]["slug"], StaticImageData> = { yannick, alexandre };

/** Each formula's link takes its colour (text and underline), like its name and side line. */
const OFFER_LINK = "text-[var(--offer)] [&_span]:decoration-[var(--offer)]";

const HERO_DOMAINS = ["Accompagnements individuels", "Conseil", "Formations", "Conférences"] as const;

/** The three formulas of the home page (« MODIFICATIONS SITE WEB », Dec. 2026); each keeps its colour (OFFER_COLORS) on Accompagnements too. */
const OFFERS = [
  {
    slug: "focus-decisif",
    need: "Besoin ciblé",
    name: "Focus Décisif JG®",
    tagline: "Prenez votre place. Maîtrisez votre message. Faites la différence.",
    paragraphs: [
      "Vous avez un entretien, une négociation, une prise de poste ou une prise de parole importante à préparer ?",
      "Le Focus Décisif JG® vous accompagne dans la préparation de ces moments où votre manière de vous présenter, d’exprimer vos idées et de valoriser votre expérience peut faire la différence.",
    ],
    goal: "L’objectif : clarifier votre message, identifier vos arguments essentiels et adopter une posture juste et convaincante.",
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
    paragraphs: [
      "Vous ressentez le besoin de prendre du recul sur votre parcours, de mieux vous connaître et de comprendre ce qui vous distingue ?",
      "L’Architecture Identitaire JG® vous aide à explorer vos ressources, vos valeurs, vos motivations et les éléments qui composent votre identité professionnelle.",
    ],
    goal: "L’objectif : faire émerger une vision plus claire de ce qui vous caractérise et construire les bases d’un positionnement cohérent avec qui vous êtes et ce que vous souhaitez apporter.",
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
    paragraphs: [
      "Vous souhaitez aller plus loin qu’une clarification ou qu’un besoin ponctuel ? Vous ressentez le besoin de construire un positionnement professionnel solide, cohérent avec qui vous êtes et avec ce que vous souhaitez apporter.",
      "Le Parcours Signature JG® vous accompagne dans une démarche approfondie pour explorer vos mécanismes, révéler vos ressources, dépasser vos freins et construire une identité pleinement assumée. De la compréhension de votre potentiel à son incarnation concrète, vous apprenez à aligner qui vous êtes, ce que vous apportez et la manière dont vous le faites percevoir.",
    ],
    goal: null,
    items: ["6 séances individuelles", "Le Workbook Signature JG®", "Des exercices et travaux interséances"],
    note: null,
    link: "Découvrir le Parcours Signature JG®",
    href: "/accompagnements/parcours-signature",
  },
] as const;

/** Text of one formula, shared by the phone list and the larger-screen cards. */
function OfferBody({ offer }: { offer: (typeof OFFERS)[number] }) {
  return (
    <div className="grid gap-4">
      {offer.paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {offer.goal && <p className="font-semibold text-navy">{offer.goal}</p>}
      <div className="jg-small">
        <p className="font-semibold text-navy">Votre accompagnement comprend :</p>
        <ul className="mt-2 grid gap-1.5">
          {offer.items.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check aria-hidden className="mt-[3px] size-4 shrink-0 text-[var(--offer)]" strokeWidth={2.5} />
              {item}
            </li>
          ))}
        </ul>
        {offer.note && <p className="mt-3 font-semibold text-navy">{offer.note}</p>}
      </div>
    </div>
  );
}

/** Key sentence on a navy band: white line, gold line, hairline, small label. */
function Punchline({ first, second, label }: { first: string; second: string; label: string }) {
  return (
    <Section tone="navy" size="compact">
      <Container className="text-center">
        <div className="jg-glow mx-auto">
          <p className="jg-h2 font-heading font-semibold">{first}</p>
          <p className="jg-h2 mt-2 font-heading font-semibold text-gold md:mt-3">{second}</p>
        </div>
        <span aria-hidden className="mx-auto mt-8 block h-px max-w-[760px] bg-white/25" />
        <p className="mt-5 font-heading text-[13px] font-semibold tracking-[0.16em] text-white/85 uppercase">{label}</p>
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
      {/* 1 — Hero. Phones: full-width photo with the title on it. Tablet: text then photo. Desktop: text left, portrait right. */}
      <Section tone="navy" className="relative overflow-hidden pt-0 md:pt-16 md:pb-28 lg:pt-20 lg:pb-32">
        {/* Calm backdrop: on desktop the background splits at an angle, a lighter navy under the photo; from tablets up a soft ivory curve leads into the next section. */}
        <span aria-hidden className="jg-hero-split pointer-events-none absolute inset-0 hidden lg:block" />
        <svg
          aria-hidden
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-10 w-full md:block lg:h-14"
        >
          <path d="M0 60 C 480 0, 960 0, 1440 60 Z" fill="var(--color-ivory)" />
        </svg>
        <Container className="relative grid lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-x-16">
          <div className="relative col-start-1 row-start-1 -mx-5 md:row-start-3 md:mx-auto md:mt-12 md:w-full md:max-w-[520px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0">
            {/* The photo settles while a gold line draws itself around it (the line from tablets up). */}
            <div className="overflow-hidden md:rounded-[12px]">
              <Image
                src={hero}
                alt="Jérémy Galéa, coach et formateur, créateur de la Méthode JG®"
                priority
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
          <div className="relative z-10 col-start-1 row-start-1 self-end pb-8 md:pb-0 lg:self-end">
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
          <div className="col-start-1 row-start-2 md:mt-6 lg:self-start">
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
          <SectionHeading eyebrow="Votre situation" title="Vous avez de la valeur. Mais est-elle réellement perçue ?">
            <p>Vous avez des ressources, de l’expérience, des idées et du potentiel.</p>
            <p>Pourtant, il arrive que votre valeur ne soit pas pleinement comprise, reconnue ou exprimée.</p>
            <p>
              Selon votre situation, les enjeux ne sont pas les mêmes. Mais une question revient souvent :{" "}
              <em>comment faire en sorte que ce que vous êtes et ce que vous apportez soit véritablement perçu ?</em>
            </p>
          </SectionHeading>
          <ol className="mt-10 grid gap-5 md:mt-12 md:grid-cols-2 md:gap-6">
            {SITUATIONS.map((s, i) => (
              <li
                key={s.title}
                style={{ "--tone": s.color } as React.CSSProperties}
                className="flex items-start gap-4 rounded-[12px] border-2 border-[var(--tone)] bg-[color-mix(in_oklab,var(--tone)_7%,white)] p-5 md:gap-6 md:p-8"
              >
                <Image src={s.logo} alt="" sizes="80px" className="size-14 shrink-0 md:size-20" />
                <div>
                  <h3 className="font-heading text-[1.0625rem] leading-snug font-semibold text-[var(--tone)] md:text-[1.25rem]">
                    <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span> — {s.title}
                  </h3>
                  <p className="mt-2 md:mt-3">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Plus aria-hidden className="mx-auto my-6 size-8 text-[var(--jg-gold-ink)] md:my-8" />
          <div className="jg-on-navy rounded-[12px] bg-navy p-6 text-white md:p-10">
            <h3 className="font-heading text-[1.25rem] leading-snug font-semibold text-gold md:text-[1.5rem]">
              Et si votre organisation avait, elle aussi, besoin de révéler sa valeur ?
            </h3>
            <p className="mt-3 max-w-[820px] text-white/85">
              J’accompagne également les entreprises, les équipes et les professionnels RH dans leurs enjeux de positionnement,
              de développement humain et d’impact relationnel.
            </p>
            <ArrowLink href="/pour-qui#entreprises" className="mt-3 [.jg-on-navy_&]:text-gold">
              Découvrir les accompagnements pour les organisations
            </ArrowLink>
          </div>
        </Container>
      </Section>

      {/* 3 — Punchline 01 */}
      <Punchline
        first="On ne choisit pas toujours le plus compétent."
        second="On choisit celui dont la valeur est la plus évidente."
        label="Méthode JG®"
      />

      {/* 4 — La Méthode JG®, then its three steps (the large diagram is only on the Méthode page) */}
      <Section>
        <Container>
          <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
            <div>
              <SectionHeading eyebrow="La Méthode JG®" title="Un parcours en 3 étapes pour rendre votre valeur évidente.">
                <p>
                  Une démarche structurée pour mieux comprendre ce qui vous distingue, savoir l’exprimer et le faire
                  reconnaître.
                </p>
                <p>
                  Vous pouvez ainsi mieux expliquer ce que vous apportez, ce qui vous différencie et la contribution que vous
                  souhaitez incarner.
                </p>
              </SectionHeading>
              <ArrowLink href="/methode" className="mt-8">
                Comprendre la Méthode JG®
              </ArrowLink>
            </div>
            <Image
              src={methode}
              alt="Jérémy Galéa au travail sur un accompagnement"
              placeholder="blur"
              sizes="(min-width: 1024px) 440px, 100vw"
              className="h-auto w-full max-w-[440px] rounded-[12px] lg:justify-self-end"
            />
          </div>
          <ol className="mt-12 grid gap-9 md:mt-16 lg:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className={cn("relative flex flex-col rounded-[12px] p-6 md:p-7", step.tone)}>
                <div className="flex items-start gap-4">
                  <step.icon aria-hidden className={cn("size-11 shrink-0", step.accent)} strokeWidth={1.5} />
                  <div className="border-l border-current/40 pl-4">
                    <h3 className="font-heading text-[1.25rem] leading-tight font-bold tracking-[0.06em] uppercase">
                      <span className={cn("mr-2 tabular-nums", step.accent)}>{String(i + 1).padStart(2, "0")}</span>{" "}
                      <span className={step.titleTone}>{step.title}</span>
                    </h3>
                    <p className="mt-2 font-semibold">{step.text}</p>
                  </div>
                </div>
                <p className="mt-5">{step.detail}</p>
                <ul className="mt-5 mb-7 grid gap-2.5">
                  {step.points.map((point) => (
                    <li key={point} className="flex items-start gap-3">
                      <Check aria-hidden className={cn("mt-1 size-4 shrink-0", step.accent)} strokeWidth={3} />
                      {point}
                    </li>
                  ))}
                </ul>
                <p
                  className={cn(
                    "mt-auto rounded-[28px] border border-current px-5 py-2.5 text-center font-heading text-[15px] leading-snug font-medium italic",
                    step.accent,
                  )}
                >
                  {step.result}
                </p>
                {i < STEPS.length - 1 && (
                  <>
                    <ChevronRight aria-hidden className="absolute top-1/2 -right-[31px] hidden size-[26px] -translate-y-1/2 text-[var(--jg-gold-ink)] lg:block" strokeWidth={3} />
                    <ChevronDown aria-hidden className="absolute -bottom-[31px] left-1/2 size-[26px] -translate-x-1/2 text-[var(--jg-gold-ink)] lg:hidden" strokeWidth={3} />
                  </>
                )}
              </li>
            ))}
          </ol>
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
          <SectionHeading eyebrow="Vos accompagnements" title="Trois façons de révéler votre valeur.">
            <p>
              <strong>Trois besoins, trois profondeurs d’accompagnement, une même méthode.</strong>
            </p>
            <p>
              Que vous ayez besoin de préparer une échéance importante, de mieux comprendre ce qui vous distingue ou de construire
              une identité professionnelle pleinement assumée, je vous propose trois formats d’accompagnement adaptés à votre
              situation et à vos objectifs.
            </p>
            <p>
              Chaque accompagnement repose sur la Méthode JG® et vous aide à mieux comprendre votre valeur, à l’exprimer et à la
              faire reconnaître.
            </p>
          </SectionHeading>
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
          {/* Tablet and desktop: three cards side by side, a coloured top line, number and subtitle per formula. */}
          <ul className="mt-12 hidden gap-6 md:grid md:grid-cols-2 lg:grid-cols-3">
            {OFFERS.map((offer, i) => (
              <li key={offer.name} style={{ "--offer": offerColor(offer.slug) } as React.CSSProperties}>
                <Card className="flex h-full flex-col border-l-4 border-l-[var(--offer)]">
                  <p className="font-heading text-[15px] font-semibold text-[var(--offer)] tabular-nums">
                    {String(i + 1).padStart(2, "0")} · {offer.need}
                  </p>
                  <span aria-hidden className="mt-3 block h-0.5 w-8 bg-[var(--offer)]" />
                  <h3 className="jg-h4 mt-5 tracking-[0.04em] text-[var(--offer)] uppercase">{offer.name}</h3>
                  <p className="mt-3 font-heading text-[1.125rem] leading-snug font-semibold text-[var(--offer)] italic">{offer.tagline}</p>
                  <div className="mt-4">
                    <OfferBody offer={offer} />
                  </div>
                  <ArrowLink href={offer.href} className={cn("mt-auto self-start pt-6", OFFER_LINK)}>
                    {offer.link}
                  </ArrowLink>
                </Card>
              </li>
            ))}
          </ul>
          <div className="mt-12 flex flex-col gap-6 rounded-[12px] bg-ivory p-7 md:flex-row md:items-center md:justify-between md:p-10">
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
          <SectionHeading
            eyebrow="Transformations"
            title="Quand on comprend mieux son parcours, on ne se présente plus de la même manière."
          >
            <p>
              Révéler ce qui faisait déjà leur valeur a transformé leur manière de se positionner, de décider et d’agir.
            </p>
            <p>
              <strong>Deux parcours. Deux situations. Deux transformations.</strong>
            </p>
          </SectionHeading>
          <ul className="mt-12 grid gap-6 md:grid-cols-2">
            {CASES.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/transformations#${c.slug}`}
                  className="group flex h-full flex-col rounded-[12px] border border-[var(--jg-light-gray)] bg-white p-7 transition-[border-color,translate] duration-200 hover:-translate-y-px hover:border-navy md:p-9"
                >
                  <span className="flex items-center justify-between gap-4">
                    <span>
                      <span className="jg-h4 block font-heading font-semibold text-navy">{c.name}</span>
                      <span className="jg-small block">{c.domain}</span>
                    </span>
                    <Image
                      src={CASE_PHOTOS[c.slug]}
                      alt=""
                      placeholder="blur"
                      sizes="112px"
                      className="size-20 shrink-0 rounded-full border-2 border-gold object-cover object-[50%_20%] md:size-28"
                    />
                  </span>
                  <span className="mt-6 block font-heading text-[13px] font-semibold tracking-[0.16em] uppercase">
                    Son point de départ
                  </span>
                  <span className="mt-2 block italic">« {c.teaser} »</span>
                  <span className="mt-auto inline-flex items-center gap-2 pt-6 font-heading text-[15px] font-semibold text-navy underline decoration-gold decoration-2 underline-offset-[6px]">
                    Lire le cas pratique
                    <ArrowRight aria-hidden className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <ArrowLink href="/transformations" className="mt-10">
            Découvrir 2 cas pratiques
          </ArrowLink>
        </Container>
      </Section>

      {/* 8 — Jérémy Galéa */}
      <Section>
        <Container className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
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
          <Image
            src={apropos}
            alt="Jérémy Galéa, assis dans un fauteuil, à l’écoute"
            placeholder="blur"
            sizes="(min-width: 1024px) 460px, 100vw"
            className="aspect-[4/5] w-full max-w-[460px] rounded-[12px] object-cover lg:justify-self-end"
          />
        </Container>
      </Section>

      {/* 9 — Punchline 03 and call to action */}
      <Section tone="navy">
        <Container className="text-center">
          <Eyebrow className="[.jg-on-navy_&]:text-gold">Méthode JG® · Jérémy Galéa</Eyebrow>
          <div className="jg-glow mx-auto mt-5">
            <h2 className="jg-h2 mx-auto max-w-[900px]">
              Je vous aide à rendre votre valeur évidente au moment où une décision se prend.
            </h2>
          </div>
          <span aria-hidden className="mx-auto mt-8 block h-px max-w-[760px] bg-white/25" />
          <p className="mt-8 font-heading text-[1.125rem] leading-snug font-semibold md:text-[1.375rem]">
            Et si c’était le moment de révéler ce qui vous distingue ?
          </p>
          <BookingButton
            source="accueil-final"
            label="Échanger sur votre situation"
            variant="accent"
            className="mt-6 w-full max-w-[560px]"
          />
        </Container>
      </Section>
    </>
  );
}
