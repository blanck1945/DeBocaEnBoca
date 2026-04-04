import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  userFavoriteProfiles,
  oficioProfiles,
  oficioCategories,
  neighborhoods,
  user,
  favoriteLists,
} from "@/db/schema";
import { eq, and, desc, isNull } from "drizzle-orm";
import { auth } from "@/lib/auth";
import type { SQL } from "drizzle-orm";
import {
  checkRateLimit,
  FAVORITES_MUTATION_LIMIT,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

async function resolveListId(
  userId: string,
  raw: unknown,
): Promise<{ listId: number | null } | { error: string; status: number }> {
  if (raw === undefined || raw === null || raw === "") {
    return { listId: null };
  }
  const lid = typeof raw === "number" ? raw : parseInt(String(raw), 10);
  if (Number.isNaN(lid) || lid < 1) {
    return { error: "listId inválido", status: 400 };
  }
  const [owned] = await db
    .select({ id: favoriteLists.id })
    .from(favoriteLists)
    .where(and(eq(favoriteLists.id, lid), eq(favoriteLists.userId, userId)))
    .limit(1);
  if (!owned) {
    return { error: "Lista no encontrada", status: 404 };
  }
  return { listId: lid };
}

export async function GET(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const listIdParam = new URL(req.url).searchParams.get("listId");
  const filters: SQL[] = [
    eq(userFavoriteProfiles.userId, session.user.id),
    eq(oficioProfiles.status, "approved"),
  ];

  if (listIdParam === "uncategorized") {
    filters.push(isNull(userFavoriteProfiles.listId)!);
  } else if (listIdParam) {
    const lid = parseInt(listIdParam, 10);
    if (!Number.isNaN(lid) && lid > 0) {
      filters.push(eq(userFavoriteProfiles.listId, lid));
    }
  }

  const rows = await db
    .select({
      oficioProfileId: userFavoriteProfiles.oficioProfileId,
      listId: userFavoriteProfiles.listId,
      createdAt: userFavoriteProfiles.createdAt,
      bio: oficioProfiles.bio,
      whatsapp: oficioProfiles.whatsapp,
      phone: oficioProfiles.phone,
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
    .from(userFavoriteProfiles)
    .innerJoin(oficioProfiles, eq(userFavoriteProfiles.oficioProfileId, oficioProfiles.id))
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(and(...filters))
    .orderBy(desc(userFavoriteProfiles.createdAt));

  return NextResponse.json({ favorites: rows });
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `favorites:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const rawId = body.oficioProfileId;
  const oficioProfileId = typeof rawId === "number" ? rawId : parseInt(String(rawId), 10);
  if (Number.isNaN(oficioProfileId) || oficioProfileId < 1) {
    return NextResponse.json({ error: "oficioProfileId inválido" }, { status: 400 });
  }

  const listResolved = await resolveListId(session.user.id, body.listId);
  if ("error" in listResolved) {
    return NextResponse.json({ error: listResolved.error }, { status: listResolved.status });
  }
  const { listId } = listResolved;

  const [prof] = await db
    .select({ id: oficioProfiles.id })
    .from(oficioProfiles)
    .where(and(eq(oficioProfiles.id, oficioProfileId), eq(oficioProfiles.status, "approved")))
    .limit(1);

  if (!prof) {
    return NextResponse.json({ error: "Perfil no encontrado" }, { status: 404 });
  }

  const now = new Date();

  const [exist] = await db
    .select()
    .from(userFavoriteProfiles)
    .where(
      and(
        eq(userFavoriteProfiles.userId, session.user.id),
        eq(userFavoriteProfiles.oficioProfileId, oficioProfileId),
      ),
    )
    .limit(1);

  if (exist) {
    if (body.listId !== undefined) {
      await db
        .update(userFavoriteProfiles)
        .set({ listId })
        .where(
          and(
            eq(userFavoriteProfiles.userId, session.user.id),
            eq(userFavoriteProfiles.oficioProfileId, oficioProfileId),
          ),
        );
    }
    return NextResponse.json({ ok: true, oficioProfileId, listId, updated: true });
  }

  await db.insert(userFavoriteProfiles).values({
    userId: session.user.id,
    oficioProfileId,
    listId,
    createdAt: now,
  });

  return NextResponse.json({ ok: true, oficioProfileId, listId, updated: false });
}

export async function PATCH(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `favorites:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const rawPid = body.oficioProfileId;
  const oficioProfileId = typeof rawPid === "number" ? rawPid : parseInt(String(rawPid), 10);
  if (Number.isNaN(oficioProfileId) || oficioProfileId < 1) {
    return NextResponse.json({ error: "oficioProfileId inválido" }, { status: 400 });
  }

  const listResolved = await resolveListId(session.user.id, body.listId);
  if ("error" in listResolved) {
    return NextResponse.json({ error: listResolved.error }, { status: listResolved.status });
  }

  const [row] = await db
    .update(userFavoriteProfiles)
    .set({ listId: listResolved.listId })
    .where(
      and(
        eq(userFavoriteProfiles.userId, session.user.id),
        eq(userFavoriteProfiles.oficioProfileId, oficioProfileId),
      ),
    )
    .returning();

  if (!row) {
    return NextResponse.json({ error: "Favorito no encontrado" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, oficioProfileId, listId: listResolved.listId });
}

export async function DELETE(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `favorites:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const url = new URL(req.url);
  const rawId = url.searchParams.get("oficioProfileId");
  const oficioProfileId = rawId ? parseInt(rawId, 10) : NaN;
  if (Number.isNaN(oficioProfileId) || oficioProfileId < 1) {
    return NextResponse.json({ error: "oficioProfileId inválido" }, { status: 400 });
  }

  await db
    .delete(userFavoriteProfiles)
    .where(
      and(
        eq(userFavoriteProfiles.userId, session.user.id),
        eq(userFavoriteProfiles.oficioProfileId, oficioProfileId),
      ),
    );

  return NextResponse.json({ ok: true });
}
