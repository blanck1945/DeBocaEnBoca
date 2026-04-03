import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { oficioProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Una sola lectura de sesión + perfil por request (layout + páginas hijas deduplican vía cache).
 */
export const getDashboardContext = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const [profile] = await db
    .select({
      id: oficioProfiles.id,
      status: oficioProfiles.status,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
    })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, session.user.id));

  return {
    session,
    profile: profile ?? null,
  };
});
