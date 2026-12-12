"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Star, X } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { siteButton } from "./button";
import { BOOKING_LABEL, NAV_GROUPS, TEST_NAV_ITEM, bookingHref, isActive } from "./nav";

/** Phone / tablet menu: white panel from the right (rendered in a portal, so it carries its own site styles). */
export function MobileMenu({ showTest = false }: { showTest?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <SheetPrimitive.Root open={open} onOpenChange={setOpen}>
      <SheetPrimitive.Trigger
        aria-label="Ouvrir le menu"
        className="inline-flex size-12 items-center justify-center rounded-[7px] text-white transition-colors hover:bg-white/10 lg:hidden"
      >
        <Menu className="size-6" strokeWidth={1.75} />
      </SheetPrimitive.Trigger>
      <SheetPrimitive.Portal>
        <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-navy/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <SheetPrimitive.Content className="jg-site fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-white shadow-lg data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:slide-in-from-right-10">
          <div className="flex h-[72px] items-center justify-between border-b border-[var(--jg-light-gray)] px-5">
            <SheetPrimitive.Title className="sr-only">Menu</SheetPrimitive.Title>
            <SheetPrimitive.Description className="sr-only">Navigation du site</SheetPrimitive.Description>
            <Image src="/brand/jg-monogram.svg" alt="" width={36} height={38} unoptimized />
            <SheetPrimitive.Close
              aria-label="Fermer le menu"
              className="inline-flex size-12 items-center justify-center rounded-[7px] text-navy hover:bg-ivory"
            >
              <X className="size-6" strokeWidth={1.75} />
            </SheetPrimitive.Close>
          </div>
          <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-5 py-3">
            {showTest && (
              <Link
                href={TEST_NAV_ITEM.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(pathname, TEST_NAV_ITEM.href) ? "page" : undefined}
                className="my-2 grid rounded-[10px] border border-gold bg-[color-mix(in_oklab,var(--jg-gold)_12%,white)] px-4 py-3 font-heading text-navy"
              >
                <span className="flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.14em] uppercase">
                  <Star aria-hidden className="size-3.5 fill-gold text-[var(--jg-gold-ink)]" strokeWidth={1.5} />
                  {TEST_NAV_ITEM.kicker}
                </span>
                <span className="mt-1 text-[16px] leading-snug font-semibold">{TEST_NAV_ITEM.title}</span>
              </Link>
            )}
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="pt-4 pb-1">
                <p className="pb-1 font-heading text-[12px] font-semibold tracking-[0.16em] text-[var(--jg-gold-ink)] uppercase">
                  {group.title}
                </p>
                <ul>
                  {group.items.map((item) => {
                    const active = isActive(pathname, item.href);
                    return (
                      <li key={item.href} className="border-b border-[var(--jg-light-gray)] last:border-0">
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex min-h-12 items-center gap-3 font-heading text-[16px] font-medium text-navy",
                            active && "font-semibold",
                          )}
                        >
                          {active && <span aria-hidden className="h-5 w-0.5 bg-gold" />}
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="border-t border-[var(--jg-light-gray)] p-5">
            <Link
              href={bookingHref("menu-mobile")}
              onClick={() => setOpen(false)}
              className={siteButton({ variant: "primary", block: true })}
            >
              {BOOKING_LABEL}
              <ArrowRight aria-hidden />
            </Link>
            <p className="jg-small mt-3 text-center">20 minutes · Sans engagement</p>
          </div>
        </SheetPrimitive.Content>
      </SheetPrimitive.Portal>
    </SheetPrimitive.Root>
  );
}
