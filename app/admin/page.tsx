import type { CSSProperties } from "react";
import { Suspense } from "react";
import { db } from "@/db";
import {
  appointments,
  forumComments,
  forumPosts,
  neighborhoods,
  oficioCategories,
  oficioProfiles,
  reviews,
  user,
} from "@/db/schema";
import { and, count, desc, eq, gte, lte } from "drizzle-orm";
import { loadGrowthTableData } from "@/lib/admin-growth-queries";
import { applyActivityBucket, resolveActivityPeriod } from "@/lib/admin-weekly";
import ActivityPeriodSelector from "./ActivityPeriodSelector";
import AdminGrowthTable from "./AdminGrowthTable";
import AdminActivityRecharts from "./AdminActivityRecharts";
import AdminActivityVisibility from "./AdminActivityVisibility";
import AdminProfesionalesSearch from "./AdminProfesionalesSearch";

export const dynamic = "force-dynamic";

function cardStyle(): CSSProperties {
  return {
    background: "#fff",
    border: "1.5px solid var(--gray-200)",
    borderRadius: 14,
    padding: "1.25rem",
    textAlign: "center" as const,
  };
}

function ActivityBars({
  title,
  subtitle,
  counts,
  labels,
  barColor,
}: {
  title: string;
  subtitle?: string;
  counts: number[];
  labels: string[];
  barColor: string;
}) {
  const max = Math.max(1, ...counts);
  return (
    <div
      style={{
        background: "var(--gray-50)",
        border: "1px solid var(--gray-200)",
        borderRadius: 12,
        padding: "1.125rem",
      }}
    >
      <div style={{ marginBottom: "1rem" }}>
        <h3
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1rem",
            color: "var(--blue-950)",
            margin: "0 0 0.2rem 0",
          }}
        >
          {title}
        </h3>
        {subtitle && <p style={{ fontSize: "0.75rem", color: "var(--gray-500)", margin: 0 }}>{subtitle}</p>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        {labels.map((label, i) => {
          const c = counts[i] ?? 0;
          return (
            <div key={`${label}-${i}`} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--gray-500)", minWidth: "4.75rem", maxWidth: "5.5rem", flexShrink: 0 }}>{label}</span>
              <div style={{ flex: 1, height: 9, background: "var(--gray-100)", borderRadius: 4, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${(c / max) * 100}%`,
                    height: "100%",
                    background: barColor,
                    borderRadius: 4,
                    minWidth: c > 0 ? 3 : 0,
                  }}
                />
              </div>
              <span style={{ fontSize: "0.75rem", color: "var(--gray-400)", width: 24, textAlign: "right", flexShrink: 0 }}>{c}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default async function AdminMetricsPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string; desde?: string; hasta?: string }>;
}) {
  const sp = await searchParams;
  const period = resolveActivityPeriod(sp);

  const [
    [userTotalRow],
    usersByRoleRows,
    profilesByStatusRows,
    [reviewsRow],
    [postsRow],
    [commentsRow],
    [appointmentsRow],
    userRows,
    reviewRows,
    postRows,
    commentRows,
    appointmentRows,
    profesionalesRows,
    growthData,
  ] = await Promise.all([
    db.select({ n: count() }).from(user),
    db.select({ role: user.role, n: count() }).from(user).groupBy(user.role),
    db.select({ status: oficioProfiles.status, n: count() }).from(oficioProfiles).groupBy(oficioProfiles.status),
    db.select({ n: count() }).from(reviews),
    db.select({ n: count() }).from(forumPosts),
    db.select({ n: count() }).from(forumComments),
    db.select({ n: count() }).from(appointments),
    db
      .select({ createdAt: user.createdAt })
      .from(user)
      .where(and(gte(user.createdAt, period.since), lte(user.createdAt, period.until))),
    db
      .select({ createdAt: reviews.createdAt })
      .from(reviews)
      .where(and(gte(reviews.createdAt, period.since), lte(reviews.createdAt, period.until))),
    db
      .select({ createdAt: forumPosts.createdAt })
      .from(forumPosts)
      .where(and(gte(forumPosts.createdAt, period.since), lte(forumPosts.createdAt, period.until))),
    db
      .select({ createdAt: forumComments.createdAt })
      .from(forumComments)
      .where(and(gte(forumComments.createdAt, period.since), lte(forumComments.createdAt, period.until))),
    db
      .select({ createdAt: appointments.createdAt })
      .from(appointments)
      .where(and(gte(appointments.createdAt, period.since), lte(appointments.createdAt, period.until))),
    db
      .select({
        id: oficioProfiles.id,
        status: oficioProfiles.status,
        userName: user.name,
        userEmail: user.email,
        categoryName: oficioCategories.name,
        neighborhoodName: neighborhoods.name,
      })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
      .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
      .orderBy(desc(oficioProfiles.createdAt)),
    loadGrowthTableData(),
  ]);

  const totalUsers = userTotalRow?.n ?? 0;
  const totalReviews = reviewsRow?.n ?? 0;
  const totalPosts = postsRow?.n ?? 0;
  const totalComments = commentsRow?.n ?? 0;
  const totalAppointments = appointmentsRow?.n ?? 0;

  const usersSeries = applyActivityBucket(userRows, period);
  const reviewsSeries = applyActivityBucket(reviewRows, period);
  const postsSeries = applyActivityBucket(postRows, period);
  const commentsSeries = applyActivityBucket(commentRows, period);
  const appointmentsSeries = applyActivityBucket(appointmentRows, period);
  const axisLabels = period.labels;

  const roleLabel: Record<string, string> = {
    user: "Usuarios (rol user)",
    oficio: "Usuarios (rol oficio)",
    admin: "Administradores",
  };

  const statusLabel: Record<string, string> = {
    pending: "Pendientes",
    approved: "Aprobados",
    rejected: "Rechazados",
  };

  const profesionalesForSearch = profesionalesRows.map((r) => ({
    id: r.id,
    name: r.userName ?? "",
    email: r.userEmail ?? "",
    categoryName: r.categoryName,
    neighborhoodName: r.neighborhoodName,
    status: r.status,
  }));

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
          Métricas generales
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Totales acumulados y actividad en el período seleccionado (solo lectura).
        </p>
      </div>

      <div className="admin-kpi-grid">
        <div style={cardStyle()}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--blue-600)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {totalUsers}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Usuarios</p>
        </div>
        <div style={cardStyle()}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--amber-500)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {totalReviews}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Reseñas</p>
        </div>
        <div style={cardStyle()}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--blue-700)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {totalPosts}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Posts foro</p>
        </div>
        <div style={cardStyle()}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--gray-700)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {totalComments}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Comentarios foro</p>
        </div>
        <div style={cardStyle()}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "#059669", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {totalAppointments}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Citas</p>
        </div>
      </div>

      <AdminGrowthTable data={growthData} />

      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.25rem 1.5rem" }}>
        <AdminActivityVisibility
          informe={
            <div className="admin-activity-informe-wrap">
              <div className="admin-activity-header">
                <div>
                  <h2
                    style={{
                      fontFamily: "'Fraunces', Georgia, serif",
                      fontWeight: 700,
                      fontSize: "1.0625rem",
                      color: "var(--blue-950)",
                      margin: "0 0 0.35rem 0",
                    }}
                  >
                    Actividad
                  </h2>
                  <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", margin: 0 }}>{period.helpText}</p>
                </div>
                <Suspense fallback={<div style={{ minHeight: 44 }} />}>
                  <ActivityPeriodSelector />
                </Suspense>
              </div>
              <div className="admin-activity-informe-detalle">
                <h3
                  style={{
                    fontFamily: "'Fraunces', Georgia, serif",
                    fontWeight: 700,
                    fontSize: "1.0625rem",
                    color: "var(--blue-950)",
                    margin: "0 0 1rem 0",
                  }}
                >
                  Informe detallado por período
                </h3>
                <div className="admin-activity-detail-bars">
                  <ActivityBars
                    title="Usuarios nuevos"
                    subtitle="Altas de cuenta"
                    counts={usersSeries}
                    labels={axisLabels}
                    barColor="var(--blue-500)"
                  />
                  <ActivityBars
                    title="Reseñas"
                    subtitle="Reseñas publicadas"
                    counts={reviewsSeries}
                    labels={axisLabels}
                    barColor="var(--amber-500)"
                  />
                  <ActivityBars
                    title="Foro — posts"
                    subtitle="Temas nuevos"
                    counts={postsSeries}
                    labels={axisLabels}
                    barColor="#6366f1"
                  />
                  <ActivityBars
                    title="Foro — comentarios"
                    subtitle="Respuestas en hilos"
                    counts={commentsSeries}
                    labels={axisLabels}
                    barColor="var(--gray-500)"
                  />
                  <ActivityBars
                    title="Citas"
                    subtitle="Turnos / citas creadas"
                    counts={appointmentsSeries}
                    labels={axisLabels}
                    barColor="#059669"
                  />
                </div>
              </div>
            </div>
          }
          charts={
            <AdminActivityRecharts
              axisLabels={axisLabels}
              usersSeries={usersSeries}
              reviewsSeries={reviewsSeries}
              postsSeries={postsSeries}
              commentsSeries={commentsSeries}
              appointmentsSeries={appointmentsSeries}
            />
          }
        />
      </div>

      <div className="admin-breakdown-grid">
        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.0625rem", color: "var(--blue-950)", margin: "0 0 1rem 0" }}>
            Usuarios por rol
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {usersByRoleRows.length === 0 ? (
              <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>Sin datos.</p>
            ) : (
              usersByRoleRows.map((row) => (
                <div key={row.role} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9375rem" }}>
                  <span style={{ color: "var(--gray-700)" }}>{roleLabel[row.role] ?? row.role}</span>
                  <strong style={{ color: "var(--blue-950)" }}>{row.n}</strong>
                </div>
              ))
            )}
          </div>
        </div>

        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.0625rem", color: "var(--blue-950)", margin: "0 0 1rem 0" }}>
            Perfiles de oficio por estado
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {profilesByStatusRows.length === 0 ? (
              <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>Sin perfiles.</p>
            ) : (
              profilesByStatusRows.map((row) => (
                <div key={row.status} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9375rem" }}>
                  <span style={{ color: "var(--gray-700)" }}>{statusLabel[row.status] ?? row.status}</span>
                  <strong style={{ color: "var(--blue-950)" }}>{row.n}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <AdminProfesionalesSearch rows={profesionalesForSearch} />
    </div>
  );
}
