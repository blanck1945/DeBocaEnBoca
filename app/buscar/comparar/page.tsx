import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";

function Stars({ value }: { value: number | null }) {
  const n = Math.round(value ?? 0);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: "0.875rem" }}>
      {"★".repeat(n)}
      {"☆".repeat(5 - n)}
    </span>
  );
}

export default async function CompararPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids: raw } = await searchParams;
  const profileIds =
    raw
      ?.split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n) && n > 0)
      .filter((n, i, a) => a.indexOf(n) === i)
      .slice(0, 3) ?? [];

  if (profileIds.length < 2) {
    redirect("/buscar");
  }

  const rows = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      phone: oficioProfiles.phone,
      whatsapp: oficioProfiles.whatsapp,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      userName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
      languages: oficioProfiles.languages,
      priceBand: oficioProfiles.priceBand,
      acceptsUrgent: oficioProfiles.acceptsUrgent,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(and(inArray(oficioProfiles.id, profileIds), eq(oficioProfiles.status, "approved")));

  if (rows.length < 2) {
    notFound();
  }

  const order = new Map(profileIds.map((id, i) => [id, i]));
  const sorted = [...rows].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

  const labels: { key: string; label: string; get: (r: (typeof sorted)[0]) => string }[] = [
    { key: "name", label: "Nombre", get: (r) => r.userName ?? "—" },
    { key: "cat", label: "Rubro", get: (r) => `${r.categoryIcon ?? ""} ${r.categoryName ?? "—"}`.trim() },
    { key: "zone", label: "Zona", get: (r) => r.neighborhoodName ?? "—" },
    { key: "years", label: "Experiencia", get: (r) => (r.yearsExperience != null ? `${r.yearsExperience} años` : "—") },
    { key: "rating", label: "Puntuación", get: (r) => `${r.avgRating?.toFixed(1) ?? "—"} (${r.reviewCount ?? 0} reseñas)` },
    {
      key: "price",
      label: "Precio (orientativo)",
      get: (r) =>
        r.priceBand === "low"
          ? "Económico"
          : r.priceBand === "mid"
            ? "Medio"
            : r.priceBand === "high"
              ? "Premium"
              : "—",
    },
    { key: "lang", label: "Idiomas", get: (r) => r.languages?.trim() || "—" },
    {
      key: "urgent",
      label: "Urgencias",
      get: (r) => (r.acceptsUrgent ? "Sí" : "—"),
    },
    {
      key: "bio",
      label: "Descripción",
      get: (r) => (r.bio && r.bio.length > 220 ? `${r.bio.slice(0, 220)}…` : r.bio ?? "—"),
    },
    { key: "wa", label: "WhatsApp", get: (r) => r.whatsapp ?? "—" },
    { key: "phone", label: "Teléfono", get: (r) => r.phone ?? "—" },
  ];

  return (
    <div style={{ minHeight: "80vh", maxWidth: 1100, margin: "0 auto", padding: "2rem 1.5rem" }}>
      <p style={{ marginBottom: "1rem" }}>
        <Link href="/buscar" style={{ color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}>
          ← Volver a buscar
        </Link>
      </p>
      <h1
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 700,
          fontSize: "1.75rem",
          color: "var(--blue-950)",
          marginBottom: "1.5rem",
        }}
      >
        Comparar profesionales
      </h1>

      <div style={{ overflowX: "auto", border: "1.5px solid var(--gray-200)", borderRadius: 14, background: "#fff" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9375rem" }}>
          <thead>
            <tr style={{ background: "var(--gray-50)" }}>
              <th
                style={{
                  textAlign: "left",
                  padding: "0.75rem 1rem",
                  borderBottom: "1px solid var(--gray-200)",
                  color: "var(--gray-600)",
                  fontWeight: 600,
                }}
              >
                {/* corner */}
              </th>
              {sorted.map((r) => (
                <th
                  key={r.id}
                  style={{
                    textAlign: "left",
                    padding: "0.75rem 1rem",
                    borderBottom: "1px solid var(--gray-200)",
                    minWidth: 200,
                  }}
                >
                  <Link
                    href={`/oficio/${r.id}`}
                    style={{ color: "var(--blue-600)", fontWeight: 700, textDecoration: "none" }}
                  >
                    {r.userName ?? "Profesional"}
                  </Link>
                  <div style={{ marginTop: "0.25rem" }}>
                    <Stars value={r.avgRating} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((row) => (
              <tr key={row.key}>
                <td
                  style={{
                    padding: "0.65rem 1rem",
                    borderBottom: "1px solid var(--gray-100)",
                    color: "var(--gray-600)",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                    verticalAlign: "top",
                  }}
                >
                  {row.label}
                </td>
                {sorted.map((r) => (
                  <td
                    key={r.id}
                    style={{
                      padding: "0.65rem 1rem",
                      borderBottom: "1px solid var(--gray-100)",
                      color: "var(--gray-800)",
                      verticalAlign: "top",
                      lineHeight: 1.45,
                    }}
                  >
                    {row.get(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
