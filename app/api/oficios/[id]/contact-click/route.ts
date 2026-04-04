import { NextResponse } from "next/server";
import { db } from "@/db";
import { oficioProfiles } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import {
  checkRateLimit,
  CONTACT_LINK_CLICK_LIMIT,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `contact-click:${ip}`,
    CONTACT_LINK_CLICK_LIMIT.max,
    CONTACT_LINK_CLICK_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const rawId = (await params).id;
  const profileId = parseInt(rawId, 10);
  if (Number.isNaN(profileId) || profileId < 1) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const now = new Date();
  const updated = await db
    .update(oficioProfiles)
    .set({
      contactLinkClicks: sql`${oficioProfiles.contactLinkClicks} + 1`,
      updatedAt: now,
    })
    .where(and(eq(oficioProfiles.id, profileId), eq(oficioProfiles.status, "approved")))
    .returning({ id: oficioProfiles.id });

  if (updated.length === 0) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
