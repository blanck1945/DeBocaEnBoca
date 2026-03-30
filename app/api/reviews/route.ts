import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles, user } from "@/db/schema";
import { eq, avg, count, desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { sendReviewVerificationEmail } from "@/lib/email";
import { randomUUID } from "crypto";

export async function GET(req: NextRequest) {
  const profileId = req.nextUrl.searchParams.get("profileId");
  if (!profileId) return NextResponse.json({ error: "profileId requerido" }, { status: 400 });

  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      guestName: reviews.guestName,
      authorName: user.name,
      professionalResponse: reviews.professionalResponse,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .leftJoin(user, eq(reviews.authorId, user.id))
    .where(eq(reviews.oficioProfileId, Number(profileId)))
    .orderBy(desc(reviews.createdAt));

  return NextResponse.json(rows);
}

async function recalcProfileStats(oficioProfileId: number, now: Date) {
  const [stats] = await db
    .select({ avg: avg(reviews.rating), count: count(reviews.id) })
    .from(reviews)
    .where(eq(reviews.oficioProfileId, oficioProfileId));

  await db
    .update(oficioProfiles)
    .set({
      avgRating: Number(stats.avg ?? 0),
      reviewCount: Number(stats.count ?? 0),
      updatedAt: now,
    })
    .where(eq(oficioProfiles.id, oficioProfileId));
}

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;

  const body = await req.json();
  const {
    oficioProfileId,
    rating,
    comment,
    jobDescription,
    timeTaken,
    photos,
    scorePuntualidad,
    scoreCalidad,
    scoreLimpieza,
    guestName,
    verificationEmail,
  } = body;

  if (!oficioProfileId || !rating || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const isGuest = !userId;

  if (isGuest && !guestName?.trim()) {
    return NextResponse.json({ error: "El nombre es requerido" }, { status: 400 });
  }

  if (isGuest && !verificationEmail?.trim()) {
    return NextResponse.json({ error: "Ingresá tu email para confirmar la reseña" }, { status: 400 });
  }

  const now = new Date();

  // Determine status
  let status: "pending_verification" | "pending_moderation" | "published";
  let verificationToken: string | null = null;

  if (isGuest) {
    status = "pending_verification";
    verificationToken = randomUUID();
  } else if (rating <= 2 && !comment?.trim()) {
    status = "pending_moderation";
  } else {
    status = "published";
  }

  const [review] = await db
    .insert(reviews)
    .values({
      oficioProfileId,
      authorId: userId ?? null,
      guestName: isGuest ? (guestName?.trim() || null) : null,
      rating,
      comment: comment ?? null,
      jobDescription: jobDescription ?? null,
      timeTaken: timeTaken ?? null,
      photos: photos ? JSON.stringify(photos) : null,
      scorePuntualidad: scorePuntualidad ?? null,
      scoreCalidad: scoreCalidad ?? null,
      scoreLimpieza: scoreLimpieza ?? null,
      status,
      verificationToken,
      verificationEmail: isGuest ? verificationEmail.trim().toLowerCase() : null,
      createdAt: now,
    })
    .returning();

  // Update profile stats only for immediately published reviews
  if (status === "published") {
    await recalcProfileStats(oficioProfileId, now);
  }

  // Send verification email for guests
  if (isGuest && verificationToken) {
    const [profProfile] = await db
      .select({ userName: user.name })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .where(eq(oficioProfiles.id, oficioProfileId));

    await sendReviewVerificationEmail({
      to: verificationEmail.trim(),
      token: verificationToken,
      profesionalName: profProfile?.userName ?? "el profesional",
      rating,
    }).catch(() => {});

    return NextResponse.json(
      { pending: true, message: "Revisá tu email para confirmar la reseña" },
      { status: 201 }
    );
  }

  return NextResponse.json(review, { status: 201 });
}
