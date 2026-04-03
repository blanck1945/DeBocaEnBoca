import { NextResponse } from "next/server";
import { db } from "@/db";
import { userNotificationPreferences } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const DEFAULTS = {
  emailOnProfessionalReply: true,
  emailOnDigest: false,
  emailMarketing: false,
};

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [row] = await db
    .select()
    .from(userNotificationPreferences)
    .where(eq(userNotificationPreferences.userId, session.user.id))
    .limit(1);

  if (!row) {
    return NextResponse.json({ ...DEFAULTS, userId: session.user.id });
  }

  return NextResponse.json({
    emailOnProfessionalReply: row.emailOnProfessionalReply,
    emailOnDigest: row.emailOnDigest,
    emailMarketing: row.emailMarketing,
    userId: row.userId,
    updatedAt: row.updatedAt,
  });
}

export async function PATCH(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const now = new Date();

  const emailOnProfessionalReply =
    typeof body.emailOnProfessionalReply === "boolean" ? body.emailOnProfessionalReply : undefined;
  const emailOnDigest = typeof body.emailOnDigest === "boolean" ? body.emailOnDigest : undefined;
  const emailMarketing = typeof body.emailMarketing === "boolean" ? body.emailMarketing : undefined;

  const [existing] = await db
    .select({
      userId: userNotificationPreferences.userId,
      emailOnProfessionalReply: userNotificationPreferences.emailOnProfessionalReply,
      emailOnDigest: userNotificationPreferences.emailOnDigest,
      emailMarketing: userNotificationPreferences.emailMarketing,
    })
    .from(userNotificationPreferences)
    .where(eq(userNotificationPreferences.userId, session.user.id))
    .limit(1);

  const merged = {
    emailOnProfessionalReply:
      emailOnProfessionalReply ?? existing?.emailOnProfessionalReply ?? DEFAULTS.emailOnProfessionalReply,
    emailOnDigest: emailOnDigest ?? existing?.emailOnDigest ?? DEFAULTS.emailOnDigest,
    emailMarketing: emailMarketing ?? existing?.emailMarketing ?? DEFAULTS.emailMarketing,
  };

  if (existing) {
    await db
      .update(userNotificationPreferences)
      .set({ ...merged, updatedAt: now })
      .where(eq(userNotificationPreferences.userId, session.user.id));
  } else {
    await db.insert(userNotificationPreferences).values({
      userId: session.user.id,
      ...merged,
      updatedAt: now,
    });
  }

  return NextResponse.json({ ...merged, userId: session.user.id, updatedAt: now });
}
