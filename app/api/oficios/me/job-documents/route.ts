import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { appointments, jobWorkDocuments } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { isJobDocumentsEnabled } from "@/lib/feature-flags";
import {
  checkRateLimit,
  getClientIp,
  JOB_DOCUMENTS_GET_LIMIT,
  JOB_DOCUMENTS_MUTATION_LIMIT,
  rateLimitResponse,
} from "@/lib/rate-limit";
import {
  defaultBudgetPayload,
  defaultCompletionPayload,
  normalizeBudgetPayload,
  normalizeCompletionPayload,
} from "@/lib/job-documents-payload";
import { serializeJobDocument } from "@/lib/job-documents-serialize";

export async function GET(req: Request) {
  if (!isJobDocumentsEnabled()) return NextResponse.json({ error: "No disponible" }, { status: 404 });

  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `job-docs:get:${ip}:${userId}`,
    JOB_DOCUMENTS_GET_LIMIT.max,
    JOB_DOCUMENTS_GET_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const appointmentId = url.searchParams.get("appointmentId");

  const conditions = [eq(jobWorkDocuments.professionalUserId, userId)];
  if (kind === "budget" || kind === "completion") {
    conditions.push(eq(jobWorkDocuments.kind, kind));
  }
  if (appointmentId != null && appointmentId !== "") {
    const aid = parseInt(appointmentId, 10);
    if (!Number.isNaN(aid)) conditions.push(eq(jobWorkDocuments.appointmentId, aid));
  }

  const rows = await db
    .select()
    .from(jobWorkDocuments)
    .where(and(...conditions))
    .orderBy(desc(jobWorkDocuments.updatedAt));

  return NextResponse.json(rows.map(serializeJobDocument));
}

export async function POST(req: Request) {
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

  const body = await req.json();
  const kind = body.kind as string | undefined;
  if (kind !== "budget" && kind !== "completion") {
    return NextResponse.json({ error: "kind debe ser budget o completion" }, { status: 400 });
  }

  let appointmentId: number | null = null;
  if (body.appointmentId != null && body.appointmentId !== "") {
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

  const clientName = typeof body.clientName === "string" ? body.clientName : null;
  const clientPhone = typeof body.clientPhone === "string" ? body.clientPhone : null;

  let payloadStr: string;
  if (kind === "budget") {
    const merged =
      body.payload != null ? normalizeBudgetPayload(body.payload) : normalizeBudgetPayload(defaultBudgetPayload());
    if ("error" in merged) return NextResponse.json({ error: merged.error }, { status: 400 });
    payloadStr = JSON.stringify(merged);
  } else {
    const merged =
      body.payload != null
        ? normalizeCompletionPayload(body.payload)
        : normalizeCompletionPayload(defaultCompletionPayload());
    if ("error" in merged) return NextResponse.json({ error: merged.error }, { status: 400 });
    payloadStr = JSON.stringify(merged);
  }

  const now = new Date();
  const [row] = await db
    .insert(jobWorkDocuments)
    .values({
      professionalUserId: userId,
      appointmentId,
      clientName,
      clientPhone,
      kind,
      status: "draft",
      payload: payloadStr,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!row) return NextResponse.json({ error: "No se pudo crear" }, { status: 500 });
  return NextResponse.json(serializeJobDocument(row), { status: 201 });
}
