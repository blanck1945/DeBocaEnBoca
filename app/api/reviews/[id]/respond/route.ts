import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { sendProfessionalReplyNotificationEmail } from "@/lib/email";
import { shouldSendEmailOnProfessionalReply } from "@/lib/notification-send";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  REVIEW_RESPOND_POST_LIMIT,
} from "@/lib/rate-limit";
import { assertContentPolicyAllowed } from "@/lib/forum-content-policy";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `review-respond:${ip}:${userId}`,
    REVIEW_RESPOND_POST_LIMIT.max,
    REVIEW_RESPOND_POST_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id } = await params;
  const reviewId = parseInt(id, 10);
  const { response } = await req.json();

  if (!response?.trim()) {
    return NextResponse.json({ error: "La respuesta no puede estar vacía" }, { status: 400 });
  }

  const policy = assertContentPolicyAllowed({ body: response.trim() });
  if (!policy.ok) {
    return NextResponse.json({ error: policy.message, code: policy.code }, { status: 400 });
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

  const [full] = await db
    .select({
      authorId: reviews.authorId,
      verificationEmail: reviews.verificationEmail,
      oficioProfileId: reviews.oficioProfileId,
    })
    .from(reviews)
    .where(eq(reviews.id, reviewId))
    .limit(1);

  const [proRow] = await db
    .select({ name: user.name })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .where(eq(oficioProfiles.id, review.oficioProfileId))
    .limit(1);

  const professionalName = proRow?.name?.trim() || "El profesional";
  const profileId = full?.oficioProfileId ?? review.oficioProfileId;

  void (async () => {
    try {
      if (full?.authorId) {
        const ok = await shouldSendEmailOnProfessionalReply(full.authorId);
        if (!ok) return;
        const [u] = await db.select({ email: user.email }).from(user).where(eq(user.id, full.authorId)).limit(1);
        const to = u?.email?.trim();
        if (!to) return;
        await sendProfessionalReplyNotificationEmail({ to, professionalName, profileId });
      } else {
        const to = full?.verificationEmail?.trim();
        if (!to) return;
        await sendProfessionalReplyNotificationEmail({ to, professionalName, profileId });
      }
    } catch {
      /* no bloquear respuesta */
    }
  })();

  return NextResponse.json(updated);
}
