import { NextResponse } from "next/server";
import { db } from "@/db";
import { forumPostLikes, forumPosts, forumComments, user } from "@/db/schema";
import { and, eq, asc, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  FORUM_COMMENT_LIMIT,
} from "@/lib/rate-limit";
import { assertContentPolicyAllowed } from "@/lib/forum-content-policy";
import {
  htmlToPlainTextForModeration,
  isForumHtmlEmptyForPublish,
  sanitizeForumHtml,
} from "@/lib/forum-html";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const uid = session?.user?.id ?? null;

  const { id } = await params;
  const postId = parseInt(id);

  const post = await db.query.forumPosts.findFirst({
    where: eq(forumPosts.id, postId),
  });
  if (!post) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

  let likedByMe = false;
  if (uid) {
    const likedRows = await db
      .select({ postId: forumPostLikes.postId })
      .from(forumPostLikes)
      .where(and(eq(forumPostLikes.postId, postId), eq(forumPostLikes.userId, uid)))
      .limit(1);
    likedByMe = likedRows.length > 0;
  }

  const comments = await db
    .select({
      id: forumComments.id,
      body: forumComments.body,
      bodyFormat: forumComments.bodyFormat,
      createdAt: forumComments.createdAt,
      authorName: sql<string | null>`coalesce(${user.name}, ${forumComments.guestAuthorName})`,
      authorImage: user.image,
    })
    .from(forumComments)
    .leftJoin(user, eq(forumComments.authorId, user.id))
    .where(eq(forumComments.postId, postId))
    .orderBy(asc(forumComments.createdAt));

  return NextResponse.json({ post, comments, likedByMe });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `forum-comment:${ip}:${userId ?? "anon"}`,
    FORUM_COMMENT_LIMIT.max,
    FORUM_COMMENT_LIMIT.windowMs
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const { id } = await params;
  const postId = parseInt(id);
  const body = await req.json();
  const { content, guestAuthorName } = body;

  const rawContent = typeof content === "string" ? content : "";
  const safeBody = sanitizeForumHtml(rawContent);
  if (isForumHtmlEmptyForPublish(safeBody)) {
    return NextResponse.json({ error: "El comentario no puede estar vacío" }, { status: 400 });
  }

  const guest = typeof guestAuthorName === "string" ? guestAuthorName.trim().slice(0, 80) : "";

  const plainBody = htmlToPlainTextForModeration(safeBody);

  const policy = assertContentPolicyAllowed({
    body: plainBody,
    guestName: userId ? null : guest,
  });
  if (!policy.ok) {
    return NextResponse.json(
      { error: policy.message, code: policy.code },
      { status: 400 },
    );
  }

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
      body: safeBody,
      bodyFormat: "html",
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
