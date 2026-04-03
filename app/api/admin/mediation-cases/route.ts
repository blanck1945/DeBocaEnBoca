import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviewMediationCases, reviews, oficioProfiles, user } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { requireAdminApi } from "@/lib/admin-auth";
import { isReviewMediationEnabled } from "@/lib/review-mediation";

const openerUser = alias(user, "mediation_opener");
const proUser = alias(user, "mediation_pro");

export async function GET() {
  if (!isReviewMediationEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const rows = await db
    .select({
      id: reviewMediationCases.id,
      status: reviewMediationCases.status,
      resolution: reviewMediationCases.resolution,
      createdAt: reviewMediationCases.createdAt,
      updatedAt: reviewMediationCases.updatedAt,
      reviewId: reviewMediationCases.reviewId,
      rating: reviews.rating,
      openedByUserId: reviewMediationCases.openedByUserId,
      openerName: openerUser.name,
      professionalName: proUser.name,
    })
    .from(reviewMediationCases)
    .innerJoin(reviews, eq(reviewMediationCases.reviewId, reviews.id))
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .innerJoin(proUser, eq(oficioProfiles.userId, proUser.id))
    .innerJoin(openerUser, eq(reviewMediationCases.openedByUserId, openerUser.id))
    .orderBy(desc(reviewMediationCases.createdAt));

  return NextResponse.json(rows);
}
