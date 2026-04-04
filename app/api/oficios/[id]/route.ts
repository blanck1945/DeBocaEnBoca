import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  oficioProfiles,
  oficioCategories,
  neighborhoods,
  user,
  userFavoriteProfiles,
} from "@/db/schema";
import { and, count, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";

/** Ficha pública de oficio (JSON para app móvil / clientes). Solo perfiles aprobados. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const rawId = (await params).id;
  const profileId = parseInt(rawId, 10);
  if (Number.isNaN(profileId) || profileId < 1) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);

  const [[profile], [favoriteAgg]] = await Promise.all([
    db
      .select({
        id: oficioProfiles.id,
        bio: oficioProfiles.bio,
        phone: oficioProfiles.phone,
        whatsapp: oficioProfiles.whatsapp,
        instagram: oficioProfiles.instagram,
        yearsExperience: oficioProfiles.yearsExperience,
        avgRating: oficioProfiles.avgRating,
        reviewCount: oficioProfiles.reviewCount,
        contactLinkClicks: oficioProfiles.contactLinkClicks,
        createdAt: oficioProfiles.createdAt,
        userName: user.name,
        userImage: user.image,
        categoryName: oficioCategories.name,
        categorySlug: oficioCategories.slug,
        categoryIcon: oficioCategories.icon,
        neighborhoodName: neighborhoods.name,
        address: oficioProfiles.address,
        provincia: oficioProfiles.provincia,
        localidad: oficioProfiles.localidad,
        languages: oficioProfiles.languages,
        priceBand: oficioProfiles.priceBand,
        acceptsUrgent: oficioProfiles.acceptsUrgent,
        userId: oficioProfiles.userId,
      })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
      .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
      .where(and(eq(oficioProfiles.id, profileId), eq(oficioProfiles.status, "approved"))),
    db
      .select({ favoriteCount: count() })
      .from(userFavoriteProfiles)
      .where(eq(userFavoriteProfiles.oficioProfileId, profileId)),
  ]);

  if (!profile) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  const favoriteCount = Number(favoriteAgg?.favoriteCount ?? 0);

  let isFavorite = false;
  const uid = session?.user?.id;
  const isOwner = !!(uid && profile.userId && uid === profile.userId);
  if (uid && !isOwner) {
    const [fav] = await db
      .select({ oficioProfileId: userFavoriteProfiles.oficioProfileId })
      .from(userFavoriteProfiles)
      .where(
        and(eq(userFavoriteProfiles.userId, uid), eq(userFavoriteProfiles.oficioProfileId, profileId)),
      )
      .limit(1);
    isFavorite = !!fav;
  }

  const { userId: _userId, ...rest } = profile;

  return NextResponse.json({
    profile: {
      ...rest,
      favoriteCount,
      isFavorite,
    },
  });
}
