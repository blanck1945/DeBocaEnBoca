/**
 * Presupuestos / fin de obra desde WhatsApp (misma tabla que el dashboard).
 * Solo profesionales con perfil aprobado y WhatsApp coincidente.
 */

import { db } from "@/db";
import { appointments, jobWorkDocuments } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import {
  computeBudgetTotal,
  defaultBudgetPayload,
  normalizeBudgetPayload,
  normalizeCompletionPayload,
  type BudgetPayload,
  type CompletionPayload,
} from "@/lib/job-documents-payload";
import { formatBudgetWhatsApp, formatCompletionWhatsApp } from "@/lib/job-documents-format";
import { sendWhatsAppMessage } from "@/lib/whatsapp-client";
import { toWhatsAppDigits } from "@/lib/job-documents-phone";
import { isJobDocumentsEnabled } from "@/lib/feature-flags";

async function assertEnabled() {
  if (!isJobDocumentsEnabled()) {
    return { ok: false as const, error: "La función de presupuestos no está activa." };
  }
  return { ok: true as const };
}

async function loadOwnedDoc(userId: string, docId: number) {
  const [row] = await db
    .select()
    .from(jobWorkDocuments)
    .where(and(eq(jobWorkDocuments.id, docId), eq(jobWorkDocuments.professionalUserId, userId)))
    .limit(1);
  return row ?? null;
}

export async function waCreateBudgetDraft(params: {
  professionalUserId: string;
  clientName: string;
  clientPhone: string;
  appointmentId?: number | null;
}) {
  const en = await assertEnabled();
  if (!en.ok) return en;

  let appointmentId: number | null = null;
  if (params.appointmentId != null && params.appointmentId > 0) {
    const [a] = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(and(eq(appointments.id, params.appointmentId), eq(appointments.userId, params.professionalUserId)))
      .limit(1);
    if (!a) return { ok: false as const, error: "La cita no existe o no es tuya." };
    appointmentId = a.id;
  }

  const payload = defaultBudgetPayload();
  const now = new Date();
  const [row] = await db
    .insert(jobWorkDocuments)
    .values({
      professionalUserId: params.professionalUserId,
      appointmentId,
      clientName: params.clientName.trim() || null,
      clientPhone: params.clientPhone.trim() || null,
      kind: "budget",
      status: "draft",
      payload: JSON.stringify(payload),
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: jobWorkDocuments.id });

  return { ok: true as const, document_id: row!.id };
}

export async function waAddBudgetLine(params: {
  professionalUserId: string;
  documentId: number;
  descripcion: string;
  cantidad?: number;
  precio_unitario?: number;
}) {
  const en = await assertEnabled();
  if (!en.ok) return en;

  const row = await loadOwnedDoc(params.professionalUserId, params.documentId);
  if (!row || row.kind !== "budget") {
    return { ok: false as const, error: "Presupuesto no encontrado." };
  }

  const parsed = normalizeBudgetPayload(JSON.parse(row.payload));
  if ("error" in parsed) return { ok: false as const, error: parsed.error };
  const desc = params.descripcion.trim();
  if (!desc) return { ok: false as const, error: "Falta descripción del material." };

  const qty = params.cantidad;
  const up = params.precio_unitario;
  const line: BudgetPayload["materials"][number] = { description: desc };
  if (qty != null && !Number.isNaN(Number(qty))) line.quantity = Number(qty);
  if (up != null && !Number.isNaN(Number(up))) line.unitPrice = Number(up);
  if (line.quantity != null && line.unitPrice != null) {
    line.lineTotal = Math.round(line.quantity * line.unitPrice * 100) / 100;
  }

  parsed.materials.push(line);
  parsed.total = computeBudgetTotal(parsed);

  await db
    .update(jobWorkDocuments)
    .set({ payload: JSON.stringify(parsed), updatedAt: new Date() })
    .where(eq(jobWorkDocuments.id, row.id));

  return {
    ok: true as const,
    lineas: parsed.materials.length,
    total: parsed.total,
  };
}

export async function waSendBudgetWhatsApp(params: { professionalUserId: string; documentId: number }) {
  const en = await assertEnabled();
  if (!en.ok) return en;

  const row = await loadOwnedDoc(params.professionalUserId, params.documentId);
  if (!row || row.kind !== "budget") {
    return { ok: false as const, error: "Presupuesto no encontrado." };
  }

  const parsed = normalizeBudgetPayload(JSON.parse(row.payload));
  if ("error" in parsed) return { ok: false as const, error: parsed.error };

  const to = row.clientPhone?.trim() ? toWhatsAppDigits(row.clientPhone) : "";
  if (!to || to.length < 8) {
    return { ok: false as const, error: "Falta teléfono del cliente en el presupuesto." };
  }

  const text = formatBudgetWhatsApp(parsed, row.clientName);
  await sendWhatsAppMessage(to, text);

  await db
    .update(jobWorkDocuments)
    .set({ status: "sent", updatedAt: new Date() })
    .where(eq(jobWorkDocuments.id, row.id));

  return { ok: true as const, enviado_a: to };
}

export async function waRegisterCompletion(params: {
  professionalUserId: string;
  clientName: string;
  clientPhone: string;
  trabajo_descripcion: string;
  items?: string[];
}) {
  const en = await assertEnabled();
  if (!en.ok) return en;

  const payload = normalizeCompletionPayload({
    workDescription: params.trabajo_descripcion,
    items: params.items,
  });
  if ("error" in payload) return { ok: false as const, error: payload.error };

  const now = new Date();
  const [row] = await db
    .insert(jobWorkDocuments)
    .values({
      professionalUserId: params.professionalUserId,
      appointmentId: null,
      clientName: params.clientName.trim() || null,
      clientPhone: params.clientPhone.trim() || null,
      kind: "completion",
      status: "draft",
      payload: JSON.stringify(payload),
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: jobWorkDocuments.id });

  return { ok: true as const, document_id: row!.id };
}

export async function waSendCompletionWhatsApp(params: {
  professionalUserId: string;
  documentId: number;
}) {
  const en = await assertEnabled();
  if (!en.ok) return en;

  const row = await loadOwnedDoc(params.professionalUserId, params.documentId);
  if (!row || row.kind !== "completion") {
    return { ok: false as const, error: "Informe no encontrado." };
  }

  const parsed = normalizeCompletionPayload(JSON.parse(row.payload));
  if ("error" in parsed) return { ok: false as const, error: parsed.error };

  const to = row.clientPhone?.trim() ? toWhatsAppDigits(row.clientPhone) : "";
  if (!to || to.length < 8) {
    return { ok: false as const, error: "Falta teléfono del cliente." };
  }

  const text = formatCompletionWhatsApp(parsed, row.clientName);
  await sendWhatsAppMessage(to, text);

  await db
    .update(jobWorkDocuments)
    .set({ status: "sent", updatedAt: new Date() })
    .where(eq(jobWorkDocuments.id, row.id));

  return { ok: true as const, enviado_a: to };
}
