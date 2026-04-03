import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles, user } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { requireAdminApi } from "@/lib/admin-auth";

const authorUser = alias(user, "review_author");
const proUser = alias(user, "pro_user");

export async function GET(req: Request) {
  const authResult = await requireAdminApi();
  if (!authResult.ok) return authResult.response;

  const status = new URL(req.url).searchParams.get("status") ?? "pending_moderation";
  if (status !== "pending_moderation") {
    return NextResponse.json({ error: "status no soportado" }, { status: 400 });
  }

  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      jobDescription: reviews.jobDescription,
      guestName: reviews.guestName,
      verificationEmail: reviews.verificationEmail,
      status: reviews.status,
      moderationAdminNote: reviews.moderationAdminNote,
      createdAt: reviews.createdAt,
      oficioProfileId: reviews.oficioProfileId,
      authorId: reviews.authorId,
      authorEmail: authorUser.email,
      authorName: authorUser.name,
      professionalName: proUser.name,
    })
    .from(reviews)
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .innerJoin(proUser, eq(oficioProfiles.userId, proUser.id))
    .leftJoin(authorUser, eq(reviews.authorId, authorUser.id))
    .where(eq(reviews.status, "pending_moderation"))
    .orderBy(desc(reviews.createdAt));

  return NextResponse.json(rows);
}
