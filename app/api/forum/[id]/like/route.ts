import { NextResponse } from "next/server";
import { db } from "@/db";
import { forumPostLikes, forumPosts } from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  FORUM_LIKE_LIMIT,
} from "@/lib/rate-limit";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Iniciá sesión para dar me gusta" }, { status: 401 });
  }

  const ip = getClientIp(_req);
  const rl = await checkRateLimit(
    `forum-like:${ip}:${session.user.id}`,
    FORUM_LIKE_LIMIT.max,
    FORUM_LIKE_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const postId = parseInt((await params).id, 10);
  if (Number.isNaN(postId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const post = await db.query.forumPosts.findFirst({
    where: eq(forumPosts.id, postId),
  });
  if (!post) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const now = new Date();
  const inserted = await db
    .insert(forumPostLikes)
    .values({
      postId,
      userId: session.user.id,
      createdAt: now,
    })
    .onConflictDoNothing({ target: [forumPostLikes.postId, forumPostLikes.userId] })
    .returning({ postId: forumPostLikes.postId });

  if (inserted.length === 0) {
    const [row] = await db
      .select({ likeCount: forumPosts.likeCount })
      .from(forumPosts)
      .where(eq(forumPosts.id, postId));
    return NextResponse.json({
      liked: true,
      likeCount: row?.likeCount ?? post.likeCount,
    });
  }

  await db
    .update(forumPosts)
    .set({ likeCount: sql`${forumPosts.likeCount} + 1` })
    .where(eq(forumPosts.id, postId));

  const [updated] = await db
    .select({ likeCount: forumPosts.likeCount })
    .from(forumPosts)
    .where(eq(forumPosts.id, postId));

  return NextResponse.json({
    liked: true,
    likeCount: updated?.likeCount ?? 0,
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Iniciá sesión" }, { status: 401 });
  }

  const ip = getClientIp(_req);
  const rl = await checkRateLimit(
    `forum-unlike:${ip}:${session.user.id}`,
    FORUM_LIKE_LIMIT.max,
    FORUM_LIKE_LIMIT.windowMs,
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const postId = parseInt((await params).id, 10);
  if (Number.isNaN(postId)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const post = await db.query.forumPosts.findFirst({
    where: eq(forumPosts.id, postId),
  });
  if (!post) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const removed = await db
    .delete(forumPostLikes)
    .where(
      and(eq(forumPostLikes.postId, postId), eq(forumPostLikes.userId, session.user.id)),
    )
    .returning({ postId: forumPostLikes.postId });

  if (removed.length === 0) {
    const [row] = await db
      .select({ likeCount: forumPosts.likeCount })
      .from(forumPosts)
      .where(eq(forumPosts.id, postId));
    return NextResponse.json({
      liked: false,
      likeCount: row?.likeCount ?? post.likeCount,
    });
  }

  await db
    .update(forumPosts)
    .set({
      likeCount: sql`MAX(0, ${forumPosts.likeCount} - 1)`,
    })
    .where(eq(forumPosts.id, postId));

  const [updated] = await db
    .select({ likeCount: forumPosts.likeCount })
    .from(forumPosts)
    .where(eq(forumPosts.id, postId));

  return NextResponse.json({
    liked: false,
    likeCount: updated?.likeCount ?? 0,
  });
}
