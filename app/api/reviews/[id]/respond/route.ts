import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { id } = await params;
  const reviewId = parseInt(id);
  const { response } = await req.json();

  if (!response?.trim()) {
    return NextResponse.json({ error: "La respuesta no puede estar vacía" }, { status: 400 });
  }

  // Find the review and its profile to verify ownership
  const [review] = await db
    .select({ id: reviews.id, oficioProfileId: reviews.oficioProfileId })
    .from(reviews)
    .where(eq(reviews.id, reviewId))
    .limit(1);

  if (!review) {
    return NextResponse.json({ error: "Reseña no encontrada" }, { status: 404 });
  }

  const [profile] = await db
    .select({ userId: oficioProfiles.userId })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.id, review.oficioProfileId))
    .limit(1);

  if (!profile || profile.userId !== userId) {
    return NextResponse.json({ error: "No tenés permiso para responder esta reseña" }, { status: 403 });
  }

  const [updated] = await db
    .update(reviews)
    .set({
      professionalResponse: response.trim(),
      respondedAt: new Date(),
    })
    .where(eq(reviews.id, reviewId))
    .returning();

  return NextResponse.json(updated);
}
