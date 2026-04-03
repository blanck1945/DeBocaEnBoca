import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews, oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      jobDescription: reviews.jobDescription,
      createdAt: reviews.createdAt,
      profileId: oficioProfiles.id,
      professionalName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(reviews)
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(reviews.authorId, session.user.id))
    .orderBy(desc(reviews.createdAt));

  return NextResponse.json(rows);
}
