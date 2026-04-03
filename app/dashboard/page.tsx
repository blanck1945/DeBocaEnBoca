import { redirect } from "next/navigation";
import Link from "next/link";
import { getDashboardContext } from "@/lib/dashboard-data";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods } from "@/db/schema";
import { eq } from "drizzle-orm";

function Stars({ value }: { value: number | null }) {
  const n = Math.round(value ?? 0);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: "1.125rem", letterSpacing: 2 }}>
      {"★".repeat(n)}{"☆".repeat(5 - n)}
    </span>
  );
}

export default async function DashboardPage() {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");

  const { session } = ctx;

  const profile = ctx.profile
    ? (
        await db
          .select({
            id: oficioProfiles.id,
            status: oficioProfiles.status,
            avgRating: oficioProfiles.avgRating,
            reviewCount: oficioProfiles.reviewCount,
            categoryName: oficioCategories.name,
            categoryIcon: oficioCategories.icon,
            neighborhoodName: neighborhoods.name,
            createdAt: oficioProfiles.createdAt,
          })
          .from(oficioProfiles)
          .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
          .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
          .where(eq(oficioProfiles.id, ctx.profile.id))
      )[0]
    : undefined;

  const userName = session.user.name;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

      {/* Saludo */}
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "linear-gradient(135deg, var(--blue-600), var(--blue-800))",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.25rem",
            flexShrink: 0,
          }}
        >
          {userName?.[0]?.toUpperCase() ?? "?"}
        </div>
        <div>
          <p style={{ fontWeight: 700, fontSize: "1.125rem", color: "var(--blue-950)" }}>
            Hola, {userName?.split(" ")[0]}
          </p>
          <p style={{ fontSize: "0.875rem", color: "var(--gray-500)" }}>
            {profile
              ? `${profile.categoryIcon ?? ""} ${profile.categoryName ?? ""}${profile.neighborhoodName ? ` · 📍 ${profile.neighborhoodName}` : ""}`
              : "Todavía no publicaste tu oficio"}
          </p>
        </div>
      </div>

      {/* Sin perfil */}
      {!profile && (
        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 16,
            padding: "3rem 2rem",
            textAlign: "center",
            boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
          }}
        >
          <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>🪛</div>
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.25rem", color: "var(--blue-950)", marginBottom: "0.5rem" }}>
            Todavía no publicaste tu oficio
          </h2>
          <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem", marginBottom: "1.5rem" }}>
            Completá tu perfil para que los vecinos de CABA puedan encontrarte.
          </p>
          <Link
            href="/registrar/oficio"
            style={{ display: "inline-block", padding: "0.75rem 1.75rem", background: "var(--blue-600)", color: "#fff", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}
          >
            Publicar mi oficio →
          </Link>
        </div>
      )}

      {/* Banners de estado */}
      {profile?.status === "pending" && (
        <div style={{ padding: "1.125rem 1.5rem", background: "#fffbeb", border: "1.5px solid #fcd34d", borderRadius: 12, display: "flex", gap: "0.875rem" }}>
          <span style={{ fontSize: "1.375rem", flexShrink: 0 }}>⏳</span>
          <div>
            <p style={{ fontWeight: 700, color: "#92400e", marginBottom: "0.25rem" }}>Tu perfil está en revisión</p>
            <p style={{ fontSize: "0.875rem", color: "#a16207" }}>Lo revisamos en las próximas 24 a 48 horas. Te avisamos por email.</p>
          </div>
        </div>
      )}

      {profile?.status === "approved" && (
        <div style={{ padding: "1.125rem 1.5rem", background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <div style={{ display: "flex", gap: "0.875rem", alignItems: "center" }}>
            <span style={{ fontSize: "1.375rem" }}>✅</span>
            <div>
              <p style={{ fontWeight: 700, color: "#166534" }}>Tu perfil está activo</p>
              <p style={{ fontSize: "0.875rem", color: "#15803d" }}>Los vecinos de CABA ya pueden encontrarte.</p>
            </div>
          </div>
          <Link href={`/oficio/${profile.id}`} style={{ padding: "0.5rem 1.25rem", borderRadius: 8, background: "#16a34a", color: "#fff", textDecoration: "none", fontWeight: 600, fontSize: "0.875rem", flexShrink: 0 }}>
            Ver mi perfil →
          </Link>
        </div>
      )}

      {profile?.status === "rejected" && (
        <div style={{ padding: "1.125rem 1.5rem", background: "#fef2f2", border: "1.5px solid #fca5a5", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <div style={{ display: "flex", gap: "0.875rem", alignItems: "flex-start" }}>
            <span style={{ fontSize: "1.375rem" }}>❌</span>
            <div>
              <p style={{ fontWeight: 700, color: "#991b1b" }}>Tu perfil fue rechazado</p>
              <p style={{ fontSize: "0.875rem", color: "#b91c1c" }}>Revisá los datos y volvé a enviar.</p>
            </div>
          </div>
          <Link href="/registrar/oficio" style={{ padding: "0.5rem 1.25rem", borderRadius: 8, background: "#dc2626", color: "#fff", textDecoration: "none", fontWeight: 600, fontSize: "0.875rem" }}>
            Volver a registrar
          </Link>
        </div>
      )}

      {/* Stats — solo aprobado */}
      {profile?.status === "approved" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
            <p style={{ fontSize: "2.25rem", fontWeight: 700, color: "var(--amber-500)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1 }}>
              {Number(profile.avgRating ?? 0).toFixed(1)}
            </p>
            <Stars value={profile.avgRating} />
            <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.375rem" }}>Calificación promedio</p>
          </div>
          <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.5rem", textAlign: "center" }}>
            <p style={{ fontSize: "2.25rem", fontWeight: 700, color: "var(--blue-600)", fontFamily: "'Fraunces', Georgia, serif", lineHeight: 1 }}>
              {profile.reviewCount ?? 0}
            </p>
            <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.875rem" }}>
              {profile.reviewCount === 1 ? "Reseña recibida" : "Reseñas recibidas"}
            </p>
          </div>
        </div>
      )}

      {/* Quick links */}
      {profile && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.75rem" }}>
          {[
            { href: "/dashboard/estadisticas", icon: "📊", label: "Estadísticas" },
            { href: "/dashboard/resenas", icon: "⭐", label: "Ver reseñas" },
            { href: "/dashboard/menciones", icon: "💬", label: "Menciones en el foro" },
            { href: "/dashboard/calendario", icon: "📅", label: "Mi calendario" },
            { href: "/dashboard/configuracion", icon: "⚙️", label: "Configuración" },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.625rem",
                padding: "0.875rem 1rem",
                background: "#fff",
                border: "1.5px solid var(--gray-200)",
                borderRadius: 12,
                textDecoration: "none",
                color: "var(--gray-700)",
                fontWeight: 600,
                fontSize: "0.9375rem",
              }}
            >
              <span>{l.icon}</span> {l.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
