import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { appointments } from "@/db/schema";
import { eq, and, like } from "drizzle-orm";
import {
  checkRateLimit,
  CITAS_MUTATION_LIMIT,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const mes = new URL(req.url).searchParams.get("mes"); // "YYYY-MM"

  const conditions = [eq(appointments.userId, userId)];
  if (mes) conditions.push(like(appointments.date, `${mes}%`));

  const result = await db
    .select()
    .from(appointments)
    .where(and(...conditions))
    .orderBy(appointments.date, appointments.time);

  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `citas:${ip}:${userId}`,
    CITAS_MUTATION_LIMIT.max,
    CITAS_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json();
  const { title, clientName, clientPhone, date, time, notes, source } = body;

  if (!title || !date || !time) {
    return NextResponse.json({ error: "Faltan campos requeridos" }, { status: 400 });
  }

  const src = source === "whatsapp" ? "whatsapp" : "dashboard";

  const [cita] = await db
    .insert(appointments)
    .values({
      userId,
      title,
      clientName: clientName ?? null,
      clientPhone: typeof clientPhone === "string" ? clientPhone : null,
      date,
      time,
      notes: notes ?? null,
      status: "scheduled",
      source: src,
      createdAt: new Date(),
    })
    .returning();

  return NextResponse.json(cita, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `citas:${ip}:${userId}`,
    CITAS_MUTATION_LIMIT.max,
    CITAS_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json();
  const { id, status } = body;

  const [updated] = await db
    .update(appointments)
    .set({ status })
    .where(and(eq(appointments.id, id), eq(appointments.userId, userId)))
    .returning();

  return NextResponse.json(updated);
}
