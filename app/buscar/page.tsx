import { redirect } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, and, like, or, gte, desc, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import SearchInput from "@/app/components/SearchInput";
import CategoryPills from "@/app/components/CategoryPills";

interface SearchParams {
  q?: string;
  categorias?: string;
  barrio?: string;
  minRating?: string;
}

const ALL_CATEGORIES = [
  { label: "Plomería", slug: "plomeria", icon: "🔧" },
  { label: "Gasista", slug: "gasista", icon: "🔥" },
  { label: "Electricidad", slug: "electricidad", icon: "⚡" },
  { label: "Pintura", slug: "pintura", icon: "🖌️" },
  { label: "Personal doméstico", slug: "personal-domestico", icon: "🏠" },
  { label: "Carpintería", slug: "carpinteria", icon: "🪚" },
  { label: "Cerrajería", slug: "cerrajeria", icon: "🔑" },
  { label: "Jardinería", slug: "jardineria", icon: "🌿" },
  { label: "Mudanzas", slug: "mudanzas", icon: "📦" },
  { label: "Albañilería", slug: "albanileria", icon: "🧱" },
];

function Stars({ value }: { value: number | null }) {
  const n = Math.round(value ?? 0);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: "0.875rem" }}>
      {"★".repeat(n)}{"☆".repeat(5 - n)}
    </span>
  );
}

async function getResults(params: SearchParams) {
  const conditions: ReturnType<typeof eq>[] = [eq(oficioProfiles.status, "approved")];

  const categorySlugs = params.categorias?.split(",").filter(Boolean) ?? [];

  if (categorySlugs.length === 1) {
    const cat = await db.query.oficioCategories.findFirst({
      where: eq(oficioCategories.slug, categorySlugs[0]),
    });
    if (cat) conditions.push(eq(oficioProfiles.categoryId, cat.id) as ReturnType<typeof eq>);
  } else if (categorySlugs.length > 1) {
    const cats = await db
      .select({ id: oficioCategories.id })
      .from(oficioCategories)
      .where(inArray(oficioCategories.slug, categorySlugs));
    const ids = cats.map((c) => c.id);
    if (ids.length) conditions.push(inArray(oficioProfiles.categoryId, ids) as unknown as ReturnType<typeof eq>);
  }

  if (params.barrio) {
    const nb = await db.query.neighborhoods.findFirst({
      where: eq(neighborhoods.slug, params.barrio),
    });
    if (nb) conditions.push(eq(oficioProfiles.neighborhoodId, nb.id) as ReturnType<typeof eq>);
  }

  const qFilter = params.q
    ? or(
        like(user.name, `%${params.q}%`),
        like(oficioProfiles.bio, `%${params.q}%`),
      )
    : undefined;

  if (params.minRating) {
    const min = parseFloat(params.minRating);
    if (!isNaN(min)) {
      conditions.push(gte(oficioProfiles.avgRating, min) as ReturnType<typeof eq>);
    }
  }

  return db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      whatsapp: oficioProfiles.whatsapp,
      phone: oficioProfiles.phone,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      userName: user.name,
      userImage: user.image,
      categoryName: oficioCategories.name,
      categorySlug: oficioCategories.slug,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(qFilter ? and(...conditions, qFilter) : and(...conditions))
    .orderBy(desc(oficioProfiles.avgRating));
}

async function getAllNeighborhoods() {
  return db.query.neighborhoods.findMany({ orderBy: (n, { asc }) => [asc(n.name)] });
}

export default async function BuscarPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  const params = await searchParams;
  const [results, allNeighborhoods] = await Promise.all([
    getResults(params),
    getAllNeighborhoods(),
  ]);

  const activeCategorias = params.categorias?.split(",").filter(Boolean) ?? [];
  const activeCategories = ALL_CATEGORIES.filter((c) => activeCategorias.includes(c.slug));

  return (
    <div style={{ minHeight: "80vh" }}>
      {/* Filters header */}
      <div style={{ background: "var(--blue-950)", padding: "1.5rem" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          {/* Search by name */}
          <div style={{ marginBottom: "1rem" }}>
            <SearchInput
              defaultValue={params.q}
              categorias={params.categorias}
              barrio={params.barrio}
              minRating={params.minRating}
            />
          </div>

          {/* Category pills — multi-select */}
          <CategoryPills
            activeCategorias={activeCategorias}
            barrio={params.barrio}
            q={params.q}
            minRating={params.minRating}
          />
        </div>
      </div>

      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "2rem 1.5rem",
          display: "grid",
          gridTemplateColumns: "220px 1fr",
          gap: "2rem",
          alignItems: "start",
        }}
      >
        {/* Sidebar */}
        <aside>
          <div
            style={{
              background: "#fff",
              border: "1.5px solid var(--gray-200)",
              borderRadius: 14,
              padding: "1.25rem",
              position: "sticky",
              top: 80,
            }}
          >
            <p style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--gray-800)", marginBottom: "0.875rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Barrio
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem", maxHeight: 400, overflowY: "auto" }}>
              <Link
                href={(() => { const p = new URLSearchParams(); if (params.categorias) p.set("categorias", params.categorias); if (params.q) p.set("q", params.q); if (params.minRating) p.set("minRating", params.minRating); return `/buscar?${p.toString()}`; })()}
                style={{
                  padding: "0.4rem 0.625rem",
                  borderRadius: 6,
                  fontSize: "0.875rem",
                  textDecoration: "none",
                  background: !params.barrio ? "var(--blue-50)" : "transparent",
                  color: !params.barrio ? "var(--blue-600)" : "var(--gray-700)",
                  fontWeight: !params.barrio ? 600 : 400,
                }}
              >
                Todos los barrios
              </Link>
              {allNeighborhoods.map((nb) => (
                <Link
                  key={nb.slug}
                  href={(() => { const p = new URLSearchParams(); if (params.categorias) p.set("categorias", params.categorias); if (params.q) p.set("q", params.q); if (params.minRating) p.set("minRating", params.minRating); p.set("barrio", nb.slug); return `/buscar?${p.toString()}`; })()}
                  style={{
                    padding: "0.4rem 0.625rem",
                    borderRadius: 6,
                    fontSize: "0.875rem",
                    textDecoration: "none",
                    background: params.barrio === nb.slug ? "var(--blue-50)" : "transparent",
                    color: params.barrio === nb.slug ? "var(--blue-600)" : "var(--gray-700)",
                    fontWeight: params.barrio === nb.slug ? 600 : 400,
                  }}
                >
                  {nb.name}
                </Link>
              ))}
            </div>

            {/* Rating filter */}
            <div style={{ marginTop: "1.25rem", borderTop: "1px solid var(--gray-100)", paddingTop: "1.25rem" }}>
              <p style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--gray-800)", marginBottom: "0.875rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Puntaje mínimo
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem" }}>
                {[
                  { label: "Todos", value: "" },
                  { label: "⭐⭐⭐⭐⭐ 5", value: "5" },
                  { label: "⭐⭐⭐⭐ 4+", value: "4" },
                  { label: "⭐⭐⭐ 3+", value: "3" },
                  { label: "⭐⭐ 2+", value: "2" },
                ].map(({ label, value }) => {
                  const isActive = (params.minRating ?? "") === value;
                  const href = (() => {
                    const p = new URLSearchParams();
                    if (params.categorias) p.set("categorias", params.categorias);
                    if (params.barrio) p.set("barrio", params.barrio);
                    if (params.q) p.set("q", params.q);
                    if (value) p.set("minRating", value);
                    return `/buscar?${p.toString()}`;
                  })();
                  return (
                    <Link
                      key={value}
                      href={href}
                      style={{
                        padding: "0.4rem 0.625rem",
                        borderRadius: 6,
                        fontSize: "0.875rem",
                        textDecoration: "none",
                        background: isActive ? "var(--amber-50, #fffbeb)" : "transparent",
                        color: isActive ? "var(--amber-700, #b45309)" : "var(--gray-700)",
                        fontWeight: isActive ? 600 : 400,
                      }}
                    >
                      {label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div>
          <div style={{ marginBottom: "1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
            <h1 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.5rem", color: "var(--blue-950)" }}>
              {activeCategories.length > 0
                ? activeCategories.map((c) => `${c.icon} ${c.label}`).join(" · ")
                : "Todos los profesionales"}
              {params.barrio && <span style={{ fontWeight: 400, color: "var(--gray-500)", fontSize: "1.125rem" }}> en {params.barrio.replace(/-/g, " ")}</span>}
              {params.q && <span style={{ fontWeight: 400, color: "var(--gray-500)", fontSize: "1.125rem" }}> · "{params.q}"</span>}
            </h1>
            <span style={{ fontSize: "0.875rem", color: "var(--gray-500)" }}>
              {results.length} resultado{results.length !== 1 ? "s" : ""}
            </span>
          </div>

          {results.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "4rem 2rem",
                background: "var(--gray-50)",
                borderRadius: 14,
                border: "1.5px dashed var(--gray-200)",
              }}
            >
              <p style={{ fontSize: "2rem", marginBottom: "0.75rem" }}>🔍</p>
              <p style={{ fontWeight: 600, color: "var(--gray-700)", marginBottom: "0.5rem" }}>
                No encontramos profesionales para esta búsqueda
              </p>
              <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem" }}>
                Probá con otra categoría o barrio
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {results.map((r) => (
                <Link
                  key={r.id}
                  href={`/oficio/${r.id}`}
                  className="result-hover"
                  style={{
                    display: "flex",
                    gap: "1.25rem",
                    padding: "1.25rem 1.5rem",
                    background: "#fff",
                    border: "1.5px solid var(--gray-200)",
                    borderRadius: 14,
                    textDecoration: "none",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
                    alignItems: "center",
                  }}
                >
                  {/* Avatar */}
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      background: "var(--blue-600)",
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
                    {r.userName?.[0]?.toUpperCase() ?? "?"}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
                      <div>
                        <p style={{ fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)" }}>
                          {r.userName ?? "Profesional"}
                        </p>
                        <p style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 500 }}>
                          {r.categoryIcon} {r.categoryName}
                          {r.neighborhoodName && <span style={{ color: "var(--gray-400)" }}> · {r.neighborhoodName}</span>}
                        </p>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <Stars value={r.avgRating} />
                        <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)" }}>
                          {r.reviewCount} reseña{r.reviewCount !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    {r.bio && (
                      <p
                        style={{
                          marginTop: "0.5rem",
                          fontSize: "0.9375rem",
                          color: "var(--gray-600)",
                          lineHeight: 1.5,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {r.bio}
                      </p>
                    )}
                    {r.yearsExperience && (
                      <p style={{ marginTop: "0.375rem", fontSize: "0.8125rem", color: "var(--gray-500)" }}>
                        {r.yearsExperience} año{r.yearsExperience !== 1 ? "s" : ""} de experiencia
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
