import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { eq } from "drizzle-orm";
import { recalcProfileStatsForPublished } from "@/lib/review-stats";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");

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

  if (finalStatus === "published") {
    const now = new Date();
    await recalcProfileStatsForPublished(review.oficioProfileId, now);
  }

  const redirectPath =
    finalStatus === "published"
      ? `/oficio/${review.oficioProfileId}?reviewConfirmed=1`
      : `/oficio/${review.oficioProfileId}?reviewPending=1`;

  return NextResponse.redirect(new URL(redirectPath, req.url));
}
