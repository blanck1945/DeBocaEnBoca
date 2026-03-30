import { NextResponse } from "next/server";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const profiles = await db
    .select({
      id: oficioProfiles.id,
      userName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
      avgRating: oficioProfiles.avgRating,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.status, "approved"))
    .orderBy(user.name);

  return NextResponse.json(profiles);
}
