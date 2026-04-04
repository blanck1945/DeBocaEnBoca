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
  JOB_DOCUMENTS_GET_LIMIT,
  rateLimitResponse,
} from "@/lib/rate-limit";
import { parseStoredPayload } from "@/lib/job-documents-payload";
import { generateJobDocumentPdf } from "@/lib/job-documents-pdf";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isJobDocumentsEnabled()) return NextResponse.json({ error: "No disponible" }, { status: 404 });

  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(_req);
  const rl = await checkRateLimit(
    `job-docs:pdf:${ip}:${userId}`,
    JOB_DOCUMENTS_GET_LIMIT.max,
    JOB_DOCUMENTS_GET_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (Number.isNaN(id)) return NextResponse.json({ error: "id inválido" }, { status: 400 });

  const [row] = await db
    .select()
    .from(jobWorkDocuments)
    .where(and(eq(jobWorkDocuments.id, id), eq(jobWorkDocuments.professionalUserId, userId)))
    .limit(1);

  if (!row) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const parsed = parseStoredPayload(row.kind, row.payload);
  if ("error" in parsed) return NextResponse.json({ error: "Payload inválido" }, { status: 400 });

  const bytes = await generateJobDocumentPdf({
    kind: row.kind,
    clientName: row.clientName,
    clientPhone: row.clientPhone,
    payload: parsed,
  });

  const filename =
    row.kind === "budget"
      ? `presupuesto-${row.id}.pdf`
      : `fin-de-obra-${row.id}.pdf`;

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
