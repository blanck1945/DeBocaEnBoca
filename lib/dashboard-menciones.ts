import { db } from "@/db";
import { forumPosts, forumComments, user } from "@/db/schema";
import { eq, like, desc, sql } from "drizzle-orm";

export async function getDashboardMencionesByName(userName: string) {
  const name = userName ?? "";

  const mentionedPosts = await db
    .select({
      id: forumPosts.id,
      title: forumPosts.title,
      body: forumPosts.body,
      createdAt: forumPosts.createdAt,
      authorName: sql<string | null>`coalesce(${user.name}, ${forumPosts.guestAuthorName})`,
    })
    .from(forumPosts)
    .leftJoin(user, eq(forumPosts.authorId, user.id))
    .where(like(forumPosts.body, `%${name}%`))
    .orderBy(desc(forumPosts.createdAt))
    .limit(30);

  const mentionedComments = await db
    .select({
      id: forumComments.id,
      postId: forumComments.postId,
      body: forumComments.body,
      createdAt: forumComments.createdAt,
      authorName: sql<string | null>`coalesce(${user.name}, ${forumComments.guestAuthorName})`,
    })
    .from(forumComments)
    .leftJoin(user, eq(forumComments.authorId, user.id))
    .where(like(forumComments.body, `%${name}%`))
    .orderBy(desc(forumComments.createdAt))
    .limit(30);

  return { mentionedPosts, mentionedComments };
}
