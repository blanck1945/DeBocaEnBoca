import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { reviewMediationCases, reviews, oficioProfiles, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { isReviewMediationEnabled } from "@/lib/review-mediation";
import AdminMediationResolveForm from "../AdminMediationResolveForm";

export const dynamic = "force-dynamic";

const openerUser = alias(user, "mediation_opener");
const proUser = alias(user, "mediation_pro");
const resolverUser = alias(user, "mediation_resolver");

export default async function AdminMediationDetailPage({ params }: { params: Promise<{ caseId: string }> }) {
  if (!isReviewMediationEnabled()) notFound();

  const { caseId } = await params;
  const id = parseInt(caseId, 10);
  if (Number.isNaN(id)) notFound();

  const [row] = await db
    .select({
      mediation: reviewMediationCases,
      reviewRating: reviews.rating,
      reviewComment: reviews.comment,
      reviewJobDescription: reviews.jobDescription,
      reviewCreatedAt: reviews.createdAt,
      reviewStatus: reviews.status,
      profileId: oficioProfiles.id,
      openerName: openerUser.name,
      openerEmail: openerUser.email,
      professionalName: proUser.name,
      professionalEmail: proUser.email,
      resolverName: resolverUser.name,
    })
    .from(reviewMediationCases)
    .innerJoin(reviews, eq(reviewMediationCases.reviewId, reviews.id))
    .innerJoin(oficioProfiles, eq(reviews.oficioProfileId, oficioProfiles.id))
    .innerJoin(proUser, eq(oficioProfiles.userId, proUser.id))
    .innerJoin(openerUser, eq(reviewMediationCases.openedByUserId, openerUser.id))
    .leftJoin(resolverUser, eq(reviewMediationCases.resolvedByUserId, resolverUser.id))
    .where(eq(reviewMediationCases.id, id))
    .limit(1);

  if (!row) notFound();

  const m = row.mediation;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div>
        <Link href="/admin/mediation" style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}>
          ← Volver a mediación
        </Link>
        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.375rem",
            color: "var(--blue-950)",
            margin: "0.75rem 0 0.35rem 0",
          }}
        >
          Caso #{m.id}
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Reseña #{m.reviewId} · Perfil oficio #{row.profileId}
        </p>
      </div>

      <section
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          padding: "1.25rem",
        }}
      >
        <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 0.75rem 0", color: "var(--blue-950)" }}>Partes</h2>
        <p style={{ margin: "0.25rem 0", fontSize: "0.9375rem" }}>
          <strong>Profesional:</strong> {row.professionalName} ({row.professionalEmail})
        </p>
        <p style={{ margin: "0.25rem 0", fontSize: "0.9375rem" }}>
          <strong>Abrió el caso:</strong> {row.openerName} ({row.openerEmail})
        </p>
        {row.resolverName && (
          <p style={{ margin: "0.25rem 0", fontSize: "0.9375rem", color: "var(--gray-600)" }}>
            Última resolución por: {row.resolverName}
          </p>
        )}
      </section>

      <section
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          padding: "1.25rem",
        }}
      >
        <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 0.75rem 0", color: "var(--blue-950)" }}>Reseña (publicada)</h2>
        <p style={{ margin: "0.25rem 0", fontSize: "0.9375rem" }}>
          <strong>Estrellas:</strong> {row.reviewRating} / 5
        </p>
        {row.reviewJobDescription && (
          <p style={{ margin: "0.5rem 0", fontSize: "0.875rem", color: "var(--gray-700)" }}>
            <strong>Trabajo:</strong> {row.reviewJobDescription}
          </p>
        )}
        {row.reviewComment && (
          <p style={{ margin: "0.5rem 0", fontSize: "0.875rem", color: "var(--gray-700)", whiteSpace: "pre-wrap" }}>{row.reviewComment}</p>
        )}
        <p style={{ margin: "0.75rem 0 0 0", fontSize: "0.75rem", color: "var(--gray-500)" }}>
          Fecha reseña: {row.reviewCreatedAt?.toLocaleString("es-AR")} · Estado técnico: {row.reviewStatus}
        </p>
      </section>

      <section
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          padding: "1.25rem",
        }}
      >
        <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 0.75rem 0", color: "var(--blue-950)" }}>Argumento del profesional</h2>
        {m.reasonCode && (
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-600)", margin: "0 0 0.5rem 0" }}>
            Motivo: <code>{m.reasonCode}</code>
          </p>
        )}
        <p style={{ margin: 0, fontSize: "0.9375rem", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{m.openingStatement}</p>
      </section>

      <section
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          padding: "1.25rem",
        }}
      >
        <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 1rem 0", color: "var(--blue-950)" }}>Resolución (admin)</h2>
        <AdminMediationResolveForm
          caseId={m.id}
          initialStatus={m.status}
          initialResolution={m.resolution}
          initialAdminNotes={m.adminNotes}
        />
      </section>
    </div>
  );
}
