import { NextResponse } from "next/server";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { and, asc, eq, like, or } from "drizzle-orm";

const MAX_SEARCH = 200;
const MAX_LIST = 500;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const qTrim = searchParams.get("q")?.trim() ?? "";
  const limitRaw = searchParams.get("limit");
  let parsedLimit: number | null = null;
  if (limitRaw !== null && limitRaw !== "") {
    const n = parseInt(limitRaw, 10);
    if (Number.isFinite(n) && n > 0) parsedLimit = Math.min(n, MAX_LIST);
  }

  const conditions = [eq(oficioProfiles.status, "approved")];

  if (qTrim) {
    const term = `%${qTrim}%`;
    conditions.push(
      or(
        like(user.name, term),
        like(oficioCategories.name, term),
        like(neighborhoods.name, term),
      )!,
    );
  }

  const base = db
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
    .where(and(...conditions))
    .orderBy(asc(user.name));

  const profiles = qTrim
    ? await base.limit(MAX_SEARCH)
    : parsedLimit !== null
      ? await base.limit(parsedLimit)
      : await base;

  return NextResponse.json(profiles);
}
