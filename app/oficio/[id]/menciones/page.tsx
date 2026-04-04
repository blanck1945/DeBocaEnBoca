import { notFound } from "next/navigation";
import Link from "next/link";
import { forumBodyToPlainExcerpt } from "@/lib/forum-html";
import { forumMentionsBaseWhere, forumMentionsSearchFilter } from "@/lib/forum-profile-mentions";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user, forumPosts } from "@/db/schema";
import { eq, desc, and, count } from "drizzle-orm";
import { getAdminContext } from "@/lib/admin-auth";

const PAGE_SIZE = 10;

function buildQueryString(profileId: number, page: number, q: string): string {
  const p = new URLSearchParams();
  if (page > 1) p.set("page", String(page));
  if (q.trim()) p.set("q", q.trim());
  const s = p.toString();
  return s ? `/oficio/${profileId}/menciones?${s}` : `/oficio/${profileId}/menciones`;
}

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

export default async function OficioMencionesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const adminCtx = await getAdminContext();
  const { id } = await params;
  const sp = await searchParams;
  const profileId = parseInt(id, 10);
  if (Number.isNaN(profileId)) notFound();

  const qRaw = typeof sp.q === "string" ? sp.q : "";
  const qTrim = qRaw.trim();
  const pageRaw = parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const pageRequested = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1;

  const [profile] = await db
    .select({
      id: oficioProfiles.id,
      status: oficioProfiles.status,
      userName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.id, profileId));

  if (!profile) notFound();
  if (profile.status !== "approved" && !adminCtx) notFound();

  const baseWhere = forumMentionsBaseWhere(profileId, profile.userName);
  const whereAll = qTrim ? and(baseWhere, forumMentionsSearchFilter(qTrim)) : baseWhere;

  const [countRow] = await db
    .select({ n: count(forumPosts.id) })
    .from(forumPosts)
    .where(whereAll);

  const total = Number(countRow?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pageRequested, totalPages);
  const offset = (page - 1) * PAGE_SIZE;

  const list = await db
    .select({
      id: forumPosts.id,
      title: forumPosts.title,
      body: forumPosts.body,
      bodyFormat: forumPosts.bodyFormat,
      createdAt: forumPosts.createdAt,
    })
    .from(forumPosts)
    .where(whereAll)
    .orderBy(desc(forumPosts.createdAt))
    .limit(PAGE_SIZE)
    .offset(offset);

  return (
    <div style={{ background: "var(--gray-50)", minHeight: "100vh", paddingBottom: "3rem" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "2rem 1.5rem" }}>
        <nav style={{ fontSize: "0.875rem", marginBottom: "1.25rem" }}>
          <Link href={`/oficio/${profileId}`} style={{ color: "var(--blue-600)", textDecoration: "none", fontWeight: 600 }}>
            ← Volver al perfil
          </Link>
        </nav>

        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.75rem",
            color: "var(--blue-950)",
            marginBottom: "0.35rem",
          }}
        >
          Menciones en el foro
        </h1>
        <p style={{ color: "var(--gray-500)", marginBottom: "1.5rem", fontSize: "0.9375rem" }}>
          {profile.categoryIcon} {profile.categoryName}
          {profile.neighborhoodName && <span> · {profile.neighborhoodName}</span>}
          {profile.userName && (
            <>
              {" "}
              · <strong style={{ color: "var(--gray-700)" }}>{profile.userName}</strong>
            </>
          )}
        </p>

        <form
          method="get"
          action={`/oficio/${profileId}/menciones`}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "center",
            marginBottom: "1.5rem",
            padding: "1rem",
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 12,
          }}
        >
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)" }} htmlFor="menciones-q">
            Buscar en título o texto
          </label>
          <input
            id="menciones-q"
            type="search"
            name="q"
            defaultValue={qRaw}
            placeholder="Palabras del post"
            style={{
              flex: "1 1 200px",
              minWidth: 160,
              padding: "0.5rem 0.75rem",
              borderRadius: 8,
              border: "1.5px solid var(--gray-200)",
              fontSize: "0.9375rem",
            }}
          />
          <button
            type="submit"
            style={{
              padding: "0.5rem 1rem",
              background: "var(--blue-600)",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              fontWeight: 600,
              fontSize: "0.9375rem",
              cursor: "pointer",
            }}
          >
            Buscar
          </button>
        </form>

        {total === 0 ? (
          <div
            style={{
              padding: "3rem 2rem",
              textAlign: "center",
              background: "#fff",
              borderRadius: 12,
              border: "1.5px dashed var(--gray-200)",
            }}
          >
            <p style={{ color: "var(--gray-600)", margin: 0 }}>
              {qTrim ? `No hay menciones que coincidan con “${qTrim}”.` : "No hay menciones en el foro."}
            </p>
          </div>
        ) : (
          <>
            <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", marginBottom: "1rem" }}>
              Mostrando {list.length} de {total} mención{total !== 1 ? "es" : ""}
              {totalPages > 1 ? ` · Página ${page} de ${totalPages}` : ""}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {list.map((m) => (
                <Link
                  key={m.id}
                  href={`/foro/${m.id}`}
                  style={{
                    padding: "0.875rem 1rem",
                    background: "#fff",
                    border: "1.5px solid var(--gray-200)",
                    borderRadius: 10,
                    textDecoration: "none",
                    display: "block",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                  }}
                >
                  <p style={{ fontWeight: 600, fontSize: "0.9375rem", color: "var(--blue-800)", marginBottom: "0.25rem" }}>
                    {m.title}
                  </p>
                  <p
                    style={{
                      fontSize: "0.875rem",
                      color: "var(--gray-500)",
                      overflow: "hidden",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                    }}
                  >
                    {forumBodyToPlainExcerpt(m.body, 200, m.bodyFormat)}
                  </p>
                  <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginTop: "0.375rem" }}>{timeAgo(m.createdAt)}</p>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  marginTop: "2rem",
                  padding: "1rem",
                  background: "#fff",
                  border: "1.5px solid var(--gray-200)",
                  borderRadius: 12,
                }}
              >
                {page > 1 ? (
                  <Link
                    href={buildQueryString(profileId, page - 1, qRaw)}
                    style={{
                      padding: "0.5rem 0.875rem",
                      background: "var(--gray-100)",
                      color: "var(--gray-800)",
                      borderRadius: 8,
                      textDecoration: "none",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                    }}
                  >
                    ← Anterior
                  </Link>
                ) : (
                  <span style={{ padding: "0.5rem 0.875rem", color: "var(--gray-400)", fontSize: "0.875rem" }}>← Anterior</span>
                )}
                <span style={{ fontSize: "0.875rem", color: "var(--gray-600)", padding: "0 0.5rem" }}>
                  {page} / {totalPages}
                </span>
                {page < totalPages ? (
                  <Link
                    href={buildQueryString(profileId, page + 1, qRaw)}
                    style={{
                      padding: "0.5rem 0.875rem",
                      background: "var(--gray-100)",
                      color: "var(--gray-800)",
                      borderRadius: 8,
                      textDecoration: "none",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                    }}
                  >
                    Siguiente →
                  </Link>
                ) : (
                  <span style={{ padding: "0.5rem 0.875rem", color: "var(--gray-400)", fontSize: "0.875rem" }}>Siguiente →</span>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
