import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SecondStepForm } from "./second-step-form";

export const metadata: Metadata = { title: "Vérification en deux étapes" };

/** Second step of the login, reached right after a correct password when two-step login is on. */
export default function SecondStepPage() {
  return (
    <main className="flex min-h-screen flex-col px-6 py-6 sm:px-12 sm:py-8">
      <header className="flex items-center justify-between">
        <Image src="/brand/jg-logo.svg" alt="Jérémy Galéa — Révéler votre potentiel" width={120} height={86} unoptimized priority className="h-auto dark:hidden" />
        <Image src="/brand/jg-logo-white.svg" alt="Jérémy Galéa — Révéler votre potentiel" width={120} height={86} unoptimized priority className="hidden h-auto dark:block" />
        <ThemeToggle />
      </header>
      <div className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-sm">
          <p className="flex items-center gap-3 font-heading text-[11px] font-semibold tracking-[.22em] text-muted-foreground uppercase">
            <span aria-hidden className="h-px w-8 bg-gold" />
            Étape 2 sur 2
          </p>
          <h1 className="mt-5 flex items-center gap-3 font-heading text-3xl font-semibold tracking-tight">
            <ShieldCheck className="size-7 text-gold" /> Vérification
          </h1>
          <p className="mt-3 mb-10 text-sm leading-relaxed text-muted-foreground">
            Votre mot de passe est correct. Pour terminer la connexion, saisissez le code de votre application
            d’authentification.
          </p>
          <SecondStepForm />
          <p className="mt-8 text-xs text-muted-foreground">
            Ce n’est pas vous ?{" "}
            <Link href="/connexion" className="underline underline-offset-2">
              Retour à la connexion
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
