import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard-data";
import { db } from "@/db";
import { reviews, oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

function Stars({ value }: { value: number }) {
  const n = Math.round(value);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: "0.875rem" }}>
      {"★".repeat(n)}{"☆".repeat(5 - n)}
    </span>
  );
}

export default async function MisResenasPage() {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");
  if (ctx.profile) redirect("/dashboard"); // solo cuenta vecino

  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      jobDescription: reviews.jobDescription,
      createdAt: reviews.createdAt,
      profileId: oficioProfiles.id,
      professionalName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(reviews)
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(reviews.authorId, ctx.session.user.id))
    .orderBy(desc(reviews.createdAt));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div>
        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.375rem",
            color: "var(--blue-950)",
            margin: "0 0 0.35rem 0",
          }}
        >
          Mis reseñas
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Reseñas que dejaste con tu cuenta. Las invitadas sin login no aparecen acá.
        </p>
      </div>

      {rows.length === 0 ? (
        <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem" }}>
          Todavía no escribiste reseñas iniciando sesión.{" "}
          <Link href="/buscar" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
            Buscar profesionales
          </Link>
        </p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {rows.map((r) => (
            <li
              key={r.id}
              style={{
                background: "#fff",
                border: "1.5px solid var(--gray-200)",
                borderRadius: 14,
                padding: "1.25rem",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                  <Link href={`/oficio/${r.profileId}`} style={{ fontWeight: 700, color: "var(--blue-950)", textDecoration: "none" }}>
                    {r.professionalName ?? "Profesional"}
                  </Link>
                  <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", margin: "0.25rem 0 0 0" }}>
                    {r.categoryIcon} {r.categoryName}
                    {r.neighborhoodName && <span> · {r.neighborhoodName}</span>}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <Stars value={r.rating} />
                  <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginTop: "0.25rem" }}>
                    {r.createdAt?.toLocaleDateString("es-AR")}
                  </p>
                </div>
              </div>
              {r.jobDescription && (
                <p style={{ fontSize: "0.875rem", color: "var(--gray-700)", margin: "0.75rem 0 0 0" }}>
                  <strong>Trabajo:</strong> {r.jobDescription}
                </p>
              )}
              {r.comment && (
                <p style={{ fontSize: "0.9375rem", color: "var(--gray-700)", margin: "0.5rem 0 0 0", lineHeight: 1.5 }}>{r.comment}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
