"use server";

import { eq } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { SITE_CASES_TAG } from "@/server/queries/site";
import { activityLog, clients, contacts, documents, pipelineStages, tasks } from "@/server/db/schema";
import { requireCoach } from "@/server/dal";
import { contactSchema } from "@/lib/validations/contact";
import { currencyFor } from "@/server/business";
import { queueFileDeletions, runFileDeletions } from "@/server/file-cleanup";
import { onBecameClient } from "@/server/sequences";
import { removeStoredFile } from "@/server/storage";

export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string[]> };

/** Turn a contact into a client when it lands on a stage flagged `isClient`. */
async function syncClientForStage(contactId: string, stageId: string | null | undefined) {
  if (!stageId) return;
  const stage = await db.query.pipelineStages.findFirst({ where: eq(pipelineStages.id, stageId) });
  if (!stage?.isClient) return;
  const created = await db
    .insert(clients)
    .values({ contactId })
    .onConflictDoNothing({ target: clients.contactId })
    .returning({ id: clients.id });
  if (created.length) await onBecameClient(contactId);
}

export async function createContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireCoach();
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const data = {
    ...parsed.data,
    subSegment: parsed.data.segment === "particulier" ? parsed.data.subSegment : null,
    currency: await currencyFor(parsed.data.country, parsed.data.currency),
  };
  const [contact] = await db.insert(contacts).values(data).returning({ id: contacts.id });
  await syncClientForStage(contact.id, parsed.data.stageId);
  await db
    .insert(activityLog)
    .values({ actorId: user.id, entity: "contact", entityId: contact.id, action: "created" });

  refresh();
  return { ok: true };
}

export async function updateContact(
  id: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireCoach();
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  const contactId = z.uuid().parse(id);
  const current = await db.query.contacts.findFirst({
    where: eq(contacts.id, contactId),
    columns: { stageId: true },
  });
  if (!current) return { error: "Contact introuvable." };
  if (parsed.data.referredByContactId === contactId) {
    return { fieldErrors: { referredByContactId: ["Un contact ne peut pas se recommander lui-même."] } };
  }
  const stageChanged = (parsed.data.stageId ?? null) !== current.stageId;
  const data = {
    ...parsed.data,
    subSegment: parsed.data.segment === "particulier" ? parsed.data.subSegment : null,
    currency: await currencyFor(parsed.data.country, parsed.data.currency),
  };

  await db
    .update(contacts)
    .set({ ...data, ...(stageChanged && { stageChangedAt: new Date() }) })
    .where(eq(contacts.id, contactId));

  await syncClientForStage(contactId, parsed.data.stageId);
  await db.insert(activityLog).values({
    actorId: user.id,
    entity: "contact",
    entityId: contactId,
    action: stageChanged ? "stage_changed" : "updated",
  });

  // A published case study shows the contact's first name and stake.
  updateTag(SITE_CASES_TAG);
  refresh();
  return { ok: true };
}

export async function moveContactToStage(contactId: string, stageId: string) {
  const user = await requireCoach();
  const ids = z.object({ contactId: z.uuid(), stageId: z.uuid() }).parse({ contactId, stageId });

  await db
    .update(contacts)
    .set({ stageId: ids.stageId, stageChangedAt: new Date() })
    .where(eq(contacts.id, ids.contactId));
  await syncClientForStage(ids.contactId, ids.stageId);
  await db
    .insert(activityLog)
    .values({ actorId: user.id, entity: "contact", entityId: ids.contactId, action: "stage_changed" });
}

export async function deleteContact(id: string) {
  const user = await requireCoach();
  const contactId = z.uuid().parse(id);
  // The client's documents go with the contact: the files too, not only their rows.
  const paths = await db.transaction(async (tx) => {
    const files = await tx
      .select({ path: documents.storagePath })
      .from(documents)
      .innerJoin(clients, eq(clients.id, documents.clientId))
      .where(eq(clients.contactId, contactId));
    const list = files.map((f) => f.path);
    await queueFileDeletions(tx, list);
    await tx.delete(contacts).where(eq(contacts.id, contactId));
    return list;
  });
  await runFileDeletions(db, removeStoredFile, { paths });
  await db.insert(activityLog).values({ actorId: user.id, entity: "contact", entityId: contactId, action: "deleted" });
  updateTag(SITE_CASES_TAG);
  redirect("/contacts");
}

export async function toggleTask(id: string, done: boolean) {
  await requireCoach();
  await db.update(tasks).set({ done }).where(eq(tasks.id, z.uuid().parse(id)));
  refresh();
}
