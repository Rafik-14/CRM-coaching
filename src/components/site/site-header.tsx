import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { MobileMenu } from "./mobile-menu";
import { revelateurEnabled } from "@/server/revelateur/flag";
import { TEST_NAV_ITEM, bookingHref } from "./nav";
import { SiteMenu } from "./site-menu";

/** Sticky navy header (brief §6, navy bar requested Nov. 2026): white logo left; Le Révélateur, gold CTA and menu right. */
export function SiteHeader() {
  const showTest = revelateurEnabled();
  return (
    <header className="jg-on-navy sticky top-0 z-40 border-b border-white/10 bg-[color-mix(in_oklab,var(--jg-navy)_78%,black)]">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-[7px] focus:bg-white focus:px-4 focus:py-3 focus:text-navy"
      >
        Aller au contenu
      </a>
      <div className="mx-auto flex h-[72px] w-[calc(100%-40px)] max-w-[1240px] items-center gap-6 md:w-[calc(100%-48px)] xl:h-[84px] xl:gap-4">
        {/* Monogram + name and tagline as real text, so they stay readable in the bar.
            Desktop too: name on one line, « Révéler votre potentiel » underneath. On wide screens the logo moves
            into the left margin (16 px kept from the edge). */}
        <Link
          href="/"
          aria-label="Jérémy Galéa — accueil"
          className="-ml-1 flex shrink-0 items-center gap-2.5 xl:-ml-[min(56px,calc((100vw-1272px)/2))]"
        >
          <Image src="/brand/jg-monogram-white.svg" alt="" width={48} height={51} unoptimized priority className="h-12 w-auto xl:h-[54px]" />
          <span className="grid leading-none">
            <span className="font-heading text-[15px] font-semibold tracking-[0.16em] text-white uppercase xl:text-[14px] xl:tracking-[0.15em]">
              Jérémy Galéa
            </span>
            <span className="mt-1.5 font-heading text-[10.5px] font-medium tracking-[0.2em] text-white/75 uppercase xl:text-[10px]">
              Révéler votre potentiel
            </span>
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-2 lg:gap-3">
          {showTest && (
            <Link
              href={TEST_NAV_ITEM.href}
              aria-label={TEST_NAV_ITEM.label}
              className="relative inline-flex h-10 shrink-0 items-center gap-2 rounded-[7px] border border-gold px-4 font-heading text-[14px] font-semibold whitespace-nowrap text-gold transition-colors duration-200 after:absolute after:inset-x-0 after:-inset-y-0.5 hover:bg-gold hover:text-navy max-md:hidden"
            >
              <Star aria-hidden className="size-4 fill-current" strokeWidth={1.5} />
              {TEST_NAV_ITEM.short}
            </Link>
          )}
          {/* Slim gold button on the navy bar (hit area stays 44 px). */}
          <Link
            href={bookingHref("en-tete")}
            className="relative hidden h-10 shrink-0 items-center rounded-[7px] bg-gold px-[18px] whitespace-nowrap font-heading text-[14px] font-semibold text-navy transition-colors duration-200 after:absolute after:inset-x-0 after:-inset-y-0.5 hover:bg-white sm:inline-flex"
          >
            Réserver un échange
          </Link>
          <Suspense fallback={null}>
            <SiteMenu showTest={showTest} />
            <MobileMenu showTest={showTest} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
