import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Logo block (JG® monogram + name) on the sidebar. The sidebar is navy in the light theme and white in the dark
 * theme (and in the light CRM styles « clair » / « éditorial »): globals.css shows the matching monogram
 * (.jg-mono-on-dark / .jg-mono-on-light). The name never overflows the sidebar: it shrinks and is cut with « … ».
 */
export function Brand({ labelClassName }: { labelClassName?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 overflow-hidden">
      <Image src="/brand/jg-monogram-white.svg" alt="" width={38} height={40} unoptimized priority className="jg-mono-on-dark shrink-0" />
      <Image src="/brand/jg-monogram.svg" alt="" width={38} height={40} unoptimized className="jg-mono-on-light hidden shrink-0" />
      <span className={cn("grid min-w-0 leading-tight", labelClassName)}>
        <span className="truncate font-heading text-[0.95rem] font-semibold tracking-[0.14em] text-sidebar-accent-foreground">
          JÉRÉMY GALÉA
        </span>
        <span className="mt-0.5 truncate text-[0.7rem] tracking-[0.08em] text-sidebar-foreground/70 uppercase">
          Méthode JG® · CRM
        </span>
      </span>
    </div>
  );
}
