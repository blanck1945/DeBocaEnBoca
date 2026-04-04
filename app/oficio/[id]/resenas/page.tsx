import { notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user, reviews, reviewMediationCases } from "@/db/schema";
import { eq, desc, and, or, like, inArray, count } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getAdminContext } from "@/lib/admin-auth";
import { isReviewMediationEnabled } from "@/lib/review-mediation";
import ProfessionalReviewCard from "@/app/components/ProfessionalReviewCard";

const PAGE_SIZE = 10;

function buildQueryString(profileId: number, page: number, q: string): string {
  const p = new URLSearchParams();
  if (page > 1) p.set("page", String(page));
  if (q.trim()) p.set("q", q.trim());
  const s = p.toString();
  return s ? `/oficio/${profileId}/resenas?${s}` : `/oficio/${profileId}/resenas`;
}

export default async function OficioResenasPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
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
      userId: oficioProfiles.userId,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.id, profileId));

  if (!profile) notFound();
  if (profile.status !== "approved" && !adminCtx) notFound();

  const isProfileOwner = !!(session && profile.userId && session.user.id === profile.userId);

  const baseFilters = [eq(reviews.oficioProfileId, profileId), eq(reviews.status, "published")];
  if (qTrim) {
    const term = `%${qTrim}%`;
    baseFilters.push(or(like(user.name, term), like(reviews.guestName, term))!);
  }
  const whereAll = and(...baseFilters);

  const [countRow] = await db
    .select({ n: count(reviews.id) })
    .from(reviews)
    .leftJoin(user, eq(reviews.authorId, user.id))
    .where(whereAll);

  const total = Number(countRow?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pageRequested, totalPages);
  const offset = (page - 1) * PAGE_SIZE;

  const list = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      jobDescription: reviews.jobDescription,
      timeTaken: reviews.timeTaken,
      photos: reviews.photos,
      scorePuntualidad: reviews.scorePuntualidad,
      scoreCalidad: reviews.scoreCalidad,
      scoreLimpieza: reviews.scoreLimpieza,
      createdAt: reviews.createdAt,
      authorName: user.name,
      guestName: reviews.guestName,
      professionalResponse: reviews.professionalResponse,
      respondedAt: reviews.respondedAt,
    })
    .from(reviews)
    .leftJoin(user, eq(reviews.authorId, user.id))
    .where(whereAll)
    .orderBy(desc(reviews.createdAt))
    .limit(PAGE_SIZE)
    .offset(offset);

  const mediationEnabled = isReviewMediationEnabled();
  let openMediationReviewIds = new Set<number>();
  if (mediationEnabled && isProfileOwner && list.length > 0) {
    const reviewIds = list.map((r) => r.id);
    const openCases = await db
      .select({ reviewId: reviewMediationCases.reviewId })
      .from(reviewMediationCases)
      .where(
        and(
          inArray(reviewMediationCases.reviewId, reviewIds),
          inArray(reviewMediationCases.status, ["open", "awaiting_admin"]),
        ),
      );
    openMediationReviewIds = new Set(openCases.map((c) => c.reviewId));
  }

  const professionalFirstName = profile.userName?.split(" ")[0] ?? null;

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
          Reseñas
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
          action={`/oficio/${profileId}/resenas`}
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
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)" }} htmlFor="resenas-q">
            Buscar por nombre
          </label>
          <input
            id="resenas-q"
            type="search"
            name="q"
            defaultValue={qRaw}
            placeholder="Nombre del cliente o invitado"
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
              {qTrim ? `No hay reseñas que coincidan con “${qTrim}”.` : "Todavía no hay reseñas publicadas."}
            </p>
          </div>
        ) : (
          <>
            <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", marginBottom: "1rem" }}>
              Mostrando {list.length} de {total} reseña{total !== 1 ? "s" : ""}
              {totalPages > 1 ? ` · Página ${page} de ${totalPages}` : ""}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {list.map((r) => (
                <ProfessionalReviewCard
                  key={r.id}
                  review={r}
                  professionalFirstName={professionalFirstName}
                  isProfileOwner={isProfileOwner}
                  mediationEnabled={mediationEnabled}
                  hasOpenMediationCase={openMediationReviewIds.has(r.id)}
                />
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
