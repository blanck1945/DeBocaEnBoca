import { db } from "@/db";
import {
  oficioProfiles,
  oficioCategories,
  neighborhoods,
  user,
} from "@/db/schema";
import { eq, and, like, or, gte, lte, desc, inArray, isNotNull, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { haversineKm } from "@/lib/haversine";
import type { BuscarSearchParams } from "@/lib/buscar-params";
import { selectedNeighborhoodSlugs } from "@/lib/buscar-params";

export type { BuscarSearchParams, BuscarPerPage } from "@/lib/buscar-params";
export {
  BUSCAR_PER_PAGE_OPTIONS,
  parseBuscarPerPage,
  parseBuscarPagination,
  selectedNeighborhoodSlugs,
  buscarParamsRecord,
} from "@/lib/buscar-params";

function mergeBarrioSlugs(p: BuscarSearchParams): string[] {
  return selectedNeighborhoodSlugs(p);
}

export async function queryBuscarResults(params: BuscarSearchParams) {
  const conditions: SQL[] = [eq(oficioProfiles.status, "approved")];

  const categorySlugs = params.categorias?.split(",").filter(Boolean) ?? [];

  if (categorySlugs.length === 1) {
    const cat = await db.query.oficioCategories.findFirst({
      where: eq(oficioCategories.slug, categorySlugs[0]),
    });
    if (cat) conditions.push(eq(oficioProfiles.categoryId, cat.id));
  } else if (categorySlugs.length > 1) {
    const cats = await db
      .select({ id: oficioCategories.id })
      .from(oficioCategories)
      .where(inArray(oficioCategories.slug, categorySlugs));
    const ids = cats.map((c) => c.id);
    if (ids.length) conditions.push(inArray(oficioProfiles.categoryId, ids));
  }

  const barrioSlugs = mergeBarrioSlugs(params);
  if (barrioSlugs.length === 1) {
    const nb = await db.query.neighborhoods.findFirst({
      where: eq(neighborhoods.slug, barrioSlugs[0]),
    });
    if (nb) conditions.push(eq(oficioProfiles.neighborhoodId, nb.id));
  } else if (barrioSlugs.length > 1) {
    const nbs = await db
      .select({ id: neighborhoods.id })
      .from(neighborhoods)
      .where(inArray(neighborhoods.slug, barrioSlugs));
    const ids = nbs.map((n) => n.id);
    if (ids.length) conditions.push(inArray(oficioProfiles.neighborhoodId, ids));
  }

  if (params.jurisd === "caba" || params.jurisd === "pba") {
    conditions.push(
      or(eq(oficioProfiles.provincia, params.jurisd), eq(neighborhoods.jurisdiction, params.jurisd))!,
    );
  }

  const qFilter = params.q
    ? or(like(user.name, `%${params.q}%`), like(oficioProfiles.bio, `%${params.q}%`))
    : undefined;

  if (params.minRating) {
    const min = parseFloat(params.minRating);
    if (!isNaN(min)) {
      conditions.push(gte(oficioProfiles.avgRating, min));
    }
  }

  if (params.minYears) {
    const n = parseInt(params.minYears, 10);
    if (!isNaN(n) && n >= 0) {
      conditions.push(and(isNotNull(oficioProfiles.yearsExperience), gte(oficioProfiles.yearsExperience, n))!);
    }
  }

  if (params.maxYears) {
    const n = parseInt(params.maxYears, 10);
    if (!isNaN(n) && n >= 0) {
      conditions.push(and(isNotNull(oficioProfiles.yearsExperience), lte(oficioProfiles.yearsExperience, n))!);
    }
  }

  if (params.priceBand === "low" || params.priceBand === "mid" || params.priceBand === "high") {
    conditions.push(eq(oficioProfiles.priceBand, params.priceBand));
  }

  if (params.lang?.trim()) {
    const term = `%${params.lang.trim().toLowerCase()}%`;
    conditions.push(like(oficioProfiles.languages, term));
  }

  if (params.urgent === "1" || params.urgent === "true") {
    conditions.push(eq(oficioProfiles.acceptsUrgent, true));
  }

  const sort = params.sort ?? "rating";
  const now = new Date();
  const featuredBoost = sql`(CASE WHEN ${oficioProfiles.featuredUntil} IS NOT NULL AND ${oficioProfiles.featuredUntil} > ${now} THEN 1 ELSE 0 END)`;
  const orderBy =
    sort === "reviews"
      ? [desc(featuredBoost), desc(oficioProfiles.reviewCount), desc(oficioProfiles.avgRating)]
      : sort === "newest"
        ? [desc(featuredBoost), desc(oficioProfiles.createdAt)]
        : [desc(featuredBoost), desc(oficioProfiles.avgRating), desc(oficioProfiles.reviewCount)];

  const baseWhere = qFilter ? and(...conditions, qFilter) : and(...conditions);

  const rows = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      whatsapp: oficioProfiles.whatsapp,
      featuredUntil: oficioProfiles.featuredUntil,
      phone: oficioProfiles.phone,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      createdAt: oficioProfiles.createdAt,
      priceBand: oficioProfiles.priceBand,
      languages: oficioProfiles.languages,
      acceptsUrgent: oficioProfiles.acceptsUrgent,
      workLatitude: oficioProfiles.workLatitude,
      workLongitude: oficioProfiles.workLongitude,
      userName: user.name,
      userImage: user.image,
      categoryName: oficioCategories.name,
      categorySlug: oficioCategories.slug,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
      neighborhoodSlug: neighborhoods.slug,
      neighborhoodJurisdiction: neighborhoods.jurisdiction,
      nbLat: neighborhoods.latitude,
      nbLng: neighborhoods.longitude,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(baseWhere)
    .orderBy(...orderBy);

  const nearLat = parseFloat(params.nearLat ?? "");
  const nearLng = parseFloat(params.nearLng ?? "");
  const MAX_NEAR_RADIUS_KM = 200;
  const rawRadius = parseFloat(params.radiusKm ?? "5");
  let radiusKm = NaN;
  if (!Number.isNaN(rawRadius) && rawRadius > 0) {
    radiusKm = Math.min(MAX_NEAR_RADIUS_KM, Math.max(0.5, rawRadius));
  }
  if (
    !Number.isNaN(nearLat) &&
    !Number.isNaN(nearLng) &&
    nearLat >= -90 &&
    nearLat <= 90 &&
    nearLng >= -180 &&
    nearLng <= 180 &&
    !Number.isNaN(radiusKm) &&
    radiusKm > 0
  ) {
    const filtered = rows.filter((r) => {
      const plat = r.workLatitude ?? r.nbLat;
      const plng = r.workLongitude ?? r.nbLng;
      if (plat == null || plng == null) return false;
      return haversineKm(nearLat, nearLng, plat, plng) <= radiusKm;
    });
    const withDist = filtered.map((r) => {
      const plat = r.workLatitude ?? r.nbLat;
      const plng = r.workLongitude ?? r.nbLng;
      const d = haversineKm(nearLat, nearLng, plat!, plng!);
      return { ...r, distanceKm: Math.round(d * 10) / 10 };
    });
    withDist.sort((a, b) => a.distanceKm - b.distanceKm);
    return withDist;
  }

  return rows;
}
