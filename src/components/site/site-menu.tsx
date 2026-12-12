"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_GROUPS, TEST_NAV_ITEM, isActive } from "./nav";

/**
 * Computer screens: one « Menu » button that opens a full-width white panel with every page, in three groups
 * (option C, Dec. 2026: the bar itself only keeps the logo, Le Révélateur and the booking button).
 * The links are always in the page (hidden while closed), so search engines still find them.
 * Closes on Escape, a click elsewhere, or when the focus leaves it.
 */
export function SiteMenu({ showTest = false }: { showTest?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const Icon = open ? X : Menu;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <nav
      ref={root}
      aria-label="Navigation principale"
      className="hidden lg:block"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 items-center gap-2 rounded-[7px] px-3 font-heading text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-white/10"
      >
        <Icon aria-hidden className="size-5" strokeWidth={1.75} />
        Menu
      </button>
      <div id={id} hidden={!open}>
        {/* Light veil over the page; a click on it closes the panel. */}
        <div aria-hidden onMouseDown={() => setOpen(false)} className="fixed inset-x-0 top-[85px] bottom-0 bg-navy/40" />
        <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-85px)] overflow-y-auto bg-white shadow-[0_18px_40px_rgba(23,37,54,0.16)] duration-200 animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none [&_a:focus-visible]:outline-[var(--jg-navy)]!">
          <div className="mx-auto w-[calc(100%-48px)] max-w-[1240px] py-9">
            <div className="grid grid-cols-3 gap-10">
              {NAV_GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="border-b border-[var(--jg-light-gray)] px-3 pb-3 font-heading text-[12px] font-semibold tracking-[0.16em] text-[var(--jg-gold-ink)] uppercase">
                    {group.title}
                  </p>
                  <ul className="mt-2 grid gap-0.5">
                    {group.items.map((item) => {
                      const active = isActive(pathname, item.href);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            onClick={() => setOpen(false)}
                            className={cn(
                              "block rounded-[7px] border-l-2 px-3 py-2.5 transition-colors duration-200 hover:bg-ivory",
                              active ? "border-gold bg-ivory" : "border-transparent",
                            )}
                          >
                            <span className="block font-heading text-[16px] leading-snug font-semibold text-navy">{item.label}</span>
                            <span className="mt-0.5 block text-[14px] leading-snug text-[var(--jg-anthracite)]">{item.hint}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            {showTest && (
              <Link
                href={TEST_NAV_ITEM.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(pathname, TEST_NAV_ITEM.href) ? "page" : undefined}
                className="group mt-7 flex items-center gap-4 rounded-[10px] border border-gold bg-[color-mix(in_oklab,var(--jg-gold)_12%,white)] px-5 py-4 transition-colors duration-200 hover:bg-[color-mix(in_oklab,var(--jg-gold)_24%,white)]"
              >
                <Star aria-hidden className="size-5 shrink-0 fill-gold text-[var(--jg-gold-ink)]" strokeWidth={1.5} />
                <span className="font-heading text-navy">
                  <span className="block text-[12px] font-semibold tracking-[0.16em] uppercase">{TEST_NAV_ITEM.kicker}</span>
                  <span className="block text-[16px] font-semibold">{TEST_NAV_ITEM.title}</span>
                </span>
                <ArrowRight aria-hidden className="ml-auto size-5 text-navy transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
