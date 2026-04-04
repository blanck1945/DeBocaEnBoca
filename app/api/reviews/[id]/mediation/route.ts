import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles, reviewMediationCases } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { isReviewMediationEnabled } from "@/lib/review-mediation";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  REVIEW_MEDIATION_POST_LIMIT,
} from "@/lib/rate-limit";
import { assertContentPolicyAllowed } from "@/lib/forum-content-policy";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isReviewMediationEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `review-mediation:${ip}:${session.user.id}`,
    REVIEW_MEDIATION_POST_LIMIT.max,
    REVIEW_MEDIATION_POST_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id } = await params;
  const reviewId = parseInt(id, 10);
  if (Number.isNaN(reviewId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const openingStatement = typeof body.openingStatement === "string" ? body.openingStatement.trim() : "";
  const reasonCode = typeof body.reasonCode === "string" ? body.reasonCode.trim().slice(0, 64) : null;

  if (!openingStatement) {
    return NextResponse.json({ error: "El argumento de la impugnación es obligatorio" }, { status: 400 });
  }

  const mediationText = [openingStatement, reasonCode].filter(Boolean).join("\n");
  const policy = assertContentPolicyAllowed({ body: mediationText });
  if (!policy.ok) {
    return NextResponse.json({ error: policy.message, code: policy.code }, { status: 400 });
  }

  const [review] = await db
    .select({
      id: reviews.id,
      oficioProfileId: reviews.oficioProfileId,
      status: reviews.status,
    })
    .from(reviews)
    .where(eq(reviews.id, reviewId))
    .limit(1);

  if (!review) {
    return NextResponse.json({ error: "Reseña no encontrada" }, { status: 404 });
  }

  if (review.status !== "published") {
    return NextResponse.json({ error: "Solo se pueden impugnar reseñas publicadas" }, { status: 400 });
  }

  const [profile] = await db
    .select({ userId: oficioProfiles.userId })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.id, review.oficioProfileId))
    .limit(1);

  if (!profile || profile.userId !== session.user.id) {
    return NextResponse.json({ error: "No tenés permiso para impugnar esta reseña" }, { status: 403 });
  }

  const [existingOpen] = await db
    .select({ id: reviewMediationCases.id })
    .from(reviewMediationCases)
    .where(
      and(
        eq(reviewMediationCases.reviewId, reviewId),
        inArray(reviewMediationCases.status, ["open", "awaiting_admin"]),
      ),
    )
    .limit(1);

  if (existingOpen) {
    return NextResponse.json({ error: "Ya hay un caso de mediación abierto para esta reseña" }, { status: 409 });
  }

  const now = new Date();

  const [row] = await db
    .insert(reviewMediationCases)
    .values({
      reviewId,
      openedByUserId: session.user.id,
      openedByRole: "professional",
      reasonCode: reasonCode || null,
      openingStatement,
      reviewerStatement: null,
      status: "awaiting_admin",
      resolution: "none",
      adminNotes: null,
      resolvedAt: null,
      resolvedByUserId: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json(row, { status: 201 });
}
