import Link from "next/link";
import { db } from "@/db";
import { neighborhoods, oficioCategories, oficioProfiles, user } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import AdminProfileStatusButtons from "../AdminProfileStatusButtons";

export const dynamic = "force-dynamic";

export default async function AdminPerfilesPendientesPage() {
  const rows = await db
    .select({
      id: oficioProfiles.id,
      createdAt: oficioProfiles.createdAt,
      bio: oficioProfiles.bio,
      userName: user.name,
      userEmail: user.email,
      categoryName: oficioCategories.name,
      neighborhoodName: neighborhoods.name,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(eq(oficioProfiles.status, "pending"))
    .orderBy(desc(oficioProfiles.createdAt));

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
          Perfiles pendientes
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Revisá solicitudes y aprobalas o rechazalas. Los aprobados pasan a búsqueda pública.
        </p>
      </div>

      {rows.length === 0 ? (
        <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem", margin: 0 }}>No hay perfiles pendientes de revisión.</p>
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
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Rubro / barrio</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Alta</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Vista</th>
                <th style={{ padding: "0.75rem 1rem", fontWeight: 600, color: "var(--gray-700)" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid var(--gray-100)", verticalAlign: "top" }}>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <strong style={{ color: "var(--blue-950)", display: "block" }}>{r.userName ?? "—"}</strong>
                    <span style={{ color: "var(--gray-600)", fontSize: "0.8125rem", wordBreak: "break-all" }}>{r.userEmail ?? ""}</span>
                    {r.bio && (
                      <p style={{ margin: "0.35rem 0 0 0", color: "var(--gray-500)", fontSize: "0.75rem", lineHeight: 1.35, maxWidth: 360 }}>
                        {r.bio.length > 160 ? `${r.bio.slice(0, 160)}…` : r.bio}
                      </p>
                    )}
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "var(--gray-700)" }}>
                    {[r.categoryName ?? "—", r.neighborhoodName ?? "—"].join(" · ")}
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "var(--gray-600)", whiteSpace: "nowrap" }}>
                    {r.createdAt
                      ? new Date(r.createdAt).toLocaleDateString("es-AR", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : "—"}
                  </td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <Link
                      href={`/admin/profesional/${r.id}`}
                      style={{ color: "var(--blue-600)", fontWeight: 600, textDecoration: "none", fontSize: "0.8125rem" }}
                    >
                      Ficha CRM
                    </Link>
                    <span style={{ display: "block", fontSize: "0.7rem", color: "var(--gray-400)", marginTop: 4 }}>
                      Datos, reseñas, citas y aprobación
                    </span>
                  </td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <AdminProfileStatusButtons profileId={r.id} />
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
