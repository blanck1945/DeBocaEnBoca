import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviewMediationCases, reviews, oficioProfiles, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { requireAdminApi } from "@/lib/admin-auth";
import { isReviewMediationEnabled } from "@/lib/review-mediation";

const openerUser = alias(user, "mediation_opener");
const proUser = alias(user, "mediation_pro");
const resolverUser = alias(user, "mediation_resolver");

export async function GET(_req: Request, { params }: { params: Promise<{ caseId: string }> }) {
  if (!isReviewMediationEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { caseId } = await params;
  const id = parseInt(caseId, 10);
  if (Number.isNaN(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const [row] = await db
    .select({
      mediation: reviewMediationCases,
      reviewRating: reviews.rating,
      reviewComment: reviews.comment,
      reviewJobDescription: reviews.jobDescription,
      reviewCreatedAt: reviews.createdAt,
      reviewStatus: reviews.status,
      profileId: oficioProfiles.id,
      openerName: openerUser.name,
      openerEmail: openerUser.email,
      professionalName: proUser.name,
      professionalEmail: proUser.email,
      resolverName: resolverUser.name,
    })
    .from(reviewMediationCases)
    .innerJoin(reviews, eq(reviewMediationCases.reviewId, reviews.id))
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .innerJoin(proUser, eq(oficioProfiles.userId, proUser.id))
    .innerJoin(openerUser, eq(reviewMediationCases.openedByUserId, openerUser.id))
    .leftJoin(resolverUser, eq(reviewMediationCases.resolvedByUserId, resolverUser.id))
    .where(eq(reviewMediationCases.id, id))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Caso no encontrado" }, { status: 404 });
  }

  return NextResponse.json(row);
}

const RESOLUTIONS = ["none", "keep_review", "request_review_edit", "hide_review", "remove_review"] as const;
const STATUSES = ["open", "awaiting_admin", "resolved", "dismissed"] as const;

export async function PATCH(req: Request, { params }: { params: Promise<{ caseId: string }> }) {
  if (!isReviewMediationEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { caseId } = await params;
  const id = parseInt(caseId, 10);
  if (Number.isNaN(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const status = typeof body.status === "string" ? body.status : undefined;
  const resolution = typeof body.resolution === "string" ? body.resolution : undefined;
  const adminNotes = typeof body.adminNotes === "string" ? body.adminNotes.trim() : undefined;

  if (status !== undefined && !STATUSES.includes(status as (typeof STATUSES)[number])) {
    return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
  }
  if (resolution !== undefined && !RESOLUTIONS.includes(resolution as (typeof RESOLUTIONS)[number])) {
    return NextResponse.json({ error: "Resolución inválida" }, { status: 400 });
  }

  const [existing] = await db.select({ id: reviewMediationCases.id }).from(reviewMediationCases).where(eq(reviewMediationCases.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Caso no encontrado" }, { status: 404 });
  }

  const now = new Date();
  const isClosing = status === "resolved" || status === "dismissed";

  const [updated] = await db
    .update(reviewMediationCases)
    .set({
      ...(status !== undefined ? { status } : {}),
      ...(resolution !== undefined ? { resolution } : {}),
      ...(adminNotes !== undefined ? { adminNotes: adminNotes || null } : {}),
      ...(isClosing
        ? {
            resolvedAt: now,
            resolvedByUserId: auth.adminUser.id,
          }
        : {}),
      updatedAt: now,
    })
    .where(eq(reviewMediationCases.id, id))
    .returning();

  return NextResponse.json(updated);
}
