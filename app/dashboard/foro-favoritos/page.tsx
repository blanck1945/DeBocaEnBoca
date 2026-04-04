import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { forumPostFavorites, forumPosts, user } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getDashboardContext } from "@/lib/dashboard-data";
import { forumBodyToPlainExcerpt } from "@/lib/forum-html";

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

export default async function ForoFavoritosPage() {
  const ctx = await getDashboardContext();
  if (!ctx?.session?.user?.id) redirect("/login");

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
    .where(eq(forumPostFavorites.userId, ctx.session.user.id))
    .orderBy(desc(forumPostFavorites.createdAt));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div>
        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.5rem",
            color: "var(--blue-950)",
            margin: "0 0 0.25rem 0",
          }}
        >
          Posts guardados
        </h1>
        <p style={{ margin: 0, fontSize: "0.9375rem", color: "var(--gray-500)" }}>
          Tus favoritos del foro de la comunidad
        </p>
      </div>

      {rows.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "3rem 1.5rem",
            background: "#fff",
            borderRadius: 14,
            border: "1.5px dashed var(--gray-200)",
          }}
        >
          <p style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>🔖</p>
          <p style={{ fontWeight: 600, color: "var(--gray-700)", marginBottom: "0.5rem" }}>Todavía no guardaste ningún post</p>
          <p style={{ color: "var(--gray-500)", marginBottom: "1rem" }}>En el foro, tocá &ldquo;Guardar&rdquo; en un post para verlo acá.</p>
          <Link
            href="/foro"
            style={{
              display: "inline-block",
              padding: "0.625rem 1.25rem",
              background: "var(--blue-600)",
              color: "#fff",
              borderRadius: 8,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "0.9375rem",
            }}
          >
            Ir al foro
          </Link>
        </div>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {rows.map((row) => (
            <li key={row.postId}>
              <Link
                href={`/foro/${row.postId}`}
                style={{
                  display: "block",
                  padding: "1.25rem 1.5rem",
                  background: "#fff",
                  border: "1.5px solid var(--gray-200)",
                  borderRadius: 12,
                  textDecoration: "none",
                  color: "inherit",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                }}
              >
                <p style={{ fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)", marginBottom: "0.375rem" }}>
                  {row.title}
                </p>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "var(--gray-500)",
                    lineHeight: 1.5,
                    margin: "0 0 0.5rem 0",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {forumBodyToPlainExcerpt(row.body, 160, row.bodyFormat)}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", margin: 0 }}>
                  Por <strong style={{ color: "var(--gray-600)" }}>{row.authorName ?? row.guestAuthorName ?? "Anónimo"}</strong> · publicado{" "}
                  {timeAgo(row.createdAt)}
                  {" · "}💬 {row.commentCount ?? 0} · ❤️ {row.likeCount ?? 0}
                  {" · "}guardado {timeAgo(row.favoritedAt)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
