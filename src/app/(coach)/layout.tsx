import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Brand } from "@/components/layout/brand";
import { NavLinks, ONLY_WIDE, SIDEBAR_MODE_SCRIPT, SidebarNav, SidebarToggle } from "@/components/layout/sidebar-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { GlobalSearch } from "@/components/layout/global-search";
import { NotificationsMenu } from "@/components/layout/notifications-menu";
import { NewContactButton } from "@/components/new-contact-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { CRM_STYLE_SCRIPT, CrmStyleSwitcher } from "@/components/layout/crm-style";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";

// The CRM is private: never indexed.
export const metadata: Metadata = {
  title: { default: "CRM", template: "%s · Jérémy Galéa" },
  robots: { index: false, follow: false },
};

export default function CoachLayout({ children }: LayoutProps<"/">) {
  return (
    <ThemeProvider>
      {/* Saved menu mode (wide / compact) applied before the first paint. */}
      <script dangerouslySetInnerHTML={{ __html: SIDEBAR_MODE_SCRIPT + CRM_STYLE_SCRIPT }} />
      <div className="flex min-h-screen">
        {/* Desktop sidebar: always in place (no opening on mouse-over). Wide by default; the coach can make it
            compact (icons only) with the button at the bottom or Ctrl+B. */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col overflow-hidden bg-sidebar py-5 transition-[width] duration-200 ease-out motion-reduce:transition-none md:flex sb-compact:w-16">
          <Link href="/tableau-de-bord" className="block shrink-0 overflow-hidden px-[18px] pb-6 sb-compact:px-[13px]" aria-label="Accueil du CRM">
            <Brand labelClassName={ONLY_WIDE} />
          </Link>
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            <Suspense fallback={<NavLinks />}>
              <SidebarNav />
            </Suspense>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-1 px-3 pt-3 sb-compact:px-2">
            <div className="min-w-0 pb-2">
              <Suspense fallback={<Skeleton className="h-9 w-full" />}>
                <NewContactButton className="w-full justify-start gap-3 overflow-hidden bg-ivory px-3 text-navy hover:bg-white dark:bg-navy dark:text-ivory dark:hover:bg-navy/85 sb-compact:justify-center sb-compact:px-0 sb-compact:text-[0px]" />
              </Suspense>
            </div>
            <Link
              href="/parametres?onglet=general"
              title="Mon compte"
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition-colors duration-200 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground sb-compact:justify-center sb-compact:px-0"
            >
              <UserRound className="size-4 shrink-0" /> <span className={ONLY_WIDE}>Mon compte</span>
            </Link>
            <SidebarToggle />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border/60 bg-background/85 px-4 backdrop-blur md:px-8">
            <MobileNav />
            <GlobalSearch />
            <div className="ml-auto flex items-center gap-1">
              <CrmStyleSwitcher />
              <ThemeToggle />
              <Suspense fallback={<Skeleton className="size-9 rounded-full" />}>
                <NotificationsMenu />
              </Suspense>
              <Suspense fallback={<Skeleton className="h-9 w-36" />}>
                <UserMenu />
              </Suspense>
            </div>
          </header>
          <main className="flex-1 px-4 py-8 md:px-8">{children}</main>
        </div>
      </div>
      <Toaster richColors position="top-right" />
    </ThemeProvider>
  );
}
