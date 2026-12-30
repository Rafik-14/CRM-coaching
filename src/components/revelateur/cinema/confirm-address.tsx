"use client";

import { useState, useTransition } from "react";
import { ArrowRight } from "lucide-react";
import { confirmReportAddress } from "@/server/actions/revelateur";
import type { DeliveryState } from "@/server/revelateur/delivery";
import { ReportStep, type EndTexts } from "./report-step";

/** The page opened from the confirmation e-mail: one deliberate click confirms the address and sends the report. */
export function ConfirmAddress({ token, email, end, callbackText }: { token: string; email: string; end: EndTexts; callbackText: string }) {
  const [state, setState] = useState<DeliveryState>();
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  if (state) return <ReportStep initial={state} end={end} callbackText={callbackText} />;

  const confirm = () =>
    start(async () => {
      setError(undefined);
      const r = await confirmReportAddress(token).catch(() => ({ ok: false as const, error: "Une erreur est survenue. Réessayez." }));
      if (r.ok) setState(r.state);
      else setError(r.error);
    });

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center text-center">
      <p className="font-film text-[10.5px] tracking-[0.26em] text-[#D4A866] uppercase">Dernière étape</p>
      <h1 className="mt-4 font-display text-[28px] leading-[1.15] font-extralight tracking-[-0.02em] text-[#F8F6F2] sm:text-[36px]">Confirmez votre adresse.</h1>
      <p className="mt-5 text-[15.5px] leading-[1.75] font-light text-[#F8F6F2]/80">
        Votre rapport personnalisé sera envoyé à <strong className="font-normal text-[#F8F6F2]">{email}</strong>, en pièce jointe.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={confirm}
        className="mt-9 inline-flex cursor-pointer items-center justify-center gap-3 border border-[#D4A866] bg-[#D4A866] px-8 py-4 font-display text-[12px] font-semibold tracking-[0.16em] text-[#172536] uppercase transition-all hover:bg-[#E2C08A] disabled:opacity-60"
      >
        {pending ? "Votre rapport se prépare…" : "Confirmer et recevoir mon rapport"} {!pending && <ArrowRight size={15} />}
      </button>
      {error && (
        <p role="alert" className="mt-5 text-[14px] text-[#E2C08A]">
          {error}
        </p>
      )}
    </div>
  );
}
