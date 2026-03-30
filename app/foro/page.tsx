import { headers } from "next/headers";
import Link from "next/link";
import { db } from "@/db";
import { forumPosts, user } from "@/db/schema";
import { eq, desc, or, like, and } from "drizzle-orm";
import { auth } from "@/lib/auth";
import ForumSearchInput from "@/app/components/ForumSearchInput";

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

export default async function ForoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  const { q } = await searchParams;

  const posts = await db
    .select({
      id: forumPosts.id,
      title: forumPosts.title,
      body: forumPosts.body,
      commentCount: forumPosts.commentCount,
      createdAt: forumPosts.createdAt,
      authorName: user.name,
      guestAuthorName: forumPosts.guestAuthorName,
    })
    .from(forumPosts)
    .leftJoin(user, eq(forumPosts.authorId, user.id))
    .where(
      q?.trim()
        ? or(
            like(forumPosts.title, `%${q.trim()}%`),
            like(forumPosts.body, `%${q.trim()}%`)
          )
        : undefined
    )
    .orderBy(desc(forumPosts.createdAt))
    .limit(50);

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
          gap: "1rem",
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "2rem",
              color: "var(--blue-950)",
              marginBottom: "0.25rem",
            }}
          >
            Foro de la comunidad
          </h1>
          <p style={{ color: "var(--gray-500)" }}>
            Consultas, recomendaciones y experiencias de vecinos de CABA
          </p>
        </div>
        <Link
          href="/foro/nuevo"
          style={{
            padding: "0.75rem 1.5rem",
            background: "var(--blue-600)",
            color: "#fff",
            borderRadius: 10,
            textDecoration: "none",
            fontWeight: 700,
            fontSize: "0.9375rem",
          }}
        >
          + Nuevo post
        </Link>
      </div>

      {/* Search bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          marginBottom: "1.25rem",
          flexWrap: "wrap",
        }}
      >
        <ForumSearchInput defaultValue={q ?? ""} />
        {q?.trim() && (
          <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", flexShrink: 0 }}>
            {posts.length} resultado{posts.length !== 1 ? "s" : ""} para{" "}
            <strong style={{ color: "var(--gray-700)" }}>&ldquo;{q}&rdquo;</strong>
          </p>
        )}
      </div>

      {posts.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "4rem 2rem",
            background: "var(--gray-50)",
            borderRadius: 14,
            border: "1.5px dashed var(--gray-200)",
          }}
        >
          <p style={{ fontSize: "2rem", marginBottom: "0.75rem" }}>🔍</p>
          {q?.trim() ? (
            <>
              <p style={{ fontWeight: 600, color: "var(--gray-700)", marginBottom: "0.5rem" }}>
                No encontramos posts para &ldquo;{q}&rdquo;
              </p>
              <p style={{ color: "var(--gray-500)", marginBottom: "1.25rem" }}>
                Probá con otras palabras o creá el post vos mismo
              </p>
              <Link
                href="/foro"
                style={{
                  padding: "0.625rem 1.25rem",
                  background: "var(--gray-100)",
                  color: "var(--gray-700)",
                  borderRadius: 8,
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  marginRight: "0.75rem",
                }}
              >
                Ver todos los posts
              </Link>
              <Link
                href="/foro/nuevo"
                style={{
                  padding: "0.625rem 1.25rem",
                  background: "var(--blue-600)",
                  color: "#fff",
                  borderRadius: 8,
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                }}
              >
                Crear post
              </Link>
            </>
          ) : (
            <>
              <p style={{ fontWeight: 600, color: "var(--gray-700)", marginBottom: "0.5rem" }}>
                El foro está vacío
              </p>
              <p style={{ color: "var(--gray-500)", marginBottom: "1.25rem" }}>
                Sé el primero en publicar una consulta
              </p>
              <Link
                href="/foro/nuevo"
                style={{
                  padding: "0.625rem 1.25rem",
                  background: "var(--blue-600)",
                  color: "#fff",
                  borderRadius: 8,
                  textDecoration: "none",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                }}
              >
                Crear primer post
              </Link>
            </>
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/foro/${post.id}`}
              className="forum-row"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                padding: "1.25rem 1.5rem",
                background: "#fff",
                border: "1.5px solid var(--gray-200)",
                borderRadius: 12,
                textDecoration: "none",
                gap: "1rem",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)", marginBottom: "0.375rem" }}>
                  {post.title}
                </p>
                <p
                  style={{
                    fontSize: "0.875rem",
                    color: "var(--gray-500)",
                    lineHeight: 1.5,
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {post.body}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", marginTop: "0.5rem" }}>
                  Por <strong style={{ color: "var(--gray-600)" }}>{post.authorName ?? post.guestAuthorName ?? "Anónimo"}</strong>{" "}
                  · {timeAgo(post.createdAt)}
                </p>
              </div>
              <div style={{ flexShrink: 0, textAlign: "right" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.25rem",
                    padding: "0.25rem 0.625rem",
                    background: "var(--gray-100)",
                    borderRadius: 100,
                    fontSize: "0.8125rem",
                    color: "var(--gray-600)",
                    fontWeight: 500,
                  }}
                >
                  💬 {post.commentCount ?? 0}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
