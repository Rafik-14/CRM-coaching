import type { Metadata } from "next";
import Image from "next/image";
import { Lock } from "lucide-react";
import { LoginForm } from "./login-form";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import portrait from "@/assets/brand/jg-portrait.webp";
import { LogoVideoCover } from "@/components/brand/logo-video-cover";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Left: login panel */}
      <section className="flex flex-col px-6 py-6 sm:px-12 sm:py-8">
        <header className="flex items-center justify-between">
          <Image src="/brand/jg-logo.svg" alt="Jérémy Galéa — Révéler votre potentiel" width={120} height={86} unoptimized priority className="h-auto dark:hidden" />
          <Image src="/brand/jg-logo-white.svg" alt="Jérémy Galéa — Révéler votre potentiel" width={120} height={86} unoptimized priority className="hidden h-auto dark:block" />
          <ThemeToggle />
        </header>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">
            <p className="flex items-center gap-3 font-heading text-[11px] font-semibold tracking-[.22em] text-muted-foreground uppercase">
              <span aria-hidden className="h-px w-8 bg-gold" />
              Espace coach
            </p>
            <h1 className="mt-5 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">Bon retour.</h1>
            <p className="mt-3 mb-10 text-sm leading-relaxed text-muted-foreground">
              Connectez-vous pour retrouver vos contacts, vos accompagnements et vos séances.
            </p>
            <LoginForm />
          </div>
        </div>

        <footer className="mx-auto w-full max-w-sm border-t pt-5 text-xs text-muted-foreground">
          <p className="flex items-start gap-2">
            <Lock aria-hidden className="mt-px size-3.5 shrink-0" />
            Espace privé · Vos données sont protégées et hébergées en Europe.
          </p>
        </footer>
      </section>

      {/* Right: portrait (hidden on small screens) */}
      <aside className="relative hidden overflow-hidden bg-navy lg:block">
        <Image
          src={portrait}
          alt="Jérémy Galéa"
          fill
          priority
          placeholder="blur"
          sizes="55vw"
          className="object-cover object-[50%_20%]"
        />
        <div className="absolute right-0 bottom-0 left-0 bg-navy px-12 py-10 text-white">
          <p className="flex items-center gap-3 font-heading text-[11px] font-semibold tracking-[.22em] text-gold uppercase">
            <span aria-hidden className="h-px w-8 bg-gold" />
            Méthode JG®
          </p>
          <p className="mt-4 max-w-md font-heading text-2xl leading-snug font-semibold text-balance">Révéler votre potentiel</p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
            Contacts, accompagnements, séances et suivi de vos clients : tout au même endroit.
          </p>
        </div>
        <LogoVideoCover />
      </aside>
    </main>
  );
}
