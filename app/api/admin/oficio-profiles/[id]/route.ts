import { NextResponse } from "next/server";
import { db } from "@/db";
import { oficioProfiles, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminApi } from "@/lib/admin-auth";
import { sendProfileApprovedEmail, sendProfileRejectedEmail } from "@/lib/email";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const authResult = await requireAdminApi();
  if (!authResult.ok) return authResult.response;

  const { id } = await params;
  const profileId = parseInt(id, 10);
  if (Number.isNaN(profileId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const status = typeof body === "object" && body !== null && "status" in body ? (body as { status: unknown }).status : undefined;
  if (status !== "approved" && status !== "rejected") {
    return NextResponse.json({ error: "Se requiere status: approved | rejected" }, { status: 400 });
  }

  const [owner] = await db
    .select({
      email: user.email,
      name: user.name,
    })
    .from(oficioProfiles)
    .innerJoin(user, eq(oficioProfiles.userId, user.id))
    .where(eq(oficioProfiles.id, profileId))
    .limit(1);

  const decidedAt = new Date();
  const updated = await db
    .update(oficioProfiles)
    .set({
      status,
      updatedAt: decidedAt,
      moderationDecidedByUserId: authResult.adminUser.id,
      moderationDecidedAt: decidedAt,
    })
    .where(eq(oficioProfiles.id, profileId))
    .returning({
      id: oficioProfiles.id,
      status: oficioProfiles.status,
      moderationDecidedAt: oficioProfiles.moderationDecidedAt,
    });

  if (!updated.length) {
    return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });
  }

  const displayName = owner?.name?.trim() || "Hola";
  const emailTo = owner?.email?.trim();
  if (emailTo) {
    if (status === "approved") {
      void sendProfileApprovedEmail({ to: emailTo, displayName }).catch(() => {});
    } else {
      void sendProfileRejectedEmail({ to: emailTo, displayName }).catch(() => {});
    }
  }

  return NextResponse.json({
    ok: true,
    status: updated[0].status,
    moderationDecidedAt: updated[0].moderationDecidedAt?.toISOString?.() ?? null,
  });
}
