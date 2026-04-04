import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { appointments, jobWorkDocuments } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { isJobDocumentsEnabled } from "@/lib/feature-flags";
import {
  checkRateLimit,
  getClientIp,
  JOB_DOCUMENTS_MUTATION_LIMIT,
  rateLimitResponse,
} from "@/lib/rate-limit";
import { normalizeBudgetPayload, normalizeCompletionPayload } from "@/lib/job-documents-payload";
import { serializeJobDocument } from "@/lib/job-documents-serialize";

async function loadMine(userId: string, id: number) {
  const [row] = await db
    .select()
    .from(jobWorkDocuments)
    .where(and(eq(jobWorkDocuments.id, id), eq(jobWorkDocuments.professionalUserId, userId)))
    .limit(1);
  return row ?? null;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isJobDocumentsEnabled()) return NextResponse.json({ error: "No disponible" }, { status: 404 });

  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `job-docs:mut:${ip}:${userId}`,
    JOB_DOCUMENTS_MUTATION_LIMIT.max,
    JOB_DOCUMENTS_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });

  const existing = await loadMine(userId, id);
  if (!existing) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const body = await req.json();

  let appointmentId = existing.appointmentId;
  if (body.appointmentId !== undefined) {
    if (body.appointmentId === null || body.appointmentId === "") {
      appointmentId = null;
    } else {
      const aid = parseInt(String(body.appointmentId), 10);
      if (Number.isNaN(aid)) return NextResponse.json({ error: "appointmentId inválido" }, { status: 400 });
      const [a] = await db
        .select({ id: appointments.id })
        .from(appointments)
        .where(and(eq(appointments.id, aid), eq(appointments.userId, userId)))
        .limit(1);
      if (!a) return NextResponse.json({ error: "Cita no encontrada" }, { status: 400 });
      appointmentId = a.id;
    }
  }

  const clientName =
    body.clientName !== undefined ? (typeof body.clientName === "string" ? body.clientName : null) : existing.clientName;
  const clientPhone =
    body.clientPhone !== undefined
      ? typeof body.clientPhone === "string"
        ? body.clientPhone
        : null
      : existing.clientPhone;

  let payloadStr = existing.payload;
  if (body.payload !== undefined) {
    if (existing.kind === "budget") {
      const merged = normalizeBudgetPayload(body.payload);
      if ("error" in merged) return NextResponse.json({ error: merged.error }, { status: 400 });
      payloadStr = JSON.stringify(merged);
    } else {
      const merged = normalizeCompletionPayload(body.payload);
      if ("error" in merged) return NextResponse.json({ error: merged.error }, { status: 400 });
      payloadStr = JSON.stringify(merged);
    }
  }

  let status = existing.status;
  if (body.status !== undefined) {
    const s = String(body.status);
    if (s !== "draft" && s !== "sent") return NextResponse.json({ error: "status inválido" }, { status: 400 });
    status = s as "draft" | "sent";
  }

  const [updated] = await db
    .update(jobWorkDocuments)
    .set({
      appointmentId,
      clientName,
      clientPhone,
      payload: payloadStr,
      status,
      updatedAt: new Date(),
    })
    .where(eq(jobWorkDocuments.id, id))
    .returning();

  if (!updated) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(serializeJobDocument(updated));
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isJobDocumentsEnabled()) return NextResponse.json({ error: "No disponible" }, { status: 404 });

  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(_req);
  const rl = await checkRateLimit(
    `job-docs:mut:${ip}:${userId}`,
    JOB_DOCUMENTS_MUTATION_LIMIT.max,
    JOB_DOCUMENTS_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });

  const deleted = await db
    .delete(jobWorkDocuments)
    .where(and(eq(jobWorkDocuments.id, id), eq(jobWorkDocuments.professionalUserId, userId)))
    .returning({ id: jobWorkDocuments.id });

  if (deleted.length === 0) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
