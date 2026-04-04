import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { jobWorkDocuments } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { isJobDocumentsEnabled } from "@/lib/feature-flags";
import {
  checkRateLimit,
  getClientIp,
  JOB_DOCUMENTS_WHATSAPP_LIMIT,
  rateLimitResponse,
} from "@/lib/rate-limit";
import type { BudgetPayload, CompletionPayload } from "@/lib/job-documents-payload";
import { parseStoredPayload } from "@/lib/job-documents-payload";
import { formatBudgetWhatsApp, formatCompletionWhatsApp } from "@/lib/job-documents-format";
import { sendWhatsAppMessage } from "@/lib/whatsapp-client";
import { recipientMatchesStoredDoc, toWhatsAppDigits } from "@/lib/job-documents-phone";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isJobDocumentsEnabled()) return NextResponse.json({ error: "No disponible" }, { status: 404 });

  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `job-docs:wa:${ip}:${userId}`,
    JOB_DOCUMENTS_WHATSAPP_LIMIT.max,
    JOB_DOCUMENTS_WHATSAPP_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });

  const body = await req.json().catch(() => ({}));
  const toE164 = typeof body.toE164 === "string" ? body.toE164.trim() : undefined;

  const [row] = await db
    .select()
    .from(jobWorkDocuments)
    .where(and(eq(jobWorkDocuments.id, id), eq(jobWorkDocuments.professionalUserId, userId)))
    .limit(1);

  if (!row) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const parsed = parseStoredPayload(row.kind, row.payload);
  if ("error" in parsed) return NextResponse.json({ error: "Payload inválido" }, { status: 400 });

  const targetDigits = toE164 ? toWhatsAppDigits(toE164) : row.clientPhone ? toWhatsAppDigits(row.clientPhone) : "";
  if (!targetDigits || targetDigits.length < 8) {
    return NextResponse.json(
      { error: "Falta teléfono del cliente en el documento o en toE164." },
      { status: 400 },
    );
  }

  if (toE164 && row.clientPhone?.trim()) {
    if (!recipientMatchesStoredDoc(targetDigits, row.clientPhone)) {
      return NextResponse.json(
        { error: "El número indicado no coincide con el del cliente en el documento." },
        { status: 400 },
      );
    }
  }

  const text =
    row.kind === "budget"
      ? formatBudgetWhatsApp(parsed as BudgetPayload, row.clientName)
      : formatCompletionWhatsApp(parsed as CompletionPayload, row.clientName);

  await sendWhatsAppMessage(targetDigits, text);

  await db
    .update(jobWorkDocuments)
    .set({ status: "sent", updatedAt: new Date() })
    .where(eq(jobWorkDocuments.id, id));

  return NextResponse.json({ ok: true, to: targetDigits });
}
