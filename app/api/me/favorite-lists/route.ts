import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/db";
import { favoriteLists } from "@/db/schema";
import { eq, and, asc, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import {
  checkRateLimit,
  FAVORITES_MUTATION_LIMIT,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: favoriteLists.id,
      name: favoriteLists.name,
      sortOrder: favoriteLists.sortOrder,
      createdAt: favoriteLists.createdAt,
    })
    .from(favoriteLists)
    .where(eq(favoriteLists.userId, session.user.id))
    .orderBy(asc(favoriteLists.sortOrder), asc(favoriteLists.id));

  return NextResponse.json({ lists: rows });
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `fav-lists:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "Nombre requerido" }, { status: 400 });
  }

  const now = new Date();
  const [maxRow] = await db
    .select({ m: favoriteLists.sortOrder })
    .from(favoriteLists)
    .where(eq(favoriteLists.userId, session.user.id))
    .orderBy(desc(favoriteLists.sortOrder))
    .limit(1);

  const sortOrder = (maxRow?.m ?? 0) + 1;

  const [row] = await db
    .insert(favoriteLists)
    .values({
      userId: session.user.id,
      name,
      sortOrder,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json({ list: row });
}

export async function PATCH(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `fav-lists:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const id = typeof body.id === "number" ? body.id : parseInt(String(body.id), 10);
  if (Number.isNaN(id) || id < 1) {
    return NextResponse.json({ error: "id inválido" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(favoriteLists)
    .where(and(eq(favoriteLists.id, id), eq(favoriteLists.userId, session.user.id)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  const sortOrder =
    body.sortOrder !== undefined ? parseInt(String(body.sortOrder), 10) : undefined;

  const [updated] = await db
    .update(favoriteLists)
    .set({
      ...(name !== undefined && name ? { name } : {}),
      ...(sortOrder !== undefined && !Number.isNaN(sortOrder) ? { sortOrder } : {}),
      updatedAt: new Date(),
    })
    .where(eq(favoriteLists.id, id))
    .returning();

  return NextResponse.json({ list: updated });
}

export async function DELETE(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `fav-lists:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const url = new URL(req.url);
  const raw = url.searchParams.get("id");
  const id = raw ? parseInt(raw, 10) : NaN;
  if (Number.isNaN(id) || id < 1) {
    return NextResponse.json({ error: "id inválido" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(favoriteLists)
    .where(and(eq(favoriteLists.id, id), eq(favoriteLists.userId, session.user.id)))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Lista no encontrada" }, { status: 404 });
  }

  await db.delete(favoriteLists).where(eq(favoriteLists.id, id));

  return NextResponse.json({ ok: true });
}
