import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user, reviews } from "@/db/schema";
import { eq, and, like, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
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

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const body = await req.json();
  const { categoryIds, otroOficio, neighborhoodId, bio, phone, whatsapp, instagram, yearsExperience, address, provincia, localidad } = body;

  if (!categoryIds?.length && !otroOficio) {
    return NextResponse.json({ error: "Seleccioná al menos un oficio" }, { status: 400 });
  }

  const primaryCategoryId = categoryIds?.find((id: number) => id !== -1) ?? null;

  const now = new Date();
  const [profile] = await db
    .insert(oficioProfiles)
    .values({
      userId,
      categoryId: primaryCategoryId,
      neighborhoodId: neighborhoodId ?? null,
      address: address ?? null,
      provincia: provincia ?? null,
      localidad: localidad ?? null,
      bio: bio ?? null,
      phone: phone ?? null,
      whatsapp: whatsapp ?? null,
      instagram: instagram ?? null,
      yearsExperience: yearsExperience ?? null,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json(profile, { status: 201 });
}
