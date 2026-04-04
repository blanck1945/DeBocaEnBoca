import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { db } from "@/db";
import { forumPostFavorites, forumPosts, user } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import {
  checkRateLimit,
  FAVORITES_MUTATION_LIMIT,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const rows = await db
    .select({
      postId: forumPostFavorites.postId,
      favoritedAt: forumPostFavorites.createdAt,
      title: forumPosts.title,
      body: forumPosts.body,
      bodyFormat: forumPosts.bodyFormat,
      commentCount: forumPosts.commentCount,
      likeCount: forumPosts.likeCount,
      createdAt: forumPosts.createdAt,
      authorName: user.name,
      guestAuthorName: forumPosts.guestAuthorName,
    })
    .from(forumPostFavorites)
    .innerJoin(forumPosts, eq(forumPostFavorites.postId, forumPosts.id))
    .leftJoin(user, eq(forumPosts.authorId, user.id))
    .where(eq(forumPostFavorites.userId, session.user.id))
    .orderBy(desc(forumPostFavorites.createdAt));

  return NextResponse.json({ favorites: rows });
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `forum-favorites:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json().catch(() => ({}));
  const rawId = body.postId;
  const postId = typeof rawId === "number" ? rawId : parseInt(String(rawId), 10);
  if (Number.isNaN(postId) || postId < 1) {
    return NextResponse.json({ error: "postId inválido" }, { status: 400 });
  }

  const post = await db.query.forumPosts.findFirst({
    where: eq(forumPosts.id, postId),
  });
  if (!post) {
    return NextResponse.json({ error: "Post no encontrado" }, { status: 404 });
  }

  const now = new Date();
  const inserted = await db
    .insert(forumPostFavorites)
    .values({
      postId,
      userId: session.user.id,
      createdAt: now,
    })
    .onConflictDoNothing({ target: [forumPostFavorites.postId, forumPostFavorites.userId] })
    .returning({ postId: forumPostFavorites.postId });

  if (inserted.length === 0) {
    return NextResponse.json({ ok: true, postId, favorited: true, updated: true });
  }

  return NextResponse.json({ ok: true, postId, favorited: true, updated: false });
}

export async function DELETE(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `forum-favorites-del:${ip}:${session.user.id}`,
    FAVORITES_MUTATION_LIMIT.max,
    FAVORITES_MUTATION_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const url = new URL(req.url);
  const rawId = url.searchParams.get("postId");
  const postId = rawId ? parseInt(rawId, 10) : NaN;
  if (Number.isNaN(postId) || postId < 1) {
    return NextResponse.json({ error: "postId inválido" }, { status: 400 });
  }

  await db
    .delete(forumPostFavorites)
    .where(
      and(eq(forumPostFavorites.userId, session.user.id), eq(forumPostFavorites.postId, postId)),
    );

  return NextResponse.json({ ok: true, postId, favorited: false });
}
