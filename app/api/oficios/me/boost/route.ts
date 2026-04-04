import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { oficioProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isProAdvertisingPaymentsEnabled } from "@/lib/feature-flags";
import {
  BOOST_POST_LIMIT,
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

const BOOST_DAYS = 7;

/** Activa visibilidad destacada en búsqueda (MVP sin pasarela; cobro real pendiente). */
export async function POST(req: Request) {
  if (!isProAdvertisingPaymentsEnabled()) {
    return NextResponse.json({ error: "No disponible" }, { status: 404 });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = await checkRateLimit(`boost:${ip}:${userId}`, BOOST_POST_LIMIT.max, BOOST_POST_LIMIT.windowMs);
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const [profile] = await db
    .select({ id: oficioProfiles.id })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, userId));

  if (!profile) return NextResponse.json({ error: "Sin perfil de oficio" }, { status: 400 });

  const now = Date.now();
  const featuredUntil = new Date(now + BOOST_DAYS * 24 * 60 * 60 * 1000);

  await db
    .update(oficioProfiles)
    .set({ featuredUntil, updatedAt: new Date() })
    .where(eq(oficioProfiles.id, profile.id));

  return NextResponse.json({
    ok: true,
    featuredUntil: featuredUntil.toISOString(),
    days: BOOST_DAYS,
  });
}
