import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles } from "@/db/schema";
import { eq, avg, count } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/?reviewError=invalid", req.url));
  }

  const [review] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.verificationToken, token))
    .limit(1);

  if (!review) {
    return NextResponse.redirect(new URL("/?reviewError=notFound", req.url));
  }

  if (review.status !== "pending_verification") {
    // Already verified or in another state — just redirect to profile
    return NextResponse.redirect(
      new URL(`/oficio/${review.oficioProfileId}?reviewConfirmed=1`, req.url)
    );
  }

  // Determine final status
  const finalStatus =
    review.rating <= 2 && !review.comment?.trim()
      ? "pending_moderation"
      : "published";

  await db
    .update(reviews)
    .set({
      status: finalStatus,
      verificationToken: null, // consume the token
    })
    .where(eq(reviews.id, review.id));

  // Recalculate profile stats only if published
  if (finalStatus === "published") {
    const now = new Date();
    const [stats] = await db
      .select({ avg: avg(reviews.rating), count: count(reviews.id) })
      .from(reviews)
      .where(eq(reviews.oficioProfileId, review.oficioProfileId));

    await db
      .update(oficioProfiles)
      .set({
        avgRating: Number(stats.avg ?? 0),
        reviewCount: Number(stats.count ?? 0),
        updatedAt: now,
      })
      .where(eq(oficioProfiles.id, review.oficioProfileId));
  }

  const redirectPath =
    finalStatus === "published"
      ? `/oficio/${review.oficioProfileId}?reviewConfirmed=1`
      : `/oficio/${review.oficioProfileId}?reviewPending=1`;

  return NextResponse.redirect(new URL(redirectPath, req.url));
}
