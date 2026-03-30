import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { forumPosts, forumComments, user } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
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
      authorName: user.name,
      authorImage: user.image,
    })
    .from(forumComments)
    .leftJoin(user, eq(forumComments.authorId, user.id))
    .where(eq(forumComments.postId, postId))
    .orderBy(asc(forumComments.createdAt));

  return NextResponse.json({ post, comments });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "Debes iniciar sesión" }, { status: 401 });
  }

  const { id } = await params;
  const postId = parseInt(id);
  const body = await req.json();
  const { content } = body;

  if (!content?.trim()) {
    return NextResponse.json({ error: "El comentario no puede estar vacío" }, { status: 400 });
  }

  const now = new Date();
  const [comment] = await db
    .insert(forumComments)
    .values({
      postId,
      authorId: userId,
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
