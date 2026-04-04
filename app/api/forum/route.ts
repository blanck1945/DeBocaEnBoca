import { NextResponse } from "next/server";
import { db } from "@/db";
import { forumPosts, oficioProfiles, user } from "@/db/schema";
import { desc, eq, like, or, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import Anthropic from "@anthropic-ai/sdk";
import {
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
  FORUM_POST_LIMIT,
} from "@/lib/rate-limit";
import { assertContentPolicyAllowed } from "@/lib/forum-content-policy";
import {
  htmlToPlainTextForModeration,
  isForumHtmlEmptyForPublish,
  sanitizeForumHtml,
} from "@/lib/forum-html";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  const uid = session?.user?.id ?? null;

  const posts = await db
    .select({
      id: forumPosts.id,
      title: forumPosts.title,
      body: forumPosts.body,
      bodyFormat: forumPosts.bodyFormat,
      commentCount: forumPosts.commentCount,
      likeCount: forumPosts.likeCount,
      likedByMe: uid
        ? sql<boolean>`(select 1 from forum_post_likes where post_id = ${forumPosts.id} and user_id = ${uid} limit 1) is not null`
        : sql<boolean>`false`,
      favoritedByMe: uid
        ? sql<boolean>`(select 1 from forum_post_favorites where post_id = ${forumPosts.id} and user_id = ${uid} limit 1) is not null`
        : sql<boolean>`false`,
      createdAt: forumPosts.createdAt,
      authorName: sql<string | null>`coalesce(${user.name}, ${forumPosts.guestAuthorName})`,
      authorImage: user.image,
      guestAuthorName: forumPosts.guestAuthorName,
    })
    .from(forumPosts)
    .leftJoin(user, eq(forumPosts.authorId, user.id))
    .orderBy(desc(forumPosts.createdAt))
    .limit(50);

  return NextResponse.json(posts);
}

async function detectMentionedProfile(text: string): Promise<number | null> {
  // 1. Try @mention regex
  const match = text.match(/@([\p{L}\s]{2,40})/u);
  if (match) {
    const name = match[1].trim();
    const [row] = await db
      .select({ profileId: oficioProfiles.id })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .where(like(user.name, `%${name}%`))
      .limit(1);
    if (row) return row.profileId;
  }

  // 2. AI fallback — ask Claude Haiku if the text mentions any professional
  try {
    const allProfiles = await db
      .select({ id: oficioProfiles.id, name: user.name })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .where(eq(oficioProfiles.status, "approved"));

    if (!allProfiles.length) return null;

    const nameList = allProfiles.map((p) => p.name).filter(Boolean).join(", ");
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 50,
      messages: [
        {
          role: "user",
          content: `El siguiente texto fue publicado en un foro de servicios profesionales. ¿Menciona a alguno de estos profesionales? Lista: ${nameList}.\n\nTexto: "${text}"\n\nResponde SOLO con el nombre exacto del profesional de la lista, o la palabra "ninguno" si no se menciona ninguno. No agregues nada más.`,
        },
      ],
    });

    const aiAnswer = response.content[0].type === "text" ? response.content[0].text.trim() : "";
    if (!aiAnswer || aiAnswer.toLowerCase() === "ninguno") return null;

    // Find matching profile by AI-returned name
    const [matched] = await db
      .select({ profileId: oficioProfiles.id })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .where(or(eq(user.name, aiAnswer), like(user.name, `%${aiAnswer}%`)))
      .limit(1);

    return matched?.profileId ?? null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;

  const ip = getClientIp(req);
  const rl = await checkRateLimit(
    `forum-post:${ip}:${userId ?? "anon"}`,
    FORUM_POST_LIMIT.max,
    FORUM_POST_LIMIT.windowMs
  );
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const body = await req.json();
  const { title, content, mentionedProfileId: explicitProfileId, guestAuthorName } = body;

  if (!title?.trim()) {
    return NextResponse.json({ error: "Título y contenido son requeridos" }, { status: 400 });
  }

  const rawContent = typeof content === "string" ? content : "";
  const safeBody = sanitizeForumHtml(rawContent);
  if (isForumHtmlEmptyForPublish(safeBody)) {
    return NextResponse.json({ error: "Título y contenido son requeridos" }, { status: 400 });
  }

  const plainBody = htmlToPlainTextForModeration(safeBody);

  const policy = assertContentPolicyAllowed({
    title: title.trim(),
    body: plainBody,
    guestName: userId ? null : guestAuthorName,
  });
  if (!policy.ok) {
    return NextResponse.json(
      { error: policy.message, code: policy.code },
      { status: 400 },
    );
  }

  // Resolve mentioned profile
  let mentionedProfileId: number | null = null;
  if (explicitProfileId) {
    mentionedProfileId = Number(explicitProfileId);
  } else {
    mentionedProfileId = await detectMentionedProfile(`${title.trim()} ${plainBody}`);
  }

  const now = new Date();
  const [post] = await db
    .insert(forumPosts)
    .values({
      authorId: userId ?? null,
      guestAuthorName: userId ? null : (guestAuthorName?.trim() || null),
      title: title.trim(),
      body: safeBody,
      bodyFormat: "html",
      mentionedProfileId,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json(post, { status: 201 });
}
