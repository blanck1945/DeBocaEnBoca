import Link from "next/link";
import { forumBodyToPlainExcerpt } from "@/lib/forum-html";
import { notFound } from "next/navigation";
import { db } from "@/db";
import {
  appointments,
  forumPosts,
  neighborhoods,
  oficioCategories,
  oficioProfiles,
  reviews,
  user,
} from "@/db/schema";
import type { CSSProperties } from "react";
import { desc, eq, like, or } from "drizzle-orm";
import AdminProfileStatusButtons from "../../AdminProfileStatusButtons";

export const dynamic = "force-dynamic";

function fmtDate(d: Date | null | undefined) {
  if (!d) return "—";
  return d.toLocaleString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function AdminProfesionalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profileId = parseInt(id, 10);
  if (Number.isNaN(profileId)) notFound();

  const [profile] = await db
    .select({
      id: oficioProfiles.id,
      userId: oficioProfiles.userId,
      bio: oficioProfiles.bio,
      phone: oficioProfiles.phone,
      whatsapp: oficioProfiles.whatsapp,
      instagram: oficioProfiles.instagram,
      yearsExperience: oficioProfiles.yearsExperience,
      dni: oficioProfiles.dni,
      address: oficioProfiles.address,
      localidad: oficioProfiles.localidad,
      provincia: oficioProfiles.provincia,
      status: oficioProfiles.status,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      createdAt: oficioProfiles.createdAt,
      updatedAt: oficioProfiles.updatedAt,
      moderationDecidedByUserId: oficioProfiles.moderationDecidedByUserId,
      moderationDecidedAt: oficioProfiles.moderationDecidedAt,
      proName: user.name,
      proEmail: user.email,
      categoryName: oficioCategories.name,
      categorySlug: oficioCategories.slug,
      neighborhoodName: neighborhoods.name,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.id, profileId));

  if (!profile) notFound();

  const [moderatorRow] = profile.moderationDecidedByUserId
    ? await db
        .select({ name: user.name, email: user.email })
        .from(user)
        .where(eq(user.id, profile.moderationDecidedByUserId))
        .limit(1)
    : [null];

  const userId = profile.userId;
  if (!userId) notFound();

  const [allReviews, menciones, citas] = await Promise.all([
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        jobDescription: reviews.jobDescription,
        timeTaken: reviews.timeTaken,
        createdAt: reviews.createdAt,
        authorName: user.name,
        guestName: reviews.guestName,
        status: reviews.status,
      })
      .from(reviews)
      .leftJoin(user, eq(reviews.authorId, user.id))
      .where(eq(reviews.oficioProfileId, profileId))
      .orderBy(desc(reviews.createdAt))
      .limit(80),

    profile.proName
      ? db
          .select({
            id: forumPosts.id,
            title: forumPosts.title,
            body: forumPosts.body,
            bodyFormat: forumPosts.bodyFormat,
            createdAt: forumPosts.createdAt,
            mentionedProfileId: forumPosts.mentionedProfileId,
          })
          .from(forumPosts)
          .where(
            or(
              eq(forumPosts.mentionedProfileId, profileId),
              like(forumPosts.title, `%${profile.proName}%`),
              like(forumPosts.body, `%${profile.proName}%`),
            ),
          )
          .orderBy(desc(forumPosts.createdAt))
          .limit(30)
      : Promise.resolve([]),

    db
      .select({
        id: appointments.id,
        title: appointments.title,
        clientName: appointments.clientName,
        date: appointments.date,
        time: appointments.time,
        notes: appointments.notes,
        status: appointments.status,
        createdAt: appointments.createdAt,
      })
      .from(appointments)
      .where(eq(appointments.userId, userId))
      .orderBy(desc(appointments.date), desc(appointments.time))
      .limit(50),
  ]);

  const seenPost = new Set<number>();
  const mencionesUniq = menciones.filter((m) => !seenPost.has(m.id) && seenPost.add(m.id));

  const card: CSSProperties = {
    background: "#fff",
    border: "1.5px solid var(--gray-200)",
    borderRadius: 14,
    padding: "1.25rem 1.5rem",
    marginBottom: "1.25rem",
  };

  const h2: CSSProperties = {
    fontFamily: "'Fraunces', Georgia, serif",
    fontWeight: 700,
    fontSize: "1.0625rem",
    color: "var(--blue-950)",
    margin: "0 0 1rem 0",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
        <Link
          href="/admin"
          style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}
        >
          ← Métricas
        </Link>
        <span style={{ color: "var(--gray-300)" }}>|</span>
        <Link
          href="/admin/perfiles-pendientes"
          style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}
        >
          Pendientes
        </Link>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
        <div>
          <h1
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "1.5rem",
              color: "var(--blue-950)",
              margin: "0 0 0.35rem 0",
            }}
          >
            {profile.proName ?? "Profesional"}
          </h1>
          <p style={{ margin: 0, fontSize: "0.9375rem", color: "var(--gray-600)" }}>{profile.proEmail}</p>
          <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.8125rem", color: "var(--gray-500)" }}>
            ID perfil {profile.id} · {profile.categoryName ?? "—"} · {profile.neighborhoodName ?? "—"}
          </p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.5rem" }}>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.04em",
              color:
                profile.status === "approved" ? "#059669" : profile.status === "rejected" ? "var(--gray-500)" : "var(--amber-600)",
            }}
          >
            {profile.status === "approved" ? "Aprobado" : profile.status === "rejected" ? "Rechazado" : "Pendiente"}
          </span>
          {profile.status === "approved" && (
            <Link href={`/oficio/${profile.id}`} style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 600 }}>
              Ver perfil público →
            </Link>
          )}
        </div>
      </div>

      {profile.moderationDecidedAt && (
        <div
          style={{
            ...card,
            padding: "0.875rem 1.25rem",
            background: "var(--gray-50)",
            marginBottom: "1rem",
          }}
        >
          <p style={{ margin: 0, fontSize: "0.875rem", color: "var(--gray-700)" }}>
            <strong>Última decisión:</strong>{" "}
            {profile.status === "approved" ? "Aprobado" : profile.status === "rejected" ? "Rechazado" : "Actualizado"} por{" "}
            <strong>{moderatorRow?.name ?? profile.moderationDecidedByUserId ?? "—"}</strong>
            {moderatorRow?.email ? ` (${moderatorRow.email})` : ""} el {fmtDate(profile.moderationDecidedAt)}
          </p>
        </div>
      )}

      {profile.status === "pending" && (
        <div style={{ ...card, borderColor: "var(--amber-200)", background: "#fffbeb" }}>
          <p style={{ margin: "0 0 1rem 0", fontSize: "0.9375rem", color: "var(--gray-800)" }}>
            Este perfil está <strong>pendiente de revisión</strong>. Al aprobar o rechazar, quedará registrado tu usuario y la fecha.
          </p>
          <AdminProfileStatusButtons profileId={profile.id} />
        </div>
      )}

      <section style={card}>
        <h2 style={h2}>Datos del perfil</h2>
        <dl style={{ margin: 0, display: "grid", gap: "0.5rem", fontSize: "0.9375rem" }}>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>Bio: </dt>
            <dd style={{ display: "inline", margin: 0, color: "var(--gray-800)" }}>{profile.bio ?? "—"}</dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>Teléfono: </dt>
            <dd style={{ display: "inline", margin: 0 }}>{profile.phone ?? "—"}</dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>WhatsApp: </dt>
            <dd style={{ display: "inline", margin: 0 }}>{profile.whatsapp ?? "—"}</dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>Instagram: </dt>
            <dd style={{ display: "inline", margin: 0 }}>{profile.instagram ?? "—"}</dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>Experiencia: </dt>
            <dd style={{ display: "inline", margin: 0 }}>{profile.yearsExperience != null ? `${profile.yearsExperience} años` : "—"}</dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>DNI (si cargó): </dt>
            <dd style={{ display: "inline", margin: 0 }}>{profile.dni ?? "—"}</dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>Dirección: </dt>
            <dd style={{ display: "inline", margin: 0 }}>{profile.address ?? "—"}</dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>Ubicación: </dt>
            <dd style={{ display: "inline", margin: 0 }}>
              {[profile.localidad, profile.provincia === "caba" ? "CABA" : profile.provincia === "pba" ? "PBA" : null]
                .filter(Boolean)
                .join(", ") || "—"}
            </dd>
          </div>
          <div>
            <dt style={{ display: "inline", color: "var(--gray-500)", fontWeight: 600 }}>Alta perfil: </dt>
            <dd style={{ display: "inline", margin: 0 }}>{fmtDate(profile.createdAt)}</dd>
          </div>
        </dl>
      </section>

      <section style={card}>
        <h2 style={h2}>Reseñas ({allReviews.length})</h2>
        {allReviews.length === 0 ? (
          <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>Sin reseñas.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {allReviews.map((r) => (
              <li
                key={r.id}
                style={{
                  border: "1px solid var(--gray-100)",
                  borderRadius: 10,
                  padding: "0.75rem 1rem",
                  background: "var(--gray-50)",
                }}
              >
                <div style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginBottom: "0.35rem" }}>
                  {fmtDate(r.createdAt)} · {r.rating}★ · {r.status} · {r.authorName ?? r.guestName ?? "Anónimo"}
                </div>
                {r.jobDescription && (
                  <p style={{ margin: "0 0 0.35rem 0", fontSize: "0.875rem", fontWeight: 600, color: "var(--blue-950)" }}>{r.jobDescription}</p>
                )}
                {r.comment && <p style={{ margin: 0, fontSize: "0.9375rem", color: "var(--gray-800)" }}>{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={card}>
        <h2 style={h2}>Menciones en el foro ({mencionesUniq.length})</h2>
        {mencionesUniq.length === 0 ? (
          <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>Sin menciones.</p>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {mencionesUniq.map((m) => (
              <li key={m.id} style={{ borderBottom: "1px solid var(--gray-100)", paddingBottom: "0.75rem" }}>
                <Link href={`/foro/${m.id}`} style={{ fontWeight: 600, color: "var(--blue-600)", fontSize: "0.9375rem", textDecoration: "none" }}>
                  {m.title}
                </Link>
                <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.8125rem", color: "var(--gray-500)" }}>{fmtDate(m.createdAt)}</p>
                <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.875rem", color: "var(--gray-700)", lineHeight: 1.4 }}>
                  {forumBodyToPlainExcerpt(m.body, 220, m.bodyFormat)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={{ ...card, marginBottom: 0 }}>
        <h2 style={h2}>Citas / calendario ({citas.length})</h2>
        {citas.length === 0 ? (
          <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>Sin citas registradas para este usuario.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
              <thead>
                <tr style={{ borderBottom: "1.5px solid var(--gray-200)", textAlign: "left" }}>
                  <th style={{ padding: "0.5rem 0.75rem" }}>Fecha</th>
                  <th style={{ padding: "0.5rem 0.75rem" }}>Hora</th>
                  <th style={{ padding: "0.5rem 0.75rem" }}>Título</th>
                  <th style={{ padding: "0.5rem 0.75rem" }}>Cliente</th>
                  <th style={{ padding: "0.5rem 0.75rem" }}>Estado</th>
                </tr>
              </thead>
              <tbody>
                {citas.map((c) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid var(--gray-100)" }}>
                    <td style={{ padding: "0.5rem 0.75rem", whiteSpace: "nowrap" }}>{c.date}</td>
                    <td style={{ padding: "0.5rem 0.75rem" }}>{c.time}</td>
                    <td style={{ padding: "0.5rem 0.75rem" }}>{c.title}</td>
                    <td style={{ padding: "0.5rem 0.75rem" }}>{c.clientName ?? "—"}</td>
                    <td style={{ padding: "0.5rem 0.75rem" }}>{c.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(profile.status === "approved" || profile.status === "rejected") && (
        <div style={{ ...card, marginTop: "0.5rem" }}>
          <p style={{ margin: "0 0 0.75rem 0", fontSize: "0.875rem", color: "var(--gray-600)" }}>Cambiar decisión:</p>
          <AdminProfileStatusButtons profileId={profile.id} />
        </div>
      )}
    </div>
  );
}
