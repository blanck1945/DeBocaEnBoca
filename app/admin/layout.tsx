import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getAdminContext } from "@/lib/admin-auth";
import { isReviewMediationEnabled } from "@/lib/review-mediation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAdminContext();
  if (!ctx) {
    const session = await auth.api.getSession({ headers: await headers() });
    redirect(session ? "/" : "/login");
  }

  return (
    <div style={{ minHeight: "calc(100dvh - 64px)", background: "var(--gray-50)" }}>
      <header
        style={{
          background: "#fff",
          borderBottom: "1.5px solid var(--gray-200)",
          position: "sticky",
          top: 64,
          zIndex: 35,
        }}
      >
        <div style={{ maxWidth: 1360, margin: "0 auto", padding: "0.75rem 1.5rem", display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem", minWidth: 0 }}>
            <span
              style={{
                fontFamily: "'Fraunces', Georgia, serif",
                fontWeight: 700,
                fontSize: "1.0625rem",
                color: "var(--blue-950)",
                letterSpacing: "-0.02em",
              }}
            >
              Administración
            </span>
            <span style={{ fontSize: "0.75rem", color: "var(--gray-500)", fontWeight: 500 }}>Panel CRM · uso interno</span>
          </div>
          <nav style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
            <Link
              href="/admin"
              style={{
                fontSize: "0.9375rem",
                fontWeight: 600,
                color: "var(--blue-600)",
                textDecoration: "none",
              }}
            >
              Métricas
            </Link>
            <Link
              href="/admin/perfiles-pendientes"
              style={{
                fontSize: "0.9375rem",
                fontWeight: 600,
                color: "var(--blue-600)",
                textDecoration: "none",
              }}
            >
              Pendientes
            </Link>
            <Link
              href="/admin/resenas-moderacion"
              style={{
                fontSize: "0.9375rem",
                fontWeight: 600,
                color: "var(--blue-600)",
                textDecoration: "none",
              }}
            >
              Reseñas moderación
            </Link>
            {isReviewMediationEnabled() && (
              <Link
                href="/admin/mediation"
                style={{
                  fontSize: "0.9375rem",
                  fontWeight: 600,
                  color: "var(--blue-600)",
                  textDecoration: "none",
                }}
              >
                Mediación
              </Link>
            )}
          </nav>
          <span style={{ flex: 1 }} />
          <Link
            href="/"
            style={{
              fontSize: "0.875rem",
              color: "var(--gray-600)",
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            Volver al sitio
          </Link>
        </div>
      </header>
      <div style={{ maxWidth: 1360, margin: "0 auto", padding: "2rem 1.5rem 2.5rem" }}>{children}</div>
    </div>
  );
}
