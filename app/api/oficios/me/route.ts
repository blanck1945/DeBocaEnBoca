import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, reviews, reviewMediationCases } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { resolveWorkCoordinates } from "@/lib/profile-work-coords";
import {
  isJobDocumentsEnabled,
  isProAdvertisingPaymentsEnabled,
  isReviewMediationEnabled,
  isWhatsAppBookingAgendaEnabled,
} from "@/lib/feature-flags";

const COORDS_ERROR =
  "Necesitamos ubicar tu zona de trabajo: elegí un barrio o completá dirección y localidad para búsqueda por distancia y mapa.";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const [profile] = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      phone: oficioProfiles.phone,
      whatsapp: oficioProfiles.whatsapp,
      instagram: oficioProfiles.instagram,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      status: oficioProfiles.status,
      categoryId: oficioProfiles.categoryId,
      neighborhoodId: oficioProfiles.neighborhoodId,
      address: oficioProfiles.address,
      provincia: oficioProfiles.provincia,
      localidad: oficioProfiles.localidad,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
      priceBand: oficioProfiles.priceBand,
      languages: oficioProfiles.languages,
      acceptsUrgent: oficioProfiles.acceptsUrgent,
      workLatitude: oficioProfiles.workLatitude,
      workLongitude: oficioProfiles.workLongitude,
      geocodedAt: oficioProfiles.geocodedAt,
      geocodeSource: oficioProfiles.geocodeSource,
      featuredUntil: oficioProfiles.featuredUntil,
    })
    .from(oficioProfiles)
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.userId, userId));

  const features = {
    proAdvertising: isProAdvertisingPaymentsEnabled(),
    reviewMediation: isReviewMediationEnabled(),
    whatsAppBookingAgenda: isWhatsAppBookingAgendaEnabled(),
    jobDocuments: isJobDocumentsEnabled(),
  };

  let openMediationReviewIds: number[] = [];
  if (profile && isReviewMediationEnabled()) {
    const openRows = await db
      .select({ reviewId: reviewMediationCases.reviewId })
      .from(reviewMediationCases)
      .innerJoin(reviews, eq(reviewMediationCases.reviewId, reviews.id))
      .where(
        and(
          eq(reviews.oficioProfileId, profile.id),
          inArray(reviewMediationCases.status, ["open", "awaiting_admin"]),
        ),
      );
    openMediationReviewIds = openRows.map((r) => r.reviewId);
  }

  const profileOut =
    profile == null
      ? null
      : {
          ...profile,
          featuredUntil:
            profile.featuredUntil instanceof Date
              ? profile.featuredUntil.toISOString()
              : profile.featuredUntil != null
                ? new Date(profile.featuredUntil).toISOString()
                : null,
        };

  return NextResponse.json({
    profile: profileOut,
    features,
    openMediationReviewIds,
  });
}

export async function PUT(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const {
    bio,
    phone,
    whatsapp,
    instagram,
    yearsExperience,
    neighborhoodId,
    address,
    provincia,
    localidad,
    priceBand,
    languages,
    acceptsUrgent,
  } = body;

  const [existing] = await db.select().from(oficioProfiles).where(eq(oficioProfiles.userId, userId)).limit(1);
  if (!existing) return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });

  let priceBandVal: "low" | "mid" | "high" | "unspecified" | null | undefined;
  if (priceBand !== undefined) {
    if (priceBand === null || priceBand === "") priceBandVal = null;
    else if (["low", "mid", "high", "unspecified"].includes(String(priceBand))) {
      priceBandVal = priceBand as "low" | "mid" | "high" | "unspecified";
    }
  }

  const nextNeighborhoodId =
    neighborhoodId !== undefined
      ? neighborhoodId === null || neighborhoodId === ""
        ? null
        : parseInt(String(neighborhoodId), 10)
      : existing.neighborhoodId;

  const nextAddress = address !== undefined ? address : existing.address;
  const nextLocalidad = localidad !== undefined ? localidad : existing.localidad;
  const nextProvincia = provincia !== undefined ? provincia : existing.provincia;

  const locChanged =
    (address !== undefined && (existing.address ?? "") !== (nextAddress ?? "")) ||
    (localidad !== undefined && (existing.localidad ?? "") !== (nextLocalidad ?? "")) ||
    (provincia !== undefined && (existing.provincia ?? null) !== (nextProvincia ?? null)) ||
    (neighborhoodId !== undefined && existing.neighborhoodId !== nextNeighborhoodId);

  const prov = nextProvincia === "caba" || nextProvincia === "pba" ? nextProvincia : null;

  const addrOk = String(nextAddress ?? "").trim();
  const locOk = String(nextLocalidad ?? "").trim();
  if (!addrOk || !locOk || !prov) {
    return NextResponse.json(
      {
        error:
          "Completá dirección, localidad y provincia (CABA o PBA) de tu zona de trabajo.",
        code: "LOCATION_INCOMPLETE",
      },
      { status: 400 },
    );
  }

  const mustResolveCoords =
    locChanged || existing.workLatitude == null || existing.workLongitude == null;

  let workLatitude = existing.workLatitude;
  let workLongitude = existing.workLongitude;
  let geocodedAt = existing.geocodedAt;
  let geocodeSource = existing.geocodeSource;

  if (mustResolveCoords) {
    const resolved = await resolveWorkCoordinates({
      neighborhoodId: nextNeighborhoodId,
      address: nextAddress ?? null,
      localidad: nextLocalidad ?? null,
      provincia: prov,
    });
    if (resolved) {
      workLatitude = resolved.workLatitude;
      workLongitude = resolved.workLongitude;
      geocodedAt = resolved.geocodedAt;
      geocodeSource = resolved.geocodeSource;
    } else {
      workLatitude = null;
      workLongitude = null;
      geocodedAt = null;
      geocodeSource = null;
    }
  }

  if (workLatitude == null || workLongitude == null) {
    return NextResponse.json({ error: COORDS_ERROR, code: "COORDS_REQUIRED" }, { status: 400 });
  }

  const [updated] = await db
    .update(oficioProfiles)
    .set({
      bio: bio ?? null,
      phone: phone ?? null,
      whatsapp: whatsapp ?? null,
      instagram: instagram ?? null,
      yearsExperience: yearsExperience ? parseInt(String(yearsExperience), 10) : null,
      neighborhoodId: neighborhoodId !== undefined ? nextNeighborhoodId : existing.neighborhoodId,
      address: address !== undefined ? address ?? null : existing.address,
      provincia: provincia !== undefined ? provincia ?? null : existing.provincia,
      localidad: localidad !== undefined ? localidad ?? null : existing.localidad,
      workLatitude,
      workLongitude,
      geocodedAt,
      geocodeSource,
      ...(priceBandVal !== undefined ? { priceBand: priceBandVal } : {}),
      ...(languages !== undefined
        ? { languages: typeof languages === "string" ? languages.trim() || null : null }
        : {}),
      ...(acceptsUrgent !== undefined
        ? { acceptsUrgent: acceptsUrgent === true || acceptsUrgent === "true" }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(oficioProfiles.userId, userId))
    .returning();

  if (!updated) return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });
  return NextResponse.json(updated);
}
