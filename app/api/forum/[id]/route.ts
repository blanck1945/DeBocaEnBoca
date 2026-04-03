import { NextResponse } from "next/server";
import { db } from "@/db";
import { forumPosts, forumComments, user } from "@/db/schema";
import { eq, asc, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  FORUM_COMMENT_LIMIT,
} from "@/lib/rate-limit";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const postId = parseInt(id);

  const post = await db.query.forumPosts.findFirst({
    where: eq(forumPosts.id, postId),
  });
  if (!post) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  const comments = await db
    .select({
      id: forumComments.id,
      body: forumComments.body,
      createdAt: forumComments.createdAt,
      authorName: sql<string | null>`coalesce(${user.name}, ${forumComments.guestAuthorName})`,
      authorImage: user.image,
    })
    .from(forumComments)
    .leftJoin(user, eq(forumComments.authorId, user.id))
    .where(eq(forumComments.postId, postId))
    .orderBy(asc(forumComments.createdAt));

  return NextResponse.json({ post, comments });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;

  const ip = getClientIp(req);
  const rl = checkRateLimit(
    `forum-comment:${ip}:${userId ?? "anon"}`,
    FORUM_COMMENT_LIMIT.max,
    FORUM_COMMENT_LIMIT.windowMs
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id } = await params;
  const postId = parseInt(id);
  const body = await req.json();
  const { content, guestAuthorName } = body;

  if (!content?.trim()) {
    return NextResponse.json({ error: "El comentario no puede estar vacío" }, { status: 400 });
  }

  const guest = typeof guestAuthorName === "string" ? guestAuthorName.trim().slice(0, 80) : "";
  if (!userId) {
    if (!guest) {
      return NextResponse.json(
        { error: "Iniciá sesión como profesional o indicá tu nombre para comentar" },
        { status: 400 },
      );
    }
  }

  const now = new Date();
  const [comment] = await db
    .insert(forumComments)
    .values({
      postId,
      authorId: userId ?? null,
      guestAuthorName: userId ? null : guest || null,
      body: content.trim(),
      createdAt: now,
    })
    .returning();

  // Increment comment count
  await db
    .update(forumPosts)
    .set({ commentCount: db.$count(forumComments, eq(forumComments.postId, postId)) as unknown as number })
    .where(eq(forumPosts.id, postId));

  return NextResponse.json(comment, { status: 201 });
}
