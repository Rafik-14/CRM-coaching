"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CornerDownLeft, Search, UserSearch } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { allDestinations } from "./nav-items";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * Quick access (Ctrl+K / ⌘K, or a click on the bar): every page of the CRM, plus the contact search
 * (name, e-mail, phone, organisation, document titles and keywords). Arrows to move, Enter to open.
 */
export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const n = norm(q.trim());
    const pages = allDestinations.filter((d) => !n || norm(`${d.group} ${d.label}`).includes(n));
    const search = q.trim() ? [{ href: `/contacts?q=${encodeURIComponent(q.trim())}`, label: `Rechercher « ${q.trim()} » dans les contacts`, group: "Contacts", icon: UserSearch }] : [];
    return [...search, ...pages];
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setQ("");
        setSel(0);
      }}
    >
      <DialogPrimitive.Trigger
        className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-lg border border-transparent bg-muted px-3.5 text-left text-sm text-muted-foreground transition-colors hover:border-border"
        aria-label="Rechercher ou aller à une page (Ctrl+K)"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate">Rechercher un contact ou aller à une page…</span>
        <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-sans text-[11px] sm:inline">Ctrl K</kbd>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed top-[12vh] left-1/2 z-50 w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-98"
          aria-describedby={undefined}
        >
          <DialogPrimitive.Title className="sr-only">Accès rapide</DialogPrimitive.Title>
          <div className="flex items-center gap-3 border-b border-border px-4">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSel(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  const next = (sel + (e.key === "ArrowDown" ? 1 : -1) + results.length) % Math.max(results.length, 1);
                  setSel(next);
                  listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
                } else if (e.key === "Enter" && results[sel]) {
                  e.preventDefault();
                  go(results[sel].href);
                }
              }}
              placeholder="Un nom, une adresse, une page…"
              aria-label="Rechercher"
              role="combobox"
              aria-expanded
              aria-controls="quick-results"
              aria-activedescendant={results[sel] ? `qr-${sel}` : undefined}
              className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
            />
            <kbd className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">Échap</kbd>
          </div>
          <ul id="quick-results" ref={listRef} role="listbox" className="max-h-[55vh] overflow-y-auto p-2">
            {results.map((r, i) => {
              const Icon = r.icon;
              return (
                <li
                  key={r.href}
                  id={`qr-${i}`}
                  role="option"
                  aria-selected={i === sel}
                  onMouseMove={() => setSel(i)}
                  onClick={() => go(r.href)}
                  className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm", i === sel && "bg-accent text-accent-foreground")}
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">{r.label}</span>
                  <span className="text-xs text-muted-foreground">{r.group}</span>
                  {i === sel ? <CornerDownLeft className="size-3.5 text-muted-foreground" /> : <ArrowRight className="size-3.5 opacity-0" />}
                </li>
              );
            })}
            {!results.length && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Aucune page ne correspond.</li>}
          </ul>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
