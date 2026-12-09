"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronsLeft, ChevronsRight, Loader2 } from "lucide-react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { navItems, type NavItem } from "./nav-items";

/**
 * CRM sidebar (restyle v5). No mouse-over behaviour (Jérémy found the opening/closing on hover tiring):
 * - wide mode (default): every entry with its label; its detailed pages open under it with the chevron;
 * - compact mode (button at the bottom or Ctrl+B, remembered on this computer): icons only, a click on an icon
 *   opens its pages in a small panel next to it.
 * The mode lives on <html data-sb="compact">, set before the first paint by the script in the CRM layout.
 */
const SB_KEY = "jg-sidebar";
const OPEN_KEY = "jg-sidebar-open";
const OPEN_EVENT = "jg-sidebar-open";
function subscribeOpen(cb: () => void) {
  window.addEventListener(OPEN_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(OPEN_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Small spinner on the clicked entry until its page arrives (appears after a short delay: fast pages never show it). */
function LinkPending({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <Loader2
      aria-hidden
      className={cn("pointer-events-none size-3.5 shrink-0 opacity-0", pending && "animate-spin opacity-100 transition-opacity delay-100", className)}
    />
  );
}

/** A file download, not a page: never fetched in advance (each time, the server would build the file for nothing). */
const prefetchFor = (href: string) => (href.endsWith("/export") ? false : undefined);

/** Classes that only apply in one mode (variant `sb-compact` is declared in globals.css). */
export const ONLY_WIDE = "sb-compact:hidden";
export const ONLY_COMPACT = "hidden sb-compact:flex";

type Loc = { pathname: string; query: URLSearchParams };

function hrefMatches(href: string, loc: Loc, exact: boolean) {
  const [path, qs] = href.split("?");
  if (exact ? loc.pathname !== path : !(loc.pathname === path || loc.pathname.startsWith(`${path}/`))) return false;
  if (!qs) return true;
  return [...new URLSearchParams(qs)].every(([k, v]) => loc.query.get(k) === v);
}

function itemActive(item: NavItem, loc?: Loc) {
  return !!loc && [item.href, ...item.also].some((h) => hrefMatches(h, loc, false));
}

/** The child page shown: an exact match (query included) first, then the deepest parent path (e.g. an event page). */
function activeChild(item: NavItem, loc?: Loc) {
  if (!loc) return null;
  const exact = item.children.filter((c) => hrefMatches(c.href, loc, true));
  const withQuery = exact.find((c) => c.href.includes("?"));
  if (withQuery) return withQuery.href;
  const plain = exact.find((c) => !c.href.includes("?"));
  if (plain) return plain.href;
  const deeper = item.children
    .filter((c) => !c.href.includes("?") && hrefMatches(c.href, loc, false))
    .sort((a, b) => b.href.length - a.href.length);
  return deeper[0]?.href ?? null;
}

/** Reads the URL to highlight the active entry. Render inside <Suspense> (Cache Components). */
export function SidebarNav({ onNavigate, mobile }: { onNavigate?: () => void; mobile?: boolean }) {
  const pathname = usePathname();
  const query = useSearchParams();
  return <NavLinks loc={{ pathname, query: new URLSearchParams(query.toString()) }} onNavigate={onNavigate} mobile={mobile} />;
}

/** The menu. Without `loc` (static shell), nothing is highlighted. */
export function NavLinks({ loc, onNavigate, mobile }: { loc?: Loc; onNavigate?: () => void; mobile?: boolean }) {
  // Which entries are unfolded, kept on this computer (read after hydration: the server knows nothing of it).
  const raw = useSyncExternalStore(subscribeOpen, () => localStorage.getItem(OPEN_KEY) ?? "{}", () => "{}");
  const open = useMemo<Record<string, boolean>>(() => {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }, [raw]);
  const toggle = (href: string, current: boolean) => {
    localStorage.setItem(OPEN_KEY, JSON.stringify({ ...open, [href]: !current }));
    window.dispatchEvent(new Event(OPEN_EVENT));
  };

  return (
    <nav aria-label="Menu du CRM" className={cn("grid gap-0.5 px-3", !mobile && "sb-compact:px-2")}>
      {navItems.map((item) => {
        const { href, label, icon: Icon, children } = item;
        const active = itemActive(item, loc);
        const current = activeChild(item, loc);
        // Opened by the person, or by default while one of its pages is shown.
        const expanded = open[href] ?? active;
        const row = cn(
          "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          active &&
            "bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:top-2 before:bottom-2 before:left-0 before:w-0.5 before:rounded-full before:bg-sidebar-primary",
        );
        return (
          <div key={href}>
            {/* Wide mode (and the phone menu) */}
            <div className={cn("flex items-center", !mobile && ONLY_WIDE)}>
              <Link href={href} onClick={onNavigate} aria-current={active && !current ? "page" : undefined} className={cn(row, "min-w-0 flex-1")}>
                <Icon className={cn("size-4 shrink-0", active && "text-sidebar-primary")} />
                <span className="truncate">{label}</span>
                <LinkPending className="ml-auto" />
              </Link>
              {children.length > 0 && (
                <button
                  type="button"
                  onClick={() => toggle(href, expanded)}
                  aria-expanded={expanded}
                  aria-label={`${expanded ? "Masquer" : "Afficher"} les pages de ${label}`}
                  className="ml-0.5 grid size-8 shrink-0 place-items-center rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                >
                  <ChevronDown className={cn("size-4 transition-transform duration-200", expanded && "rotate-180")} />
                </button>
              )}
            </div>
            {children.length > 0 && expanded && (
              <ul className={cn("mt-0.5 mb-1.5 ml-[1.35rem] grid gap-0.5 border-l border-sidebar-border pl-3", !mobile && ONLY_WIDE)}>
                {children.map((c) => (
                  <li key={c.href}>
                    <Link
                      href={c.href}
                      prefetch={prefetchFor(c.href)}
                      onClick={onNavigate}
                      aria-current={current === c.href ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        current === c.href && "bg-sidebar-accent/70 font-medium text-sidebar-accent-foreground",
                      )}
                    >
                      <span className="truncate">{c.label}</span>
                      <LinkPending className="ml-auto" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {/* Compact mode: icon only; its pages in a panel opened by a click */}
            {!mobile &&
              (children.length ? (
                <PopoverPrimitive.Root>
                  <PopoverPrimitive.Trigger className={cn(row, ONLY_COMPACT, "w-full justify-center px-0 py-2.5")} aria-label={label} title={label}>
                    <Icon className={cn("size-[18px] shrink-0", active && "text-sidebar-primary")} />
                  </PopoverPrimitive.Trigger>
                  <PopoverPrimitive.Portal>
                    <PopoverPrimitive.Content
                      side="right"
                      align="start"
                      sideOffset={10}
                      className="z-50 w-56 rounded-xl border border-sidebar-border bg-sidebar p-1.5 text-sidebar-foreground shadow-xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
                    >
                      <p className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold tracking-wider text-sidebar-foreground/60 uppercase">{label}</p>
                      {children.map((c) => (
                        <PopoverPrimitive.Close asChild key={c.href}>
                          <Link
                            href={c.href}
                            prefetch={prefetchFor(c.href)}
                            aria-current={current === c.href ? "page" : undefined}
                            className={cn(
                              "block rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                              current === c.href && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                            )}
                          >
                            {c.label}
                          </Link>
                        </PopoverPrimitive.Close>
                      ))}
                    </PopoverPrimitive.Content>
                  </PopoverPrimitive.Portal>
                </PopoverPrimitive.Root>
              ) : (
                <Link
                  href={href}
                  aria-label={label}
                  title={label}
                  aria-current={active ? "page" : undefined}
                  className={cn(row, ONLY_COMPACT, "justify-center px-0 py-2.5")}
                >
                  <Icon className={cn("size-[18px] shrink-0", active && "text-sidebar-primary")} />
                  <LinkPending className="absolute right-0.5 bottom-0.5 size-3" />
                </Link>
              ))}
          </div>
        );
      })}
    </nav>
  );
}

/** Switches between the wide and the compact menu; also Ctrl+B / ⌘B. Remembered on this computer. */
export function SidebarToggle() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        flip();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <button
      type="button"
      onClick={flip}
      title="Réduire ou agrandir le menu (Ctrl+B)"
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground sb-compact:justify-center sb-compact:px-0"
    >
      <ChevronsLeft className={cn("size-4 shrink-0", ONLY_WIDE)} />
      <ChevronsRight className={cn("size-4 shrink-0", ONLY_COMPACT)} />
      <span className={ONLY_WIDE}>Réduire le menu</span>
    </button>
  );
}

function flip() {
  const compact = document.documentElement.dataset.sb !== "compact";
  if (compact) document.documentElement.dataset.sb = "compact";
  else delete document.documentElement.dataset.sb;
  localStorage.setItem(SB_KEY, compact ? "compact" : "wide");
}

/** Inline script for the CRM layout: applies the saved mode before the first paint (no jump). */
export const SIDEBAR_MODE_SCRIPT = `try{if(localStorage.getItem("${SB_KEY}")==="compact")document.documentElement.dataset.sb="compact"}catch(e){}`;
