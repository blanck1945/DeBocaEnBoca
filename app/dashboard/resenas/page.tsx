import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { oficioProfiles, reviews, user } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

export default async function ResenasPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const [profile] = await db
    .select({ id: oficioProfiles.id, avgRating: oficioProfiles.avgRating, reviewCount: oficioProfiles.reviewCount, status: oficioProfiles.status })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, session.user.id));

  if (!profile || profile.status !== "approved") {
    return (
      <div style={{ padding: "3rem 2rem", textAlign: "center", background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16 }}>
        <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>⭐</p>
        <p style={{ color: "var(--gray-500)" }}>Tus reseñas estarán disponibles cuando tu perfil esté aprobado.</p>
      </div>
    );
  }

  const allReviews = await db
    .select({ id: reviews.id, rating: reviews.rating, comment: reviews.comment, createdAt: reviews.createdAt, authorName: user.name })
    .from(reviews)
    .leftJoin(user, eq(reviews.authorId, user.id))
    .where(eq(reviews.oficioProfileId, profile.id))
    .orderBy(desc(reviews.createdAt));

  // Distribución por estrella
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: allReviews.filter((r) => r.rating === star).length,
  }));
  const total = allReviews.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

      {/* Stats */}
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.75rem", display: "flex", gap: "2rem", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ textAlign: "center", minWidth: 100 }}>
          <p style={{ fontSize: "3rem", fontWeight: 700, color: "var(--amber-500)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1 }}>
            {Number(profile.avgRating ?? 0).toFixed(1)}
          </p>
          <p style={{ fontSize: "1.25rem", color: "var(--amber-500)", letterSpacing: 2 }}>
            {"★".repeat(Math.round(profile.avgRating ?? 0))}{"☆".repeat(5 - Math.round(profile.avgRating ?? 0))}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.25rem" }}>{total} reseña{total !== 1 ? "s" : ""}</p>
        </div>
        <div style={{ flex: 1, minWidth: 200, display: "flex", flexDirection: "column", gap: "0.375rem" }}>
          {dist.map(({ star, count }) => (
            <div key={star} style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
              <span style={{ fontSize: "0.8125rem", color: "var(--gray-500)", width: 14, textAlign: "right" }}>{star}</span>
              <span style={{ color: "var(--amber-500)", fontSize: "0.875rem" }}>★</span>
              <div style={{ flex: 1, height: 8, background: "var(--gray-100)", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: total > 0 ? `${(count / total) * 100}%` : "0%", height: "100%", background: "var(--amber-500)", borderRadius: 4 }} />
              </div>
              <span style={{ fontSize: "0.8125rem", color: "var(--gray-400)", width: 14 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Lista */}
      {total === 0 ? (
        <div style={{ padding: "3rem 2rem", textAlign: "center", background: "var(--gray-50)", borderRadius: 12, border: "1.5px dashed var(--gray-200)" }}>
          <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>💬</p>
          <p style={{ color: "var(--gray-500)" }}>Todavía no recibiste reseñas. Compartí tu perfil para empezar a acumularlas.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
          {allReviews.map((r) => (
            <div key={r.id} style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 12, padding: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                <div>
                  <p style={{ fontWeight: 600, fontSize: "0.9375rem", color: "var(--gray-800)" }}>{r.authorName ?? "Usuario"}</p>
                  <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)" }}>{timeAgo(r.createdAt)}</p>
                </div>
                <span style={{ color: "var(--amber-500)", fontSize: "1.125rem" }}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
              </div>
              {r.comment && <p style={{ color: "var(--gray-700)", fontSize: "0.9375rem", lineHeight: 1.6 }}>{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
