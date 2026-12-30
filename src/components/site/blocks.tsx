import { ArrowDown, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { BookingButton, Container, Eyebrow, Section } from "./ui";

/** Centred label: without the gold line, which would push the words off the middle. */
export const CENTRED_EYEBROW = "md:justify-center md:[&>span[aria-hidden]]:hidden";

/** Eyebrow (with its gold line) + H2 (+ optional intro, kept to a comfortable reading width). */
export function SectionHeading({
  eyebrow,
  title,
  children,
  as: Tag = "h2",
  num,
  center,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  as?: "h1" | "h2";
  /** Gold section number, shown on phones only (« 01 »). */
  num?: number;
  /** Centred from tablets up, for a heading with nothing beside it. Phones keep the left edge. */
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={cn(Tag === "h1" ? "max-w-[940px]" : "max-w-[820px]", center && "md:mx-auto md:text-center", className)}>
      {(eyebrow || num) && (
        <div className={cn("flex items-baseline gap-3", center && "md:justify-center")}>
          {num && <SectionNumber n={num} />}
          {eyebrow && <Eyebrow rule className={center ? CENTRED_EYEBROW : undefined}>{eyebrow}</Eyebrow>}
        </div>
      )}
      <Tag className={cn(Tag === "h1" ? "jg-h1" : "jg-h2", (eyebrow || num) && "mt-5")}>{title}</Tag>
      {children && <div className={cn("jg-prose mt-6", center && "md:[&>p]:mx-auto md:[&>p]:text-balance!")}>{children}</div>}
    </div>
  );
}

/** « 01 » in gold before a section label — phones only, to give rhythm to the long scroll. */
export function SectionNumber({ n }: { n: number }) {
  return (
    <span aria-hidden className="font-heading text-[2rem] leading-none font-bold text-gold tabular-nums md:hidden">
      {String(n).padStart(2, "0")}
    </span>
  );
}

/** A key sentence set apart, by its size and weight alone. */
export function Statement({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "font-heading text-[1.375rem] leading-[1.25] font-semibold tracking-[-0.01em] text-balance text-navy md:text-[1.875rem] [.jg-on-navy_&]:text-white",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** « 01 — CLARIFIER » style numbered steps, in columns on desktop. */
export function Steps({
  steps,
  className,
}: {
  steps: readonly { title: string; text: string; caption?: string }[];
  className?: string;
}) {
  return (
    <ol className={cn("grid gap-10 md:grid-cols-3 md:gap-8", className)}>
      {steps.map((step, i) => (
        <li key={step.title} className="border-t border-[var(--jg-light-gray)] pt-6 [.jg-on-navy_&]:border-white/20">
          <p className="font-heading text-[15px] font-semibold tracking-[0.12em] text-navy uppercase [.jg-on-navy_&]:text-white">
            <span className="mr-2 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <span aria-hidden className="mr-2 text-gold">
              —
            </span>
            {step.title}
          </p>
          {step.caption && <p className="jg-small mt-1 tracking-[0.06em] uppercase opacity-80">{step.caption}</p>}
          <p className="mt-4">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}

/** A line of words joined by arrows (« Comprendre → Donner du sens → Rendre visible »). Vertical on phones. */
export function FlowLine({ items, className, strong }: { items: readonly string[]; className?: string; strong?: boolean }) {
  return (
    <ol
      className={cn(
        "flex flex-col items-start gap-2 font-heading md:flex-row md:flex-wrap md:items-center md:gap-4",
        strong ? "text-[1.0625rem] font-semibold tracking-[0.12em] text-navy uppercase" : "text-[15px] font-medium",
        className,
      )}
    >
      {items.map((item, i) => (
        <li key={item} className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-4">
          {i > 0 && (
            <>
              <ArrowRight aria-hidden className="hidden size-5 text-gold md:block" strokeWidth={1.75} />
              <ArrowDown aria-hidden className="size-5 text-gold md:hidden" strokeWidth={1.75} />
            </>
          )}
          <span>{item}</span>
        </li>
      ))}
    </ol>
  );
}

/** « AVANT » / « APRÈS » quotes, side by side on desktop. */
export function BeforeAfter({ pairs, className }: { pairs: readonly { before: string; after: string }[]; className?: string }) {
  return (
    <div className={cn("grid gap-6", className)}>
      {pairs.map((pair) => (
        <div key={pair.before} className="grid gap-px overflow-hidden rounded-[12px] bg-[var(--jg-light-gray)] md:grid-cols-2">
          <figure className="bg-white p-7 md:p-9">
            <figcaption className="font-heading text-[13px] font-semibold tracking-[0.16em] uppercase">Avant</figcaption>
            <blockquote className="mt-3 text-[1.0625rem] italic">« {pair.before} »</blockquote>
          </figure>
          <figure className="jg-on-navy bg-navy p-7 text-white md:p-9">
            <figcaption className="flex items-center gap-3 font-heading text-[13px] font-semibold tracking-[0.16em] text-white uppercase">
              <span aria-hidden className="h-0.5 w-6 bg-gold" />
              Après
            </figcaption>
            <blockquote className="mt-3 font-heading text-[1.125rem] leading-snug font-semibold text-white md:text-[1.25rem]">
              « {pair.after} »
            </blockquote>
          </figure>
        </div>
      ))}
    </div>
  );
}

/** Numbered topics as wide rows (number, title, text): easy to scan, and each text keeps a readable width. */
export function NumberedRows({
  items,
  as: Tag = "h3",
  numberClassName = "text-[var(--jg-gold-ink)]",
  titleClassName,
  className,
}: {
  items: readonly { title: string; text: string }[];
  as?: "h2" | "h3";
  numberClassName?: string;
  titleClassName?: string;
  className?: string;
}) {
  return (
    <ol data-reveal-children className={cn("border-b border-navy/15", className)}>
      {items.map((item, i) => (
        <li
          key={item.title}
          className="grid grid-cols-[2.5rem_1fr] gap-x-3 gap-y-2 border-t border-navy/15 py-6 md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.35fr)] md:items-baseline md:gap-x-6 md:py-8"
        >
          <p className={cn("font-heading text-[1.0625rem] font-semibold tabular-nums", numberClassName)}>{String(i + 1).padStart(2, "0")}</p>
          <Tag className={cn("jg-h3 font-heading font-semibold text-navy", titleClassName)}>{item.title}</Tag>
          <p className="col-start-2 max-w-[60ch] md:col-start-3">{item.text}</p>
        </li>
      ))}
    </ol>
  );
}

/** Closing navy band (last section of every page): the question on the left, the answer and the action on the right. */
export function FinalCta({
  title,
  children,
  source,
  profil,
  label,
  note,
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  source: string;
  profil?: string;
  label?: string;
  /** Small line under the button (« 20 minutes pour parler de votre situation… »). */
  note?: string;
}) {
  return (
    <Section tone="navy">
      <Container className={cn("grid gap-8", children ? "lg:grid-cols-[1.15fr_0.85fr] lg:gap-20" : "md:justify-items-center md:text-center")}>
        <h2 className="jg-h2 max-w-[820px]">{title}</h2>
        <div className={cn(children && "lg:pt-2")}>
          {children && (
            <div className="mb-9 max-w-[56ch] font-heading text-[1.125rem] leading-normal font-medium text-white/85 md:text-[1.25rem]">
              {children}
            </div>
          )}
          <BookingButton source={source} profil={profil} label={label} variant="accent" />
          {note && <p className="jg-small mt-4 max-w-[52ch] text-white/80">{note}</p>}
        </div>
      </Container>
    </Section>
  );
}

/** Wide diagram: scrolls sideways on phones so its text stays readable. */
export function WideFigure({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <figure
      tabIndex={0}
      aria-label={label}
      className={cn(
        "-mr-5 overflow-x-auto pr-5 md:mr-0 md:overflow-visible md:pr-0 [&_img]:w-[760px] [&_img]:max-w-none md:[&_img]:w-full md:[&_img]:max-w-full",
        className,
      )}
    >
      {children}
    </figure>
  );
}

/** Light card (10–12 px radius, hairline border, no heavy shadow). */
export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-[12px] border border-[var(--jg-light-gray)] bg-white p-7 md:p-9", className)}
      {...props}
    />
  );
}
