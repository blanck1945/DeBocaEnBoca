import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { db } from "@/db";
import {
  forumPosts,
  forumPostLikes,
  forumPostFavorites,
  forumComments,
  user,
  oficioProfiles,
  oficioCategories,
  neighborhoods,
} from "@/db/schema";
import { and, eq, asc, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import CommentForm from "@/app/components/CommentForm";
import ForumBodyView from "@/app/components/ForumBodyView";
import ForumPostLikeButton from "@/app/components/ForumPostLikeButton";
import ForumPostFavoriteButton from "@/app/components/ForumPostFavoriteButton";

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
}

export default async function ForoPostPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });

  const { id } = await params;
  const postId = parseInt(id);

  const post = await db.query.forumPosts.findFirst({
    where: eq(forumPosts.id, postId),
  });
  if (!post) notFound();

  const uid = session?.user?.id ?? null;
  let likedByMe = false;
  let favoritedByMe = false;
  if (uid) {
    const likedRows = await db
      .select({ postId: forumPostLikes.postId })
      .from(forumPostLikes)
      .where(and(eq(forumPostLikes.postId, postId), eq(forumPostLikes.userId, uid)))
      .limit(1);
    likedByMe = likedRows.length > 0;
    const favRows = await db
      .select({ postId: forumPostFavorites.postId })
      .from(forumPostFavorites)
      .where(and(eq(forumPostFavorites.postId, postId), eq(forumPostFavorites.userId, uid)))
      .limit(1);
    favoritedByMe = favRows.length > 0;
  }

  const [postAuthor] = post.authorId
    ? await db
        .select({ name: user.name })
        .from(user)
        .where(eq(user.id, post.authorId))
        .limit(1)
    : [null];

  // Fetch mentioned professional if any
  let mentionedProfessional: {
    id: number;
    userName: string | null;
    categoryName: string | null;
    categoryIcon: string | null;
    neighborhoodName: string | null;
    avgRating: number | null;
    reviewCount: number | null;
  } | null = null;

  if (post.mentionedProfileId) {
    const [mp] = await db
      .select({
        id: oficioProfiles.id,
        userName: user.name,
        categoryName: oficioCategories.name,
        categoryIcon: oficioCategories.icon,
        neighborhoodName: neighborhoods.name,
        avgRating: oficioProfiles.avgRating,
        reviewCount: oficioProfiles.reviewCount,
      })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
      .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
      .where(eq(oficioProfiles.id, post.mentionedProfileId))
      .limit(1);
    mentionedProfessional = mp ?? null;
  }

  const comments = await db
    .select({
      id: forumComments.id,
      body: forumComments.body,
      bodyFormat: forumComments.bodyFormat,
      createdAt: forumComments.createdAt,
      authorName: sql<string | null>`coalesce(${user.name}, ${forumComments.guestAuthorName})`,
    })
    .from(forumComments)
    .leftJoin(user, eq(forumComments.authorId, user.id))
    .where(eq(forumComments.postId, postId))
    .orderBy(asc(forumComments.createdAt));

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      <Link
        href="/foro"
        style={{ fontSize: "0.875rem", color: "var(--blue-600)", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem", marginBottom: "1.5rem" }}
      >
        ← Volver al foro
      </Link>

      {/* Post */}
      <article
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          padding: "2rem",
          marginBottom: "2rem",
          boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
        }}
      >
        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.75rem",
            color: "var(--blue-950)",
            marginBottom: "0.75rem",
            lineHeight: 1.25,
          }}
        >
          {post.title}
        </h1>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            marginBottom: "1.5rem",
          }}
        >
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", margin: 0 }}>
            Por <strong style={{ color: "var(--gray-600)" }}>{postAuthor?.name ?? post.guestAuthorName ?? "Anónimo"}</strong> ·{" "}
            {timeAgo(post.createdAt)}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", justifyContent: "flex-end" }}>
            <ForumPostLikeButton
              postId={postId}
              initialCount={post.likeCount ?? 0}
              initialLiked={likedByMe}
              loggedIn={!!session?.user?.id}
            />
            <ForumPostFavoriteButton
              postId={postId}
              initialFavorited={favoritedByMe}
              loggedIn={!!session?.user?.id}
            />
          </div>
        </div>
        <ForumBodyView body={post.body} bodyFormat={post.bodyFormat} />

        {/* Mentioned professional card */}
        {mentionedProfessional && (
          <div
            style={{
              marginTop: "1.5rem",
              padding: "1rem 1.25rem",
              background: "var(--blue-50, #eff6ff)",
              border: "1.5px solid var(--blue-200, #bfdbfe)",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              gap: "1rem",
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "var(--blue-600)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'Fraunces', Georgia, serif",
                fontWeight: 700,
                fontSize: "1.125rem",
                flexShrink: 0,
              }}
            >
              {mentionedProfessional.userName?.[0]?.toUpperCase() ?? "?"}
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--blue-600)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.125rem" }}>
                Profesional mencionado
              </p>
              <p style={{ margin: 0, fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)" }}>
                {mentionedProfessional.userName}
              </p>
              <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--blue-700)" }}>
                {mentionedProfessional.categoryIcon} {mentionedProfessional.categoryName}
                {mentionedProfessional.neighborhoodName && (
                  <span style={{ color: "var(--gray-500)" }}> · {mentionedProfessional.neighborhoodName}</span>
                )}
                {(mentionedProfessional.avgRating ?? 0) > 0 && (
                  <span style={{ color: "var(--amber-500, #f59e0b)", marginLeft: "0.5rem" }}>
                    {"★".repeat(Math.round(mentionedProfessional.avgRating ?? 0))}
                    {"☆".repeat(5 - Math.round(mentionedProfessional.avgRating ?? 0))}
                  </span>
                )}
              </p>
            </div>
            <Link
              href={`/oficio/${mentionedProfessional.id}`}
              style={{
                padding: "0.5rem 1rem",
                background: "var(--blue-600)",
                color: "#fff",
                borderRadius: 8,
                textDecoration: "none",
                fontSize: "0.8125rem",
                fontWeight: 600,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              Ver perfil →
            </Link>
          </div>
        )}
      </article>

      {/* Comments */}
      <h2
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 700,
          fontSize: "1.25rem",
          color: "var(--blue-950)",
          marginBottom: "1rem",
        }}
      >
        Respuestas ({comments.length})
      </h2>

      {comments.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
          {comments.map((comment) => (
            <div
              key={comment.id}
              style={{
                padding: "1.25rem",
                background: "var(--gray-50)",
                borderRadius: 10,
                border: "1px solid var(--gray-200)",
              }}
            >
              <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", marginBottom: "0.5rem" }}>
                <strong style={{ color: "var(--gray-600)" }}>{comment.authorName ?? "Anónimo"}</strong> · {timeAgo(comment.createdAt)}
              </p>
              <div style={{ fontSize: "0.9375rem", color: "var(--gray-700)", lineHeight: 1.6 }}>
                <ForumBodyView body={comment.body} bodyFormat={comment.bodyFormat} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Comment form */}
      <div
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 12,
          padding: "1.5rem",
          boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
        }}
      >
        <h3 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)", marginBottom: "1rem" }}>
          Dejá una respuesta
        </h3>
        <CommentForm postId={postId} loggedIn={!!session} />
      </div>
    </div>
  );
}
