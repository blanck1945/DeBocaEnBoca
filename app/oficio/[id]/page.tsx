import { notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  oficioProfiles,
  oficioCategories,
  neighborhoods,
  user,
  reviews,
  forumPosts,
  reviewMediationCases,
  userFavoriteProfiles,
} from "@/db/schema";
import { eq, desc, and, isNotNull, like, or, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { getAdminContext } from "@/lib/admin-auth";
import { isReviewMediationEnabled } from "@/lib/review-mediation";
import ReviewResponseForm from "@/app/components/ReviewResponseForm";
import ReviewMediationButton from "@/app/components/ReviewMediationButton";
import FavoriteProfileButton from "@/app/components/FavoriteProfileButton";

function Stars({ value, size = "1.25rem" }: { value: number | null; size?: string }) {
  const n = Math.round(value ?? 0);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: size, letterSpacing: 2 }}>
      {"★".repeat(n)}{"☆".repeat(5 - n)}
    </span>
  );
}

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

function memberSince(date: Date): string {
  return date.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
}

export default async function OficioPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ reviewConfirmed?: string; reviewPending?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const adminCtx = await getAdminContext();
  const { id } = await params;
  const { reviewConfirmed, reviewPending } = await searchParams;
  const profileId = parseInt(id);

  const [profile] = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      phone: oficioProfiles.phone,
      whatsapp: oficioProfiles.whatsapp,
      instagram: oficioProfiles.instagram,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      status: oficioProfiles.status,
      createdAt: oficioProfiles.createdAt,
      userName: user.name,
      userImage: user.image,
      categoryName: oficioCategories.name,
      categorySlug: oficioCategories.slug,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
      address: oficioProfiles.address,
      provincia: oficioProfiles.provincia,
      localidad: oficioProfiles.localidad,
      userId: oficioProfiles.userId,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.id, profileId));

  if (!profile) notFound();
  if (profile.status !== "approved" && !adminCtx) notFound();

  // Check if the logged-in user owns this profile (to show respond buttons)
  const isProfileOwner = !!(session && profile.userId && session.user.id === profile.userId);

  let isFavorite = false;
  if (session?.user?.id && !isProfileOwner && profile.status === "approved") {
    const [fav] = await db
      .select({ id: userFavoriteProfiles.oficioProfileId })
      .from(userFavoriteProfiles)
      .where(
        and(
          eq(userFavoriteProfiles.userId, session.user.id),
          eq(userFavoriteProfiles.oficioProfileId, profileId),
        ),
      )
      .limit(1);
    isFavorite = !!fav;
  }

  const [allReviews, rawTrabajos, menciones] = await Promise.all([
    // Reviews completas (solo publicadas)
    db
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
      .where(and(eq(reviews.oficioProfileId, profileId), eq(reviews.status, "published")))
      .orderBy(desc(reviews.createdAt)),

    // Trabajos realizados — jobDescriptions con reviews
    db
      .select({ jobDescription: reviews.jobDescription, createdAt: reviews.createdAt })
      .from(reviews)
      .where(and(eq(reviews.oficioProfileId, profileId), isNotNull(reviews.jobDescription)))
      .orderBy(desc(reviews.createdAt))
      .limit(20),

    // Menciones en el foro — FK exacta + fallback LIKE por nombre
    profile.userName
      ? db
          .select({ id: forumPosts.id, title: forumPosts.title, body: forumPosts.body, createdAt: forumPosts.createdAt, mentionedProfileId: forumPosts.mentionedProfileId })
          .from(forumPosts)
          .where(or(
            eq(forumPosts.mentionedProfileId, profileId),
            like(forumPosts.title, `%${profile.userName}%`),
            like(forumPosts.body, `%${profile.userName}%`),
          ))
          .orderBy(desc(forumPosts.createdAt))
          .limit(6)
      : Promise.resolve([]),
  ]);

  const mediationEnabled = isReviewMediationEnabled();
  let openMediationReviewIds = new Set<number>();
  if (mediationEnabled && isProfileOwner && allReviews.length > 0) {
    const reviewIds = allReviews.map((r) => r.id);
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

  // Deduplicar menciones (FK + LIKE pueden traer el mismo post)
  const seenPostIds = new Set<number>();
  const mencionesUniq = menciones.filter((m) => !seenPostIds.has(m.id) && seenPostIds.add(m.id));

  // Deduplicar jobDescriptions en JS
  const seenJobs = new Set<string>();
  const trabajos = rawTrabajos
    .filter((r) => r.jobDescription && !seenJobs.has(r.jobDescription) && seenJobs.add(r.jobDescription!))
    .slice(0, 10);

  const ubicacion = [
    profile.localidad,
    profile.provincia === "pba"
      ? "Provincia de Buenos Aires"
      : profile.provincia === "caba"
      ? "CABA"
      : profile.neighborhoodName
      ? `${profile.neighborhoodName}, CABA`
      : null,
  ]
    .filter(Boolean)
    .join(", ") || "Sin ubicación";

  return (
    <div style={{ background: "var(--gray-50)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "2.5rem 1.5rem" }}>

        {/* Review confirmed banner */}
        {reviewConfirmed === "1" && (
          <div style={{ padding: "0.875rem 1.25rem", background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 10, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.625rem" }}>
            <span style={{ fontSize: "1.125rem" }}>✅</span>
            <p style={{ fontWeight: 600, color: "#166534", fontSize: "0.9375rem", margin: 0 }}>
              ¡Tu reseña fue confirmada y ya está publicada!
            </p>
          </div>
        )}
        {reviewPending === "1" && (
          <div style={{ padding: "0.875rem 1.25rem", background: "#fffbeb", border: "1.5px solid #fcd34d", borderRadius: 10, marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.625rem" }}>
            <span style={{ fontSize: "1.125rem" }}>⏳</span>
            <p style={{ fontWeight: 600, color: "#92400e", fontSize: "0.9375rem", margin: 0 }}>
              Tu reseña está en revisión y se publicará pronto.
            </p>
          </div>
        )}
        {adminCtx && profile.status !== "approved" && (
          <div
            style={{
              padding: "0.875rem 1.25rem",
              background: "#eff6ff",
              border: "1.5px solid var(--blue-200)",
              borderRadius: 10,
              marginBottom: "1.25rem",
              fontSize: "0.9375rem",
              color: "var(--blue-950)",
            }}
          >
            <strong>Vista previa (admin):</strong> este perfil aún no está aprobado y no aparece en búsquedas públicas.{" "}
            <Link href="/admin/perfiles-pendientes" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
              Revisar en CRM
            </Link>
          </div>
        )}

        {/* ── HEADER ───────────────────────────────────────────── */}
        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 18,
            padding: "2rem",
            marginBottom: "1.75rem",
            boxShadow: "0 2px 16px rgba(0,0,0,0.06)",
          }}
        >
          <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start", flexWrap: "wrap" }}>
            {/* Avatar */}
            <div
              style={{
                width: 88,
                height: 88,
                borderRadius: "50%",
                background: "linear-gradient(135deg, var(--blue-600), var(--blue-800))",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'Fraunces', Georgia, serif",
                fontWeight: 700,
                fontSize: "2.25rem",
                flexShrink: 0,
              }}
            >
              {profile.userName?.[0]?.toUpperCase() ?? "?"}
            </div>

            {/* Info principal */}
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.25rem" }}>
                <h1
                  style={{
                    fontFamily: "'Fraunces', Georgia, serif",
                    fontWeight: 700,
                    fontSize: "1.875rem",
                    color: "var(--blue-950)",
                    margin: 0,
                  }}
                >
                  {profile.userName}
                </h1>
                {!isProfileOwner && profile.status === "approved" && (
                  <FavoriteProfileButton
                    profileId={profileId}
                    initialFavorite={isFavorite}
                    serverLoggedIn={!!session?.user}
                  />
                )}
              </div>
              <p style={{ fontSize: "1rem", color: "var(--blue-600)", fontWeight: 600, marginBottom: "0.375rem" }}>
                {profile.categoryIcon} {profile.categoryName}
              </p>
              <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", marginBottom: "0.625rem" }}>
                📍 {ubicacion}
                {profile.address && (
                  <span style={{ color: "var(--gray-400)" }}> · {profile.address}</span>
                )}
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                <Stars value={profile.avgRating} />
                <span style={{ fontSize: "0.9375rem", color: "var(--gray-600)" }}>
                  <strong>{Number(profile.avgRating ?? 0).toFixed(1)}</strong>
                  <span style={{ color: "var(--gray-400)" }}>
                    {" "}({profile.reviewCount} reseña{profile.reviewCount !== 1 ? "s" : ""})
                  </span>
                </span>
                {profile.yearsExperience && (
                  <span
                    style={{
                      padding: "0.25rem 0.625rem",
                      background: "var(--blue-50)",
                      color: "var(--blue-700)",
                      borderRadius: 100,
                      fontSize: "0.8125rem",
                      fontWeight: 500,
                    }}
                  >
                    {profile.yearsExperience} años de exp.
                  </span>
                )}
                <span style={{ fontSize: "0.8125rem", color: "var(--gray-400)" }}>
                  En la plataforma desde {memberSince(profile.createdAt)}
                </span>
              </div>
            </div>

            {/* Contacto */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", minWidth: 150 }}>
              {profile.whatsapp && (
                <a
                  href={`https://wa.me/${profile.whatsapp.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex", alignItems: "center", gap: "0.5rem",
                    padding: "0.625rem 1rem", background: "#25D366", color: "#fff",
                    borderRadius: 10, textDecoration: "none", fontWeight: 600, fontSize: "0.9375rem",
                  }}
                >
                  <span>💬</span> WhatsApp
                </a>
              )}
              {profile.phone && (
                <a
                  href={`tel:${profile.phone}`}
                  style={{
                    display: "flex", alignItems: "center", gap: "0.5rem",
                    padding: "0.625rem 1rem", background: "var(--blue-50)",
                    color: "var(--blue-700)", border: "1.5px solid var(--blue-200)",
                    borderRadius: 10, textDecoration: "none", fontWeight: 600, fontSize: "0.9375rem",
                  }}
                >
                  <span>📞</span> Llamar
                </a>
              )}
              {profile.instagram && (
                <a
                  href={`https://instagram.com/${profile.instagram.replace("@", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "flex", alignItems: "center", gap: "0.5rem",
                    padding: "0.625rem 1rem",
                    background: "linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
                    color: "#fff", borderRadius: 10, textDecoration: "none", fontWeight: 600, fontSize: "0.9375rem",
                  }}
                >
                  <span>📸</span> Instagram
                </a>
              )}
            </div>
          </div>
        </div>

        {/* ── BODY: columna principal + sidebar ─────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: "1.75rem", alignItems: "start" }}>

          {/* Columna principal */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

            {/* Sobre mí */}
            {profile.bio && (
              <section
                style={{
                  padding: "1.5rem",
                  background: "var(--blue-50)",
                  borderRadius: 14,
                  border: "1px solid var(--blue-100)",
                }}
              >
                <h2 style={sectionTitle}>Sobre mí</h2>
                <p style={{ color: "var(--blue-900)", lineHeight: 1.75, fontSize: "1rem" }}>
                  {profile.bio}
                </p>
              </section>
            )}

            {/* Trabajos realizados */}
            {trabajos.length > 0 && (
              <section
                style={{
                  padding: "1.5rem",
                  background: "#fff",
                  borderRadius: 14,
                  border: "1.5px solid var(--gray-200)",
                  boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
                }}
              >
                <h2 style={sectionTitle}>✅ Trabajos realizados</h2>
                <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", marginBottom: "1rem" }}>
                  Verificados por clientes que dejaron reseña
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                  {trabajos.map((t, i) => (
                    <span
                      key={i}
                      style={{
                        padding: "0.375rem 0.75rem",
                        background: "var(--gray-50)",
                        border: "1.5px solid var(--gray-200)",
                        borderRadius: 100,
                        fontSize: "0.875rem",
                        color: "var(--gray-700)",
                      }}
                    >
                      {t.jobDescription}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Reseñas */}
            <section>
              <h2 style={{ ...sectionTitle, marginBottom: "1.25rem" }}>
                Reseñas ({allReviews.length})
              </h2>

              {allReviews.length === 0 ? (
                <div
                  style={{
                    padding: "3rem 2rem",
                    textAlign: "center",
                    background: "var(--gray-50)",
                    borderRadius: 12,
                    border: "1.5px dashed var(--gray-200)",
                  }}
                >
                  <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>💬</p>
                  <p style={{ color: "var(--gray-500)" }}>Todavía no hay reseñas. ¡Sé el primero!</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {allReviews.map((r) => {
                    const parsedPhotos: string[] = r.photos ? JSON.parse(r.photos) : [];
                    const subScores = [
                      { label: "Puntualidad", val: r.scorePuntualidad },
                      { label: "Calidad", val: r.scoreCalidad },
                      { label: "Limpieza", val: r.scoreLimpieza },
                    ].filter((s) => s.val);
                    return (
                      <div
                        key={r.id}
                        style={{
                          padding: "1.25rem",
                          background: "#fff",
                          border: "1.5px solid var(--gray-200)",
                          borderRadius: 12,
                          boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.625rem" }}>
                          <div>
                            <p style={{ fontWeight: 600, fontSize: "0.9375rem", color: "var(--gray-800)" }}>
                              {r.authorName ?? r.guestName ?? "Anónimo"}
                            </p>
                            <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)" }}>
                              {timeAgo(r.createdAt)}
                            </p>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <span style={{ color: "var(--amber-500)" }}>
                              {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}
                            </span>
                            {r.timeTaken && (
                              <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginTop: "0.25rem" }}>
                                ⏱ {r.timeTaken}
                              </p>
                            )}
                          </div>
                        </div>
                        {r.jobDescription && (
                          <p style={{ fontSize: "0.875rem", color: "var(--blue-700)", fontWeight: 600, marginBottom: "0.5rem" }}>
                            {r.jobDescription}
                          </p>
                        )}
                        {r.comment && (
                          <p style={{ color: "var(--gray-700)", fontSize: "0.9375rem", lineHeight: 1.6, marginBottom: subScores.length || parsedPhotos.length ? "0.75rem" : 0 }}>
                            {r.comment}
                          </p>
                        )}
                        {subScores.length > 0 && (
                          <div style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap", marginBottom: parsedPhotos.length ? "0.75rem" : 0 }}>
                            {subScores.map(({ label, val }) => (
                              <span
                                key={label}
                                style={{
                                  fontSize: "0.75rem",
                                  padding: "0.2rem 0.625rem",
                                  background: "var(--blue-50)",
                                  color: "var(--blue-700)",
                                  borderRadius: 100,
                                  fontWeight: 500,
                                }}
                              >
                                {label}: {"★".repeat(val!)}{"☆".repeat(5 - val!)}
                              </span>
                            ))}
                          </div>
                        )}
                        {parsedPhotos.length > 0 && (
                          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                            {parsedPhotos.map((src, i) => (
                              <img
                                key={i}
                                src={src}
                                alt={`Foto ${i + 1}`}
                                style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8, border: "1.5px solid var(--gray-200)" }}
                              />
                            ))}
                          </div>
                        )}

                        {/* Professional response */}
                        {r.professionalResponse && (
                          <div
                            style={{
                              marginTop: "0.875rem",
                              padding: "0.875rem 1rem",
                              background: "var(--blue-50, #eff6ff)",
                              borderLeft: "3px solid var(--blue-400, #60a5fa)",
                              borderRadius: "0 8px 8px 0",
                            }}
                          >
                            <p style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--blue-600)", marginBottom: "0.375rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                              Respuesta de {profile.userName?.split(" ")[0]}
                              {r.respondedAt && (
                                <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, color: "var(--gray-400)", marginLeft: "0.5rem" }}>
                                  · {timeAgo(r.respondedAt)}
                                </span>
                              )}
                            </p>
                            <p style={{ fontSize: "0.9375rem", color: "var(--blue-900)", lineHeight: 1.6, margin: 0 }}>
                              {r.professionalResponse}
                            </p>
                          </div>
                        )}

                        {/* Respond button — only for profile owner, only if no response yet */}
                        {isProfileOwner && !r.professionalResponse && (
                          <ReviewResponseForm reviewId={r.id} />
                        )}
                        {isProfileOwner && mediationEnabled && (
                          <ReviewMediationButton reviewId={r.id} hasOpenCase={openMediationReviewIds.has(r.id)} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Menciones en el foro */}
            {mencionesUniq.length > 0 && (
              <section
                style={{
                  padding: "1.5rem",
                  background: "#fff",
                  borderRadius: 14,
                  border: "1.5px solid var(--gray-200)",
                  boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
                }}
              >
                <h2 style={sectionTitle}>💬 Mencionado en el foro</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem" }}>
                  {mencionesUniq.map((m) => (
                    <Link
                      key={m.id}
                      href={`/foro/${m.id}`}
                      style={{
                        padding: "0.875rem 1rem",
                        background: "var(--gray-50)",
                        border: "1.5px solid var(--gray-200)",
                        borderRadius: 10,
                        textDecoration: "none",
                        display: "block",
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
                          WebkitLineClamp: 1,
                          WebkitBoxOrient: "vertical",
                        }}
                      >
                        {m.body}
                      </p>
                      <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginTop: "0.375rem" }}>
                        {timeAgo(m.createdAt)}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* ── SIDEBAR ────────────────────────────────────────── */}
          <div style={{ position: "sticky", top: 80, display: "flex", flexDirection: "column", gap: "1rem" }}>

            {/* Stats card */}
            <div
              style={{
                background: "#fff",
                border: "1.5px solid var(--gray-200)",
                borderRadius: 14,
                padding: "1.25rem",
                boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
              }}
            >
              <h3 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)", marginBottom: "1rem" }}>
                En resumen
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.875rem", color: "var(--gray-600)" }}>Puntaje</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                    <Stars value={profile.avgRating} size="1rem" />
                    <strong style={{ fontSize: "0.9375rem", color: "var(--gray-800)" }}>
                      {Number(profile.avgRating ?? 0).toFixed(1)}
                    </strong>
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.875rem", color: "var(--gray-600)" }}>Reseñas</span>
                  <strong style={{ fontSize: "0.9375rem", color: "var(--gray-800)" }}>
                    {profile.reviewCount}
                  </strong>
                </div>
                {profile.yearsExperience && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.875rem", color: "var(--gray-600)" }}>Experiencia</span>
                    <strong style={{ fontSize: "0.9375rem", color: "var(--gray-800)" }}>
                      {profile.yearsExperience} años
                    </strong>
                  </div>
                )}
                {trabajos.length > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.875rem", color: "var(--gray-600)" }}>Trabajos</span>
                    <strong style={{ fontSize: "0.9375rem", color: "var(--gray-800)" }}>
                      {trabajos.length} tipos
                    </strong>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.875rem", color: "var(--gray-600)" }}>Miembro desde</span>
                  <span style={{ fontSize: "0.8125rem", color: "var(--gray-600)" }}>
                    {memberSince(profile.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* CTA reseña */}
            <div
              style={{
                background: "#fff",
                border: "1.5px solid var(--gray-200)",
                borderRadius: 14,
                padding: "1.25rem",
                boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
              }}
            >
              <h3 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)", marginBottom: "0.5rem" }}>
                ¿Trabajaste con {profile.userName?.split(" ")[0]}?
              </h3>
              <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginBottom: "1rem", lineHeight: 1.5 }}>
                Contá tu experiencia y ayudá a otros vecinos a elegir bien.
              </p>
              <a
                href={`/oficio/${profile.id}/resena`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  padding: "0.75rem 1rem",
                  background: "var(--blue-600)",
                  color: "#fff",
                  borderRadius: 10,
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                ⭐ Dejar una reseña
              </a>
            </div>

            {/* Volver a buscar */}
            <Link
              href="/buscar"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.375rem",
                padding: "0.625rem 1rem",
                borderRadius: 10,
                border: "1.5px solid var(--gray-200)",
                background: "#fff",
                color: "var(--gray-600)",
                textDecoration: "none",
                fontSize: "0.875rem",
                fontWeight: 500,
              }}
            >
              ← Volver al directorio
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

const sectionTitle: React.CSSProperties = {
  fontFamily: "'Fraunces', Georgia, serif",
  fontWeight: 700,
  fontSize: "1.125rem",
  color: "var(--blue-950)",
  marginBottom: "0.75rem",
};
