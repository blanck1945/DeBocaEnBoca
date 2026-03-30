import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods } from "@/db/schema";
import { eq } from "drizzle-orm";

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
    })
    .from(oficioProfiles)
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.userId, userId));

  return NextResponse.json({ profile: profile ?? null });
}

export async function PUT(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const body = await req.json();
  const { bio, phone, whatsapp, instagram, yearsExperience, neighborhoodId, address, provincia, localidad } = body;

  const [updated] = await db
    .update(oficioProfiles)
    .set({
      bio: bio ?? null,
      phone: phone ?? null,
      whatsapp: whatsapp ?? null,
      instagram: instagram ?? null,
      yearsExperience: yearsExperience ? parseInt(yearsExperience) : null,
      neighborhoodId: neighborhoodId ?? null,
      address: address ?? null,
      provincia: provincia ?? null,
      localidad: localidad ?? null,
      updatedAt: new Date(),
    })
    .where(eq(oficioProfiles.userId, userId))
    .returning();

  if (!updated) return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });
  return NextResponse.json(updated);
}
