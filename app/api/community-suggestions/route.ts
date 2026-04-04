import { NextResponse } from "next/server";
import { db } from "@/db";
import { communityProfessionalSuggestions, user, oficioCategories, neighborhoods } from "@/db/schema";
import { eq, and, gte, count, inArray, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { sendCommunitySuggestionEmail } from "@/lib/email";
import {
  checkRateLimit,
  COMMUNITY_SUGGEST_POST_LIMIT,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

const MAX_SUGGESTIONS_PER_DAY = 5;

/** Listado público para búsqueda / home: recomendaciones visibles. */
export async function GET() {
  const rows = await db
    .select({
      id: communityProfessionalSuggestions.id,
      professionalName: communityProfessionalSuggestions.professionalName,
      status: communityProfessionalSuggestions.status,
      createdAt: communityProfessionalSuggestions.createdAt,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(communityProfessionalSuggestions)
    .leftJoin(oficioCategories, eq(communityProfessionalSuggestions.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(communityProfessionalSuggestions.neighborhoodId, neighborhoods.id))
    .where(inArray(communityProfessionalSuggestions.status, ["pending", "emailed"]))
    .orderBy(desc(communityProfessionalSuggestions.createdAt))
    .limit(48);

  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `community-suggest:${ip}`,
    COMMUNITY_SUGGEST_POST_LIMIT.max,
    COMMUNITY_SUGGEST_POST_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const professionalName = typeof body.professionalName === "string" ? body.professionalName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : null;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 2000) : null;
  const categoryId = typeof body.categoryId === "number" ? body.categoryId : body.categoryId != null ? parseInt(String(body.categoryId), 10) : null;
  const neighborhoodId =
    typeof body.neighborhoodId === "number" ? body.neighborhoodId : body.neighborhoodId != null ? parseInt(String(body.neighborhoodId), 10) : null;

  if (!professionalName || !email) {
    return NextResponse.json({ error: "Nombre y email del profesional son obligatorios" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email inválido" }, { status: 400 });
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [recent] = await db
    .select({ n: count() })
    .from(communityProfessionalSuggestions)
    .where(
      and(
        eq(communityProfessionalSuggestions.suggestedByUserId, session.user.id),
        gte(communityProfessionalSuggestions.createdAt, since),
      ),
    );

  const recentN = recent?.n ?? 0;
  if (recentN >= MAX_SUGGESTIONS_PER_DAY) {
    return NextResponse.json(
      { error: `Límite de ${MAX_SUGGESTIONS_PER_DAY} recomendaciones por día. Intentá mañana.` },
      { status: 429 },
    );
  }

  const now = new Date();

  const [row] = await db
    .insert(communityProfessionalSuggestions)
    .values({
      suggestedByUserId: session.user.id,
      professionalName,
      email,
      phone: phone || null,
      categoryId: categoryId && !Number.isNaN(categoryId) ? categoryId : null,
      neighborhoodId: neighborhoodId && !Number.isNaN(neighborhoodId) ? neighborhoodId : null,
      note: note || null,
      status: "pending",
      emailedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const [neighbor] = await db.select({ name: user.name }).from(user).where(eq(user.id, session.user.id)).limit(1);
  const neighborName = neighbor?.name ?? "Un vecino";

  let finalStatus: "pending" | "emailed" = "pending";
  try {
    await sendCommunitySuggestionEmail({
      to: email,
      professionalName,
      neighborName,
    });
    finalStatus = "emailed";
    if (row) {
      await db
        .update(communityProfessionalSuggestions)
        .set({ status: "emailed", emailedAt: new Date(), updatedAt: new Date() })
        .where(eq(communityProfessionalSuggestions.id, row.id));
    }
  } catch {
    /* email falló; el registro queda pending */
  }

  return NextResponse.json(
    { id: row?.id, status: finalStatus, message: "Recomendación registrada" },
    { status: 201 },
  );
}
