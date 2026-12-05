"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Palette } from "lucide-react";
import { DropdownMenu as M } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * Style versions of the CRM (restyle v5), to compare on staging with real data. The choice is kept on this
 * computer. Once Jérémy picks one, it becomes the default and this switcher is removed.
 */
const KEY = "jg-crm-style";
export const CRM_STYLES = [
  { key: "jg", label: "Classique JG", note: "Menu marine, détails or (actuel)" },
  { key: "clair", label: "Clair et aéré", note: "Menu blanc, plus d’espace" },
  { key: "dense", label: "Dense et pro", note: "Plus de lignes à l’écran" },
  { key: "editorial", label: "Éditorial", note: "Ivoire et or, proche du site" },
] as const;

function subscribe(cb: () => void) {
  window.addEventListener(KEY, cb);
  return () => window.removeEventListener(KEY, cb);
}

function apply(style: string) {
  if (style === "jg") delete document.documentElement.dataset.crmStyle;
  else document.documentElement.dataset.crmStyle = style;
}

/** Inline script for the CRM layout: the saved style before the first paint. */
export const CRM_STYLE_SCRIPT = `try{var s=localStorage.getItem("${KEY}");if(s&&s!=="jg")document.documentElement.dataset.crmStyle=s}catch(e){}`;

export function CrmStyleSwitcher() {
  const style = useSyncExternalStore(subscribe, () => localStorage.getItem(KEY) ?? "jg", () => "jg");
  useEffect(() => {
    // Leaving the CRM (public site): drop the style so it never touches the site.
    return () => {
      delete document.documentElement.dataset.crmStyle;
    };
  }, []);
  const choose = (s: string) => {
    localStorage.setItem(KEY, s);
    apply(s);
    window.dispatchEvent(new Event(KEY));
  };
  return (
    <M.Root>
      <M.Trigger
        className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        aria-label="Version du style"
      >
        <Palette className="size-4" />
        <span className="hidden lg:inline">{CRM_STYLES.find((s) => s.key === style)?.label}</span>
      </M.Trigger>
      <M.Portal>
        <M.Content align="end" sideOffset={6} className="z-50 w-64 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-xl">
          <M.Label className="px-2.5 pt-1.5 pb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Version du style (essai)</M.Label>
          {CRM_STYLES.map((s) => (
            <M.Item
              key={s.key}
              onSelect={() => choose(s.key)}
              className={cn("grid cursor-pointer rounded-md px-2.5 py-2 outline-none data-highlighted:bg-accent", style === s.key && "bg-accent/70")}
            >
              <span className="text-sm font-medium">
                {s.label}
                {style === s.key ? " ✓" : ""}
              </span>
              <span className="text-xs text-muted-foreground">{s.note}</span>
            </M.Item>
          ))}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
