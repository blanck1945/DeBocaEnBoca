import { NextResponse } from "next/server";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";

/** Datos para pantalla comparar (misma selección que `app/buscar/comparar/page.tsx`). */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("ids");
  const profileIds =
    raw
      ?.split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n > 0)
      .filter((n, i, a) => a.indexOf(n) === i)
      .slice(0, 3) ?? [];

  if (profileIds.length < 2) {
    return NextResponse.json({ error: "Se requieren al menos 2 ids" }, { status: 400 });
  }

  const rows = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      phone: oficioProfiles.phone,
      whatsapp: oficioProfiles.whatsapp,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      userName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
      languages: oficioProfiles.languages,
      priceBand: oficioProfiles.priceBand,
      acceptsUrgent: oficioProfiles.acceptsUrgent,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(and(inArray(oficioProfiles.id, profileIds), eq(oficioProfiles.status, "approved")));

  if (rows.length < 2) {
    return NextResponse.json({ error: "Perfiles no encontrados" }, { status: 404 });
  }

  const order = new Map(profileIds.map((id, i) => [id, i]));
  const sorted = [...rows].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

  return NextResponse.json({ profiles: sorted });
}
