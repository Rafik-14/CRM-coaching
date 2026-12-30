"use server";

import { after } from "next/server";
import { cookies } from "next/headers";
import { DIMENSIONS, QUESTION_DIMENSIONS, QUESTION_IDS } from "@/lib/revelateur/scoring";
import { db } from "@/server/db";
import { clientIp, rateLimited } from "@/server/rate-limit";
import { logEvent } from "@/server/revelateur/crm";
import { deliveryOf, requestDelivery, stateOf, verifyDelivery, type DeliveryState } from "@/server/revelateur/delivery";
import { contactForCallback } from "@/server/revelateur/crm-links";
import { revelateurEnabled } from "@/server/revelateur/flag";
import { runDelivery, sendVerification } from "@/server/revelateur/send-delivery";
import {
  RESUME_DAYS,
  confirmSession,
  createSession,
  findSession,
  isUserError,
  move,
  saveAnswer,
  saveOpenAnswer,
  screenFor,
  type Move,
  type Screen,
  type SessionRow,
  UserError,
} from "@/server/revelateur/session";

/**
 * Server actions of the Révélateur page. The browser only ever sends the person's choices;
 * the server holds the state and answers with the next screen to show (one statement at a time).
 */

const COOKIE = "jg_revelateur";

/**
 * Abuse limits per IP address. Sized for a conference room where the whole audience shares the venue's
 * Wi-Fi, i.e. one public IP: ~300 people starting within the hour and answering at the same time.
 */
const START_LIMIT = 400; // new passations per hour
const ANSWER_LIMIT = 3000; // answers per minute
const REPORT_LIMIT = 400; // report-address requests per hour

export type RevelateurState = { screen: Screen; error?: string };

/**
 * Set once, when a passation starts. Setting a cookie in a server action makes Next.js re-render the
 * page, so it is not refreshed on every answer: the cookie simply lives longer than the resume period
 * and the server enforces the 30 days since the last activity (findSession).
 */
async function setCookie(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/revelateur",
    maxAge: 3 * RESUME_DAYS * 86_400,
  });
}

async function current(): Promise<SessionRow | null> {
  if (!revelateurEnabled()) throw new Error("Indisponible.");
  return findSession(db, (await cookies()).get(COOKIE)?.value);
}

async function withSession(run: (s: SessionRow) => Promise<SessionRow | void>): Promise<RevelateurState> {
  const session = await current();
  if (!session) return { screen: { kind: "welcome" }, error: "Votre session a expiré. Vous pouvez recommencer l'expérience." };
  try {
    const next = (await run(session)) ?? session;
    return { screen: await screenFor(db, next) };
  } catch (e) {
    const fresh = (await findSession(db, (await cookies()).get(COOKIE)?.value)) ?? session;
    if (!isUserError(e)) console.error("[revelateur] action failed", e instanceof Error ? e.name : "unknown");
    return { screen: await screenFor(db, fresh), error: isUserError(e) ? (e as Error).message : "Une erreur est survenue. Réessayez." };
  }
}

/** Resumes the passation of this device, or starts a new one. */
export async function startRevelateur(): Promise<RevelateurState> {
  const existing = await current();
  if (existing && existing.status === "in_progress") return { screen: await screenFor(db, existing) };
  if (await rateLimited(`revelateur:start:${await clientIp()}`, START_LIMIT, 60 * 60_000)) {
    return { screen: { kind: "welcome" }, error: "Trop de tentatives. Réessayez dans quelques minutes." };
  }
  const { token, session } = await createSession(db);
  await setCookie(token);
  return { screen: await screenFor(db, session) };
}

/** After a confirmed passation: start a brand-new one (a new session, the previous one is untouched). */
export async function restartRevelateur(): Promise<RevelateurState> {
  if (!revelateurEnabled()) throw new Error("Indisponible.");
  if (await rateLimited(`revelateur:start:${await clientIp()}`, START_LIMIT, 60 * 60_000)) {
    return { screen: { kind: "complete" }, error: "Trop de tentatives. Réessayez dans quelques minutes." };
  }
  const { token, session } = await createSession(db);
  await setCookie(token);
  return { screen: await screenFor(db, session) };
}

export async function answerRevelateur(questionId: string, value: number): Promise<RevelateurState> {
  if (await rateLimited(`revelateur:answer:${await clientIp()}`, ANSWER_LIMIT, 60_000)) {
    return withSession(async () => {
      throw new UserError("Trop de réponses en peu de temps. Patientez un instant.");
    });
  }
  return withSession((s) => saveAnswer(db, s, questionId, value));
}

export async function moveRevelateur(m: Move): Promise<RevelateurState> {
  // « Commencer » after the session expired (or the cookie was cleared): open a new one first.
  if (m?.to === "start" && !(await current())) {
    const opened = await startRevelateur();
    if (opened.error) return opened;
  }
  return withSession((s) => move(db, s, m));
}

export async function saveOpenAndContinue(text: string, direction: "next" | "previous"): Promise<RevelateurState> {
  return withSession(async (s) => {
    const saved = await saveOpenAnswer(db, s, text);
    return move(db, saved, { to: direction });
  });
}

/**
 * After confirmation the answers are frozen; `axes` gives, for each statement in order (Q01 → Q30),
 * the axis (0–4) its summary row flies to in the preparation animation. Sent only once confirmed.
 */
export type ConfirmState = { ok: true; axes: number[] } | { ok: false; error: string };

/** Explicit, final confirmation (v2.0 §2 step 7). Idempotent: a double click gives one result. */
export async function confirmRevelateur(): Promise<ConfirmState> {
  const session = await current();
  if (!session) return { ok: false, error: "Votre session a expiré." };
  const r = await confirmSession(db, session.id);
  if (r.ok) await logEvent(db, { type: "TEST_COMPLETED", key: `TEST_COMPLETED:${session.id}`, sessionId: session.id });
  return r.ok ? { ok: true, axes: QUESTION_IDS.map((id) => DIMENSIONS.indexOf(QUESTION_DIMENSIONS[id])) } : { ok: false, error: r.error };
}

export type DeliveryResult = { state: DeliveryState; error?: string };

/**
 * After confirmation: the address the report goes to (v2.0 §2 step 9). A confirmation link is sent; the
 * report leaves once the address is confirmed. Also used to correct the address or re-send the link.
 */
export async function requestReport(email: string, firstName: string, callback?: { phone: string } | null): Promise<DeliveryResult> {
  const session = await current();
  if (!session) return { state: { status: "none" }, error: "Votre session a expiré." };
  if (await rateLimited(`revelateur:report:${await clientIp()}`, REPORT_LIMIT, 60 * 60_000)) {
    return { state: stateOf(await deliveryOf(db, session.id)), error: "Trop de tentatives. Réessayez dans quelques minutes." };
  }
  try {
    // Callback request (box ticked): the number is kept with the address and only reaches the CRM once it is confirmed.
    const { token, delivery } = await requestDelivery(db, session.id, { email, firstName, callbackPhone: callback?.phone });
    after(() => sendVerification(delivery, token));
    return { state: stateOf(delivery) };
  } catch (e) {
    if (!isUserError(e)) console.error("[revelateur] report request failed", e instanceof Error ? e.name : "unknown");
    return { state: stateOf(await deliveryOf(db, session.id)), error: isUserError(e) ? (e as Error).message : "Une erreur est survenue. Réessayez." };
  }
}

export type ConfirmAddressResult = { ok: true; state: DeliveryState } | { ok: false; error: string };

/**
 * « Confirmer mon adresse » on the page opened from the e-mail. A deliberate click: opening the link changes
 * nothing, because mail scanners and previews open links by themselves. The report is sent right away when
 * possible; otherwise the scheduled job keeps trying (same PDF, no recalculation).
 */
export async function confirmReportAddress(token: string): Promise<ConfirmAddressResult> {
  if (!revelateurEnabled()) return { ok: false, error: "Indisponible." };
  if (await rateLimited(`revelateur:confirm:${await clientIp()}`, REPORT_LIMIT, 60 * 60_000)) {
    return { ok: false, error: "Trop de tentatives. Réessayez dans quelques minutes." };
  }
  try {
    const v = await verifyDelivery(db, token);
    if (!v.ok) return { ok: false, error: v.reason === "expired" ? "Ce lien n'est plus valable." : "Ce lien n'est pas reconnu." };
    // Decision of 26 Nov: an explicit callback request enters the Pipeline (contact + « Rappeler » task).
    const { callbackId } = v;
    if (callbackId) after(() => contactForCallback(callbackId).then(() => undefined));
    await runDelivery(v.delivery.id);
    return { ok: true, state: stateOf(await deliveryOf(db, v.delivery.sessionId)) };
  } catch (e) {
    console.error("[revelateur] address confirmation failed", e instanceof Error ? e.name : "unknown");
    return { ok: false, error: "Une erreur est survenue. Réessayez." };
  }
}
