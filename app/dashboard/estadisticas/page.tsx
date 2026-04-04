import { redirect } from "next/navigation";
import Link from "next/link";
import { assertProfessionalDashboardOrRedirect } from "@/lib/dashboard-roles";
import { computeEstadisticasData, monthLabel } from "@/lib/dashboard-estadisticas";

export default async function EstadisticasPage() {
  const ctx = await assertProfessionalDashboardOrRedirect();

  const profile = ctx.profile;

  if (!profile || profile.status !== "approved") {
    return (
      <div style={{ padding: "3rem 2rem", textAlign: "center", background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16 }}>
        <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>📊</p>
        <p style={{ color: "var(--gray-500)" }}>Las estadísticas estarán disponibles cuando tu perfil esté aprobado.</p>
      </div>
    );
  }

  const data = await computeEstadisticasData(profile, ctx.session.user.id);
  const {
    monthKeys,
    mentionCount,
    citasPorEstado,
    totalCitas,
    totalReviews: total,
    dist,
    reviewsByMonth,
    maxMonthCount,
    mentionsByMonth,
    maxMentionsMonth,
    citasByMonth,
    maxCitasMonth,
    avgPunt,
    avgCal,
    avgLimp,
  } = data;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
        Resumen de tu actividad: reseñas, foro y citas.
      </p>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "1rem" }}>
        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.25rem", textAlign: "center" }}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--amber-500)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {Number(profile.avgRating ?? 0).toFixed(1)}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Promedio</p>
        </div>
        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.25rem", textAlign: "center" }}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--blue-600)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {total}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Reseñas</p>
        </div>
        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.25rem", textAlign: "center" }}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--blue-700)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {mentionCount}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Menciones en foro</p>
        </div>
        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.25rem", textAlign: "center" }}>
          <p style={{ fontSize: "2rem", fontWeight: 700, color: "var(--gray-700)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {totalCitas}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.5rem", marginBottom: 0 }}>Citas totales</p>
        </div>
      </div>

      {/* Citas por estado */}
      {totalCitas > 0 && (
        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.0625rem", color: "var(--blue-950)", margin: "0 0 1rem 0" }}>
            Citas por estado
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
            <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
              Programadas: <strong>{citasPorEstado.scheduled}</strong>
            </span>
            <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
              Completadas: <strong>{citasPorEstado.completed}</strong>
            </span>
            <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
              Canceladas: <strong>{citasPorEstado.cancelled}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Sub-scores */}
      {(avgPunt != null || avgCal != null || avgLimp != null) && (
        <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.0625rem", color: "var(--blue-950)", margin: "0 0 1rem 0" }}>
            Promedios en reseñas detalladas
          </h2>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", margin: "0 0 0.75rem 0" }}>
            Solo sobre reseñas donde el vecino indicó puntaje (1–5).
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem" }}>
            {avgPunt != null && (
              <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
                Puntualidad: <strong>{avgPunt.toFixed(1)}</strong> ★
              </span>
            )}
            {avgCal != null && (
              <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
                Calidad: <strong>{avgCal.toFixed(1)}</strong> ★
              </span>
            )}
            {avgLimp != null && (
              <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
                Limpieza: <strong>{avgLimp.toFixed(1)}</strong> ★
              </span>
            )}
          </div>
        </div>
      )}

      {/* Reseñas por mes */}
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
        <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.0625rem", color: "var(--blue-950)", margin: "0 0 1rem 0" }}>
          Reseñas por mes (últimos 6 meses)
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {monthKeys.map((ym) => {
            const c = reviewsByMonth[ym] ?? 0;
            return (
              <div key={ym} style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                <span style={{ fontSize: "0.8125rem", color: "var(--gray-500)", width: 72, flexShrink: 0 }}>{monthLabel(ym)}</span>
                <div style={{ flex: 1, height: 10, background: "var(--gray-100)", borderRadius: 4, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${(c / maxMonthCount) * 100}%`,
                      height: "100%",
                      background: "var(--blue-500)",
                      borderRadius: 4,
                      minWidth: c > 0 ? 4 : 0,
                    }}
                  />
                </div>
                <span style={{ fontSize: "0.8125rem", color: "var(--gray-400)", width: 28, textAlign: "right" }}>{c}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Menciones en el foro por mes */}
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
        <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.0625rem", color: "var(--blue-950)", margin: "0 0 1rem 0" }}>
          Menciones en el foro por mes (últimos 6 meses)
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {monthKeys.map((ym) => {
            const c = mentionsByMonth[ym] ?? 0;
            return (
              <div key={ym} style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                <span style={{ fontSize: "0.8125rem", color: "var(--gray-500)", width: 72, flexShrink: 0 }}>{monthLabel(ym)}</span>
                <div style={{ flex: 1, height: 10, background: "var(--gray-100)", borderRadius: 4, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${(c / maxMentionsMonth) * 100}%`,
                      height: "100%",
                      background: "#7c3aed",
                      borderRadius: 4,
                      minWidth: c > 0 ? 4 : 0,
                    }}
                  />
                </div>
                <span style={{ fontSize: "0.8125rem", color: "var(--gray-400)", width: 28, textAlign: "right" }}>{c}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Citas por mes */}
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
        <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.0625rem", color: "var(--blue-950)", margin: "0 0 1rem 0" }}>
          Citas por mes (últimos 6 meses)
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {monthKeys.map((ym) => {
            const c = citasByMonth[ym] ?? 0;
            return (
              <div key={ym} style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
                <span style={{ fontSize: "0.8125rem", color: "var(--gray-500)", width: 72, flexShrink: 0 }}>{monthLabel(ym)}</span>
                <div style={{ flex: 1, height: 10, background: "var(--gray-100)", borderRadius: 4, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${(c / maxCitasMonth) * 100}%`,
                      height: "100%",
                      background: "#059669",
                      borderRadius: 4,
                      minWidth: c > 0 ? 4 : 0,
                    }}
                  />
                </div>
                <span style={{ fontSize: "0.8125rem", color: "var(--gray-400)", width: 28, textAlign: "right" }}>{c}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Distribución estrellas */}
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.75rem", display: "flex", gap: "2rem", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ textAlign: "center", minWidth: 100 }}>
          <p style={{ fontSize: "2.5rem", fontWeight: 700, color: "var(--amber-500)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1, margin: 0 }}>
            {Number(profile.avgRating ?? 0).toFixed(1)}
          </p>
          <p style={{ fontSize: "1.125rem", color: "var(--amber-500)", letterSpacing: 2, margin: "0.25rem 0 0 0" }}>
            {"★".repeat(Math.round(profile.avgRating ?? 0))}
            {"☆".repeat(5 - Math.round(profile.avgRating ?? 0))}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.35rem", marginBottom: 0 }}>{total} reseña{total !== 1 ? "s" : ""}</p>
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

      <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", margin: 0 }}>
        <Link href="/dashboard/resenas" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
          Ver todas las reseñas
        </Link>
        {" · "}
        <Link href="/dashboard/menciones" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
          Menciones por nombre
        </Link>
        {" · "}
        <Link href="/dashboard/calendario" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
          Calendario
        </Link>
      </p>
    </div>
  );
}
