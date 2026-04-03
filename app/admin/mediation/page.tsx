import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { reviewMediationCases, reviews, oficioProfiles, user } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { isReviewMediationEnabled } from "@/lib/review-mediation";

export const dynamic = "force-dynamic";

const openerUser = alias(user, "mediation_opener");
const proUser = alias(user, "mediation_pro");

const statusLabel: Record<string, string> = {
  open: "Abierto",
  awaiting_admin: "En cola admin",
  resolved: "Resuelto",
  dismissed: "Desestimado",
};

export default async function AdminMediationListPage() {
  if (!isReviewMediationEnabled()) notFound();

  const rows = await db
    .select({
      id: reviewMediationCases.id,
      status: reviewMediationCases.status,
      resolution: reviewMediationCases.resolution,
      createdAt: reviewMediationCases.createdAt,
      reviewId: reviewMediationCases.reviewId,
      rating: reviews.rating,
      openerName: openerUser.name,
      professionalName: proUser.name,
    })
    .from(reviewMediationCases)
    .innerJoin(reviews, eq(reviewMediationCases.reviewId, reviews.id))
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .innerJoin(proUser, eq(oficioProfiles.userId, proUser.id))
    .innerJoin(openerUser, eq(reviewMediationCases.openedByUserId, openerUser.id))
    .orderBy(desc(reviewMediationCases.createdAt));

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
          Mediación de reseñas
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Casos impugnados por profesionales. Requiere{" "}
          <code style={{ fontSize: "0.85em" }}>FEATURE_V2_ENABLED=true</code> y{" "}
          <code style={{ fontSize: "0.85em" }}>REVIEW_MEDIATION_ENABLED=true</code>.
        </p>
      </div>

      {rows.length === 0 ? (
        <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem", margin: 0 }}>No hay casos de mediación.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              background: "#fff",
              border: "1.5px solid var(--gray-200)",
              borderRadius: 12,
              fontSize: "0.875rem",
            }}
          >
            <thead>
              <tr style={{ borderBottom: "1.5px solid var(--gray-200)", textAlign: "left" }}>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>ID</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Estado</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Profesional</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Reseña</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Alta</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid var(--gray-100)", verticalAlign: "top" }}>
                  <td style={{ padding: "0.75rem 1rem" }}>{r.id}</td>
                  <td style={{ padding: "0.75rem 1rem" }}>{statusLabel[r.status] ?? r.status}</td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <strong style={{ color: "var(--blue-950)" }}>{r.professionalName ?? "—"}</strong>
                  </td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    #{r.reviewId} · {r.rating}★
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "var(--gray-600)", whiteSpace: "nowrap" }}>
                    {r.createdAt?.toLocaleDateString("es-AR")}
                  </td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <Link
                      href={`/admin/mediation/${r.id}`}
                      style={{ color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
