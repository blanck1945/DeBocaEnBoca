import { redirect } from "next/navigation";
import Link from "next/link";
import { getDashboardContext } from "@/lib/dashboard-data";
import { db } from "@/db";
import { forumPosts, forumComments, user } from "@/db/schema";
import { eq, like, desc, sql } from "drizzle-orm";

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

export default async function MencionesPage() {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");

  const name = ctx.session.user.name ?? "";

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

  const totalMenciones = mentionedPosts.length + mentionedComments.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)" }}>
          Posts y comentarios del foro donde mencionan tu nombre.
        </p>
        {totalMenciones > 0 && (
          <span style={{ padding: "0.25rem 0.75rem", background: "var(--blue-50)", color: "var(--blue-700)", borderRadius: 100, fontSize: "0.8125rem", fontWeight: 600 }}>
            {totalMenciones} mención{totalMenciones !== 1 ? "es" : ""}
          </span>
        )}
      </div>

      {totalMenciones === 0 && (
        <div style={{ padding: "3rem 2rem", textAlign: "center", background: "var(--gray-50)", borderRadius: 12, border: "1.5px dashed var(--gray-200)" }}>
          <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>💬</p>
          <p style={{ color: "var(--gray-500)" }}>Todavía no te mencionaron en el foro.</p>
        </div>
      )}

      {/* Posts */}
      {mentionedPosts.length > 0 && (
        <div>
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.125rem", color: "var(--blue-950)", marginBottom: "0.875rem" }}>
            Posts ({mentionedPosts.length})
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {mentionedPosts.map((p) => (
              <Link
                key={p.id}
                href={`/foro/${p.id}`}
                style={{ display: "block", textDecoration: "none" }}
              >
                <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 12, padding: "1.125rem 1.25rem" }} className="result-hover">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.375rem" }}>
                    <p style={{ fontWeight: 600, fontSize: "0.9375rem", color: "var(--gray-800)" }}>{p.title}</p>
                    <span style={{ fontSize: "0.8125rem", color: "var(--gray-400)", flexShrink: 0, marginLeft: "1rem" }}>{timeAgo(p.createdAt)}</span>
                  </div>
                  <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {p.body}
                  </p>
                  <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", marginTop: "0.5rem" }}>por {p.authorName ?? "Usuario"}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Comentarios */}
      {mentionedComments.length > 0 && (
        <div>
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.125rem", color: "var(--blue-950)", marginBottom: "0.875rem" }}>
            Comentarios ({mentionedComments.length})
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {mentionedComments.map((c) => (
              <Link
                key={c.id}
                href={`/foro/${c.postId}`}
                style={{ display: "block", textDecoration: "none" }}
              >
                <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 12, padding: "1.125rem 1.25rem" }} className="result-hover">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.375rem" }}>
                    <p style={{ fontSize: "0.8125rem", color: "var(--blue-600)", fontWeight: 600 }}>Comentario en post #{c.postId}</p>
                    <span style={{ fontSize: "0.8125rem", color: "var(--gray-400)" }}>{timeAgo(c.createdAt)}</span>
                  </div>
                  <p style={{ fontSize: "0.875rem", color: "var(--gray-700)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {c.body}
                  </p>
                  <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", marginTop: "0.5rem" }}>por {c.authorName ?? "Usuario"}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
