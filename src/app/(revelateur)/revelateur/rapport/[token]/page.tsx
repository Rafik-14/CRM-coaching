import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CinemaHUD } from "@/components/revelateur/cinema/hud";
import { ConfirmAddress } from "@/components/revelateur/cinema/confirm-address";
import { ReportStep } from "@/components/revelateur/cinema/report-step";
import { db } from "@/server/db";
import { CALLBACK_CONSENT } from "@/server/revelateur/crm";
import { findByLink, stateOf } from "@/server/revelateur/delivery";
import { revelateurEnabled } from "@/server/revelateur/flag";
import { END_TEXT, OWNERSHIP_NOTICE } from "@/server/revelateur/questionnaire";

/** Builds the PDF and talks to the mail server: allow up to 60 s (the Hobby plan's maximum). */
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Votre rapport — Test Signature JG®",
  robots: { index: false, follow: false },
};

/** The link of the address-confirmation e-mail. Opening it only reads; the button confirms and sends the report. */
export default function ReportLinkPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <span className="font-film text-[10.5px] tracking-[0.3em] text-[#D4A866]/80 uppercase">Votre rapport se prépare…</span>
        </div>
      }
    >
      <Confirm params={params} />
    </Suspense>
  );
}

async function Confirm({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  if (!revelateurEnabled()) notFound();
  const { token } = await params;
  const v = await findByLink(db, token);

  let body: React.ReactNode;
  if (!v.ok) {
    body = (
      <div className="mx-auto max-w-xl text-center">
        <p className="font-film text-[10.5px] tracking-[0.26em] text-[#D4A866] uppercase">Lien {v.reason === "expired" ? "expiré" : "invalide"}</p>
        <h1 className="mt-4 font-display text-[30px] font-extralight tracking-[-0.02em] text-[#F8F6F2] sm:text-[38px]">
          {v.reason === "expired" ? "Ce lien n'est plus valable." : "Ce lien n'est pas reconnu."}
        </h1>
        <p className="mt-5 text-[15.5px] leading-[1.75] font-light text-[#F8F6F2]/80">
          Sur l&apos;appareil où vous avez répondu au test, vous pouvez demander un nouveau lien. Vos réponses confirmées sont conservées.
        </p>
        <Link href="/revelateur/experience" className="font-film mt-8 inline-block text-[10.5px] tracking-[0.2em] text-[#E2C08A] uppercase hover:text-[#F8F6F2]">
          Demander un nouveau lien
        </Link>
      </div>
    );
  } else {
    const state = stateOf(v.delivery);
    body =
      state.status === "awaiting_verification" ? (
        <ConfirmAddress token={token} email={state.email} end={END_TEXT} callbackText={CALLBACK_CONSENT.text} />
      ) : (
        <ReportStep initial={state} end={END_TEXT} callbackText={CALLBACK_CONSENT.text} />
      );
  }

  return (
    <>
      <CinemaHUD />
      <section className="flex min-h-[100dvh] flex-col items-center justify-between px-6 pt-28 pb-10">
        <div className="my-auto w-full">{body}</div>
        <p className="mt-12 max-w-2xl text-center text-[11px] leading-[1.6] font-light text-[#F8F6F2]/45">{OWNERSHIP_NOTICE}</p>
      </section>
    </>
  );
}
