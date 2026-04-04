import { NextResponse } from "next/server";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user, reviews } from "@/db/schema";
import { eq, and, like, or, asc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { resolveWorkCoordinates } from "@/lib/profile-work-coords";
import {
  checkRateLimit,
  getClientIp,
  OFICIO_POST_LIMIT,
  rateLimitResponse,
} from "@/lib/rate-limit";

const COORDS_ERROR =
  "Necesitamos ubicar tu zona de trabajo: elegí un barrio o completá dirección y localidad.";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const categoria = searchParams.get("categoria");
  const barrio = searchParams.get("barrio");
  const q = searchParams.get("q");

  const conditions = [eq(oficioProfiles.status, "approved")];

  if (categoria) {
    const cat = await db.query.oficioCategories.findFirst({
      where: eq(oficioCategories.slug, categoria),
    });
    if (cat) conditions.push(eq(oficioProfiles.categoryId, cat.id));
  }

  if (barrio) {
    const nb = await db.query.neighborhoods.findFirst({
      where: eq(neighborhoods.slug, barrio),
    });
    if (nb) conditions.push(eq(oficioProfiles.neighborhoodId, nb.id));
  }

  const qTrim = q?.trim();
  if (qTrim) {
    const term = `%${qTrim}%`;
    conditions.push(
      or(
        like(user.name, term),
        like(oficioProfiles.bio, term),
        like(oficioCategories.name, term),
      )!,
    );
  }

  const results = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      phone: oficioProfiles.phone,
      whatsapp: oficioProfiles.whatsapp,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      userName: user.name,
      userImage: user.image,
      categoryName: oficioCategories.name,
      categorySlug: oficioCategories.slug,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(and(...conditions));

  return NextResponse.json(results);
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `oficio-post:${ip}:${userId}`,
    OFICIO_POST_LIMIT.max,
    OFICIO_POST_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json();
  const { categoryIds, otroOficio, neighborhoodId, bio, phone, whatsapp, instagram, yearsExperience, address, provincia, localidad } = body;

  if (!categoryIds?.length && !otroOficio) {
    return NextResponse.json({ error: "Seleccioná al menos un oficio" }, { status: 400 });
  }

  let primaryCategoryId = categoryIds?.find((id: number) => id !== -1) ?? null;
  if (primaryCategoryId == null || Number.isNaN(primaryCategoryId)) {
    const [fc] = await db
      .select({ id: oficioCategories.id })
      .from(oficioCategories)
      .orderBy(asc(oficioCategories.id))
      .limit(1);
    primaryCategoryId = fc?.id ?? null;
    if (primaryCategoryId == null) {
      return NextResponse.json({ error: "No hay categorías en el sistema" }, { status: 500 });
    }
  }

  const parsedNb =
    neighborhoodId != null && neighborhoodId !== "" ? parseInt(String(neighborhoodId), 10) : NaN;
  const nbId = Number.isFinite(parsedNb) ? parsedNb : null;
  const prov = provincia === "caba" || provincia === "pba" ? provincia : null;

  const addrTrim = String(address ?? "").trim();
  const locTrim = String(localidad ?? "").trim();
  if (!addrTrim) {
    return NextResponse.json(
      { error: "La dirección de la zona de trabajo es obligatoria (CABA o PBA)." },
      { status: 400 },
    );
  }
  if (!locTrim) {
    return NextResponse.json({ error: "La localidad es obligatoria." }, { status: 400 });
  }
  if (!prov) {
    return NextResponse.json({ error: "Elegí CABA o Provincia de Buenos Aires." }, { status: 400 });
  }

  const coords = await resolveWorkCoordinates({
    neighborhoodId: nbId,
    address: address ?? null,
    localidad: localidad ?? null,
    provincia: prov,
  });
  if (!coords) {
    return NextResponse.json({ error: COORDS_ERROR, code: "COORDS_REQUIRED" }, { status: 400 });
  }

  const now = new Date();
  const [profile] = await db
    .insert(oficioProfiles)
    .values({
      userId,
      categoryId: primaryCategoryId!,
      neighborhoodId: nbId,
      address: addrTrim,
      provincia: prov,
      localidad: locTrim,
      bio: bio ?? null,
      phone: phone ?? null,
      whatsapp: whatsapp ?? null,
      instagram: instagram ?? null,
      yearsExperience: yearsExperience ?? null,
      status: "pending",
      workLatitude: coords.workLatitude,
      workLongitude: coords.workLongitude,
      geocodedAt: coords.geocodedAt,
      geocodeSource: coords.geocodeSource,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json(profile, { status: 201 });
}
