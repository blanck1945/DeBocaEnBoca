import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminApi } from "@/lib/admin-auth";
import { recalcProfileStatsForPublished } from "@/lib/review-stats";
import { sendReviewModerationMoreInfoEmail } from "@/lib/email";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAdminApi();
  if (!authResult.ok) return authResult.response;

  const { id } = await params;
  const reviewId = parseInt(id, 10);
  if (Number.isNaN(reviewId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const action =
    typeof body === "object" && body !== null && "action" in body
      ? (body as { action: unknown }).action
      : undefined;
  if (action !== "approve" && action !== "reject" && action !== "request_more_info") {
    return NextResponse.json({ error: "action: approve | reject | request_more_info" }, { status: 400 });
  }

  const moderationAdminNote =
    typeof body === "object" && body !== null && "moderationAdminNote" in body
      ? String((body as { moderationAdminNote: unknown }).moderationAdminNote ?? "").trim()
      : "";
  const notifyAuthor =
    typeof body === "object" && body !== null && "notifyAuthor" in body
      ? Boolean((body as { notifyAuthor: unknown }).notifyAuthor)
      : false;

  const [existing] = await db.select().from(reviews).where(eq(reviews.id, reviewId)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Reseña no encontrada" }, { status: 404 });
  }

  if (existing.status !== "pending_moderation") {
    return NextResponse.json({ error: "La reseña no está en cola de moderación" }, { status: 400 });
  }

  if (action === "request_more_info") {
    if (!moderationAdminNote) {
      return NextResponse.json({ error: "moderationAdminNote requerido" }, { status: 400 });
    }
    const [updated] = await db
      .update(reviews)
      .set({
        moderationAdminNote,
      })
      .where(eq(reviews.id, reviewId))
      .returning();

    if (notifyAuthor) {
      const [pro] = await db
        .select({ name: user.name })
        .from(oficioProfiles)
        .leftJoin(user, eq(oficioProfiles.userId, user.id))
        .where(eq(oficioProfiles.id, existing.oficioProfileId))
        .limit(1);
      const professionalName = pro?.name?.trim() || "el profesional";
      const toEmail =
        existing.authorId
          ? (await db.select({ email: user.email }).from(user).where(eq(user.id, existing.authorId)).limit(1))[0]
              ?.email
          : existing.verificationEmail;
      const to = toEmail?.trim();
      if (to) {
        void sendReviewModerationMoreInfoEmail({
          to,
          professionalName,
          adminNote: moderationAdminNote,
        }).catch(() => {});
      }
    }

    return NextResponse.json({ ok: true, review: updated });
  }

  const status = action === "approve" ? "published" : "rejected";
  const [updated] = await db
    .update(reviews)
    .set({
      status,
    })
    .where(eq(reviews.id, reviewId))
    .returning();

  const now = new Date();
  await recalcProfileStatsForPublished(existing.oficioProfileId, now);

  return NextResponse.json({ ok: true, review: updated });
}
