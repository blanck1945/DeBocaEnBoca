import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { oficioProfiles, reviews, user } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

/** Reseñas del perfil de oficio del usuario (todas las filas, como dashboard web). */
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [prof] = await db
    .select({ id: oficioProfiles.id })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, session.user.id))
    .limit(1);

  if (!prof) {
    return NextResponse.json({ error: "Sin perfil de oficio" }, { status: 404 });
  }

  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      status: reviews.status,
      createdAt: reviews.createdAt,
      authorName: user.name,
      guestName: reviews.guestName,
      scorePuntualidad: reviews.scorePuntualidad,
      scoreCalidad: reviews.scoreCalidad,
      scoreLimpieza: reviews.scoreLimpieza,
      professionalResponse: reviews.professionalResponse,
    })
    .from(reviews)
    .leftJoin(user, eq(reviews.authorId, user.id))
    .where(eq(reviews.oficioProfileId, prof.id))
    .orderBy(desc(reviews.createdAt));

  return NextResponse.json(rows);
}
