import { db } from "@/db";
import { reviews, oficioProfiles } from "@/db/schema";
import { and, avg, count, eq } from "drizzle-orm";

/** Promedio y cantidad solo de reseñas publicadas (visibles en el perfil). */
export async function recalcProfileStatsForPublished(oficioProfileId: number, now: Date) {
  const [stats] = await db
    .select({ avg: avg(reviews.rating), count: count(reviews.id) })
    .from(reviews)
    .where(and(eq(reviews.oficioProfileId, oficioProfileId), eq(reviews.status, "published")));

  await db
    .update(oficioProfiles)
    .set({
      avgRating: Number(stats.avg ?? 0),
      reviewCount: Number(stats.count ?? 0),
      updatedAt: now,
    })
    .where(eq(oficioProfiles.id, oficioProfileId));
}
