import { db } from "@/db";
import { reviews, oficioProfiles, user } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import AdminReviewModerationRow from "./AdminReviewModerationRow";

export const dynamic = "force-dynamic";

const authorUser = alias(user, "review_author");
const proUser = alias(user, "pro_user");

export default async function AdminResenasModeracionPage() {
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      guestName: reviews.guestName,
      verificationEmail: reviews.verificationEmail,
      moderationAdminNote: reviews.moderationAdminNote,
      createdAt: reviews.createdAt,
      oficioProfileId: reviews.oficioProfileId,
      authorId: reviews.authorId,
      authorEmail: authorUser.email,
      authorName: authorUser.name,
      professionalName: proUser.name,
    })
    .from(reviews)
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .innerJoin(proUser, eq(oficioProfiles.userId, proUser.id))
    .leftJoin(authorUser, eq(reviews.authorId, authorUser.id))
    .where(eq(reviews.status, "pending_moderation"))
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
          Reseñas en moderación
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Reseñas con baja puntuación sin comentario (o verificadas en esa situación). Publicá, rechazá o pedí más datos al autor.
        </p>
      </div>

      {rows.length === 0 ? (
        <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem", margin: 0 }}>No hay reseñas pendientes de moderación.</p>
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
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Profesional</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Reseña</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Autor</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Fecha</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <AdminReviewModerationRow key={r.id} row={r} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
