import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import { db } from "@/db";
import {
  communityProfessionalSuggestions,
  userFavoriteProfiles,
  oficioCategories,
  neighborhoods,
} from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { auth } from "@/lib/auth";
import SearchInput from "@/app/components/SearchInput";
import CategoryPills from "@/app/components/CategoryPills";
import {
  queryBuscarResults,
  buscarParamsRecord,
  selectedNeighborhoodSlugs,
  parseBuscarPagination,
  type BuscarSearchParams,
} from "@/lib/buscar-query";
import { BuscarCompareProvider } from "./BuscarCompareContext";
import BuscarFilterLink from "./BuscarFilterLink";
import { approximateNeighborhoodCentroid } from "@/lib/neighborhood-geo";
import BuscarCompareBar from "./BuscarCompareBar";
import BuscarResultCard from "./BuscarResultCard";
import BuscarBarrioPicker from "./BuscarBarrioPicker";
import BuscarMapaClient from "./BuscarMapaClient";
import BuscarPaginationBar from "./BuscarPaginationBar";
import BuscarCercaModal from "./BuscarCercaModal";
import type { MarkerPoint } from "./BuscarMapa";

interface SearchParams extends BuscarSearchParams {
  compare?: string;
  nearLat?: string;
  nearLng?: string;
  radiusKm?: string;
  page?: string;
  per?: string;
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
  { label: "Herrería", slug: "herreria", icon: "⚙️" },
  { label: "Vidriería", slug: "vidrieria", icon: "🪟" },
  { label: "Techista", slug: "techista", icon: "🔨" },
];

async function getCommunityRecommendations() {
  return db
    .select({
      id: communityProfessionalSuggestions.id,
      professionalName: communityProfessionalSuggestions.professionalName,
      status: communityProfessionalSuggestions.status,
      createdAt: communityProfessionalSuggestions.createdAt,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(communityProfessionalSuggestions)
    .leftJoin(oficioCategories, eq(communityProfessionalSuggestions.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(communityProfessionalSuggestions.neighborhoodId, neighborhoods.id))
    .where(inArray(communityProfessionalSuggestions.status, ["pending", "emailed"]))
    .orderBy(desc(communityProfessionalSuggestions.createdAt))
    .limit(48);
}

async function getFavoriteSet(userId: string): Promise<Set<number>> {
  const rows = await db
    .select({ id: userFavoriteProfiles.oficioProfileId })
    .from(userFavoriteProfiles)
    .where(eq(userFavoriteProfiles.userId, userId));
  return new Set(rows.map((r) => r.id));
}

export default async function BuscarPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const userId = session?.user?.id ?? null;

  const [allResults, allNeighborhoods, communityRecs, favoriteSet] = await Promise.all([
    queryBuscarResults(params),
    db.query.neighborhoods.findMany({
      orderBy: (n, { asc }) => [asc(n.jurisdiction), asc(n.name)],
    }),
    getCommunityRecommendations(),
    userId ? getFavoriteSet(userId) : Promise.resolve(new Set<number>()),
  ]);

  const flat = buscarParamsRecord(params);
  const total = allResults.length;
  const { page, perPage, pagedStart, pagedEnd } = parseBuscarPagination(params, total);
  const maxPage = Math.max(1, Math.ceil(total / perPage) || 1);
  const pagedResults = allResults.slice((page - 1) * perPage, page * perPage);

  const searchBase: Record<string, string | undefined> = { ...flat };
  delete searchBase.q;

  const selectedNb = selectedNeighborhoodSlugs(params);
  const zoneDisplayNames = selectedNb.map(
    (slug) => allNeighborhoods.find((n) => n.slug === slug)?.name ?? slug.replace(/-/g, " "),
  );
  const zoneSnippet = selectedNb.length === 0 ? null : zoneDisplayNames.join(" · ");

  const compareParam =
    typeof params.compare === "string"
      ? params.compare
      : Array.isArray(params.compare)
        ? params.compare[0]
        : undefined;

  const nbListForPicker = allNeighborhoods.map((n) => ({
    slug: n.slug,
    name: n.name,
    jurisdiction: n.jurisdiction,
  }));

  const mapMarkers: MarkerPoint[] = [];
  for (const r of allResults) {
    let lat = r.workLatitude ?? r.nbLat;
    let lng = r.workLongitude ?? r.nbLng;
    if (lat == null || lng == null) {
      if (r.neighborhoodSlug) {
        const j = r.neighborhoodJurisdiction ?? "caba";
        const c = approximateNeighborhoodCentroid(r.neighborhoodSlug, j);
        lat = c.latitude;
        lng = c.longitude;
      } else {
        continue;
      }
    }
    mapMarkers.push({
      id: r.id,
      lat,
      lng,
      title: r.userName ?? "Profesional",
      bio: r.bio,
      categoryName: r.categoryName,
      categoryIcon: r.categoryIcon,
      neighborhoodName: r.neighborhoodName,
      avgRating: r.avgRating,
      reviewCount: r.reviewCount,
    });
  }

  const activeCategorias = params.categorias?.split(",").filter(Boolean) ?? [];
  const activeCategories = ALL_CATEGORIES.filter((c) => activeCategorias.includes(c.slug));

  return (
    <BuscarCompareProvider initialCompare={compareParam}>
    <div style={{ minHeight: "80vh", paddingBottom: "4rem" }}>
      <div style={{ background: "var(--blue-950)", padding: "1.5rem" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div style={{ marginBottom: "1rem" }}>
            <SearchInput defaultValue={params.q} baseParams={searchBase} />
          </div>
          <CategoryPills activeCategorias={activeCategorias} baseParams={searchBase} />
        </div>
      </div>

      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "2rem 1.5rem",
          display: "grid",
          gridTemplateColumns: "240px 1fr",
          gap: "2rem",
          alignItems: "start",
        }}
      >
        <aside>
          <div
            style={{
              background: "#fff",
              border: "1.5px solid var(--gray-200)",
              borderRadius: 14,
              padding: "1.25rem",
              position: "sticky",
              top: 80,
              maxHeight: "calc(100vh - 100px)",
              overflowY: "auto",
            }}
          >
            <p
              style={{
                fontWeight: 700,
                fontSize: "0.875rem",
                color: "var(--gray-800)",
                marginBottom: "0.875rem",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Zona (varias)
            </p>
            <Suspense
              fallback={
                <div style={{ color: "var(--gray-400)", fontSize: "0.875rem" }}>Cargando zonas…</div>
              }
            >
              <BuscarBarrioPicker allNeighborhoods={nbListForPicker} flatParams={flat} />
            </Suspense>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Distancia
              </p>
              <Suspense
                fallback={<div style={{ color: "var(--gray-400)", fontSize: "0.875rem" }}>Cargando…</div>}
              >
                {params.nearLat && params.nearLng ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <p style={{ fontSize: "0.8125rem", color: "var(--gray-700)", margin: 0 }}>
                      Filtrando por distancia ({params.radiusKm ?? "5"} km)
                    </p>
                    <BuscarCercaModal
                      flatParams={flat}
                      triggerLabel="Cambiar ubicación"
                      triggerVariant="link"
                    />
                    <BuscarFilterLink
                      flat={flat}
                      patch={{ nearLat: null, nearLng: null, radiusKm: null }}
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--blue-600)",
                        textDecoration: "none",
                      }}
                    >
                      Quitar filtro de distancia
                    </BuscarFilterLink>
                  </div>
                ) : (
                  <BuscarCercaModal flatParams={flat} triggerLabel="Buscar cerca de tu ubicación" triggerVariant="cta" />
                )}
              </Suspense>
            </div>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Jurisdicción
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem" }}>
                {[
                  { label: "Todas", value: null as string | null },
                  { label: "CABA", value: "caba" },
                  { label: "Prov. Buenos Aires", value: "pba" },
                ].map(({ label, value }) => {
                  const active = (params.jurisd ?? "") === (value ?? "");
                  return (
                    <BuscarFilterLink
                      key={label}
                      flat={flat}
                      patch={{ jurisd: value === null ? null : value }}
                      style={{
                        padding: "0.4rem 0.625rem",
                        borderRadius: 6,
                        fontSize: "0.875rem",
                        textDecoration: "none",
                        background: active ? "var(--blue-50)" : "transparent",
                        color: active ? "var(--blue-600)" : "var(--gray-700)",
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {label}
                    </BuscarFilterLink>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Ordenar por
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem" }}>
                {[
                  { label: "Mejor puntuación", value: "rating" },
                  { label: "Más reseñas", value: "reviews" },
                  { label: "Más recientes", value: "newest" },
                ].map(({ label, value }) => {
                  const active = (params.sort ?? "rating") === value;
                  return (
                    <BuscarFilterLink
                      key={value}
                      flat={flat}
                      patch={{ sort: value === "rating" ? null : value }}
                      style={{
                        padding: "0.4rem 0.625rem",
                        borderRadius: 6,
                        fontSize: "0.875rem",
                        textDecoration: "none",
                        background: active ? "var(--blue-50)" : "transparent",
                        color: active ? "var(--blue-600)" : "var(--gray-700)",
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {label}
                    </BuscarFilterLink>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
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
                  return (
                    <BuscarFilterLink
                      key={value || "all"}
                      flat={flat}
                      patch={{ minRating: value || null }}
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
                    </BuscarFilterLink>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Experiencia (años)
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem" }}>
                {[
                  { label: "Sin filtro", patch: { minYears: null, maxYears: null } },
                  { label: "1+ años", patch: { minYears: "1", maxYears: null } },
                  { label: "5+ años", patch: { minYears: "5", maxYears: null } },
                  { label: "10+ años", patch: { minYears: "10", maxYears: null } },
                  { label: "Hasta 5 años", patch: { minYears: null, maxYears: "5" } },
                ].map((row) => {
                  const active =
                    (params.minYears ?? "") === (row.patch.minYears ?? "") &&
                    (params.maxYears ?? "") === (row.patch.maxYears ?? "");
                  return (
                    <BuscarFilterLink
                      key={row.label}
                      flat={flat}
                      patch={row.patch}
                      style={{
                        padding: "0.4rem 0.625rem",
                        borderRadius: 6,
                        fontSize: "0.875rem",
                        textDecoration: "none",
                        background: active ? "var(--blue-50)" : "transparent",
                        color: active ? "var(--blue-600)" : "var(--gray-700)",
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {row.label}
                    </BuscarFilterLink>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Precio orientativo
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem" }}>
                {[
                  { label: "Todos", value: null as string | null },
                  { label: "Económico", value: "low" },
                  { label: "Medio", value: "mid" },
                  { label: "Premium", value: "high" },
                ].map(({ label, value }) => {
                  const active = (params.priceBand ?? "") === (value ?? "");
                  return (
                    <BuscarFilterLink
                      key={label}
                      flat={flat}
                      patch={{ priceBand: value }}
                      style={{
                        padding: "0.4rem 0.625rem",
                        borderRadius: 6,
                        fontSize: "0.875rem",
                        textDecoration: "none",
                        background: active ? "var(--blue-50)" : "transparent",
                        color: active ? "var(--blue-600)" : "var(--gray-700)",
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {label}
                    </BuscarFilterLink>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Idioma
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem" }}>
                {[
                  { label: "Todos", value: null as string | null },
                  { label: "Inglés (en)", value: "en" },
                  { label: "Portugués (pt)", value: "pt" },
                ].map(({ label, value }) => {
                  const active = (params.lang ?? "") === (value ?? "");
                  return (
                    <BuscarFilterLink
                      key={label}
                      flat={flat}
                      patch={{ lang: value }}
                      style={{
                        padding: "0.4rem 0.625rem",
                        borderRadius: 6,
                        fontSize: "0.875rem",
                        textDecoration: "none",
                        background: active ? "var(--blue-50)" : "transparent",
                        color: active ? "var(--blue-600)" : "var(--gray-700)",
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {label}
                    </BuscarFilterLink>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                marginTop: "1.25rem",
                borderTop: "1px solid var(--gray-100)",
                paddingTop: "1.25rem",
              }}
            >
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "var(--gray-800)",
                  marginBottom: "0.875rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Urgencia
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.125rem" }}>
                <BuscarFilterLink
                  flat={flat}
                  patch={{ urgent: null }}
                  style={{
                    padding: "0.4rem 0.625rem",
                    borderRadius: 6,
                    fontSize: "0.875rem",
                    textDecoration: "none",
                    background: !params.urgent ? "var(--blue-50)" : "transparent",
                    color: !params.urgent ? "var(--blue-600)" : "var(--gray-700)",
                    fontWeight: !params.urgent ? 600 : 400,
                  }}
                >
                  Todos
                </BuscarFilterLink>
                <BuscarFilterLink
                  flat={flat}
                  patch={{ urgent: "1" }}
                  style={{
                    padding: "0.4rem 0.625rem",
                    borderRadius: 6,
                    fontSize: "0.875rem",
                    textDecoration: "none",
                    background: params.urgent === "1" ? "var(--blue-50)" : "transparent",
                    color: params.urgent === "1" ? "var(--blue-600)" : "var(--gray-700)",
                    fontWeight: params.urgent === "1" ? 600 : 400,
                  }}
                >
                  Acepta trabajos urgentes
                </BuscarFilterLink>
              </div>
            </div>
          </div>
        </aside>

        <div>
          <div
            style={{
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "0.5rem",
            }}
          >
            <h1
              style={{
                fontFamily: "'Fraunces', Georgia, serif",
                fontWeight: 700,
                fontSize: "1.5rem",
                color: "var(--blue-950)",
              }}
            >
              {activeCategories.length > 0
                ? activeCategories.map((c) => `${c.icon} ${c.label}`).join(" · ")
                : "Todos los profesionales"}
              {zoneSnippet && (
                <span style={{ fontWeight: 400, color: "var(--gray-500)", fontSize: "1.125rem" }}>
                  {" "}
                  en {zoneSnippet}
                </span>
              )}
              {params.q && (
                <span style={{ fontWeight: 400, color: "var(--gray-500)", fontSize: "1.125rem" }}>
                  {" "}
                  · &quot;{params.q}&quot;
                </span>
              )}
            </h1>
            <div style={{ textAlign: "right", fontSize: "0.875rem", color: "var(--gray-500)" }}>
              {total === 0 ? (
                <span>0 resultados</span>
              ) : (
                <>
                  <span>
                    Mostrando {pagedStart}–{pagedEnd} de {total} resultado{total !== 1 ? "s" : ""}
                  </span>
                  {maxPage > 1 && (
                    <span style={{ display: "block", marginTop: 4 }}>
                      Página {page} de {maxPage}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <BuscarPaginationBar
            flat={flat}
            total={total}
            perPage={perPage}
            page={page}
            maxPage={maxPage}
            marginBottom="1.25rem"
          />

          {mapMarkers.length > 0 && <BuscarMapaClient markers={mapMarkers} />}

          {total === 0 ? (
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
            <Suspense fallback={<div style={{ color: "var(--gray-500)" }}>Cargando resultados…</div>}>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {pagedResults.map((r) => (
                  <BuscarResultCard
                    key={r.id}
                    r={{
                      id: r.id,
                      bio: r.bio,
                      yearsExperience: r.yearsExperience,
                      avgRating: r.avgRating,
                      reviewCount: r.reviewCount,
                      userName: r.userName,
                      categoryName: r.categoryName,
                      categoryIcon: r.categoryIcon,
                      neighborhoodName: r.neighborhoodName,
                      featured:
                        r.featuredUntil != null &&
                        r.featuredUntil instanceof Date &&
                        r.featuredUntil.getTime() > Date.now(),
                    }}
                    favoriteInitial={favoriteSet.has(r.id)}
                    serverLoggedIn={!!userId}
                  />
                ))}
              </div>
            </Suspense>
          )}
          <BuscarPaginationBar
            flat={flat}
            total={total}
            perPage={perPage}
            page={page}
            maxPage={maxPage}
            marginTop="1.5rem"
          />
        </div>
      </div>

      <Suspense fallback={null}>
        <BuscarCompareBar />
      </Suspense>

      {communityRecs.length > 0 && (
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 1.5rem 2.5rem" }}>
          <h2
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "1.25rem",
              color: "var(--blue-950)",
              marginBottom: "1rem",
            }}
          >
            Recomendados por la comunidad
          </h2>
          <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", margin: "0 0 1rem 0" }}>
            Profesionales sugeridos por vecinos; aún no tienen ficha verificada en el directorio.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {communityRecs.map((c) => (
              <div
                key={c.id}
                style={{
                  display: "flex",
                  gap: "1rem",
                  padding: "1rem 1.25rem",
                  background: "#faf5ff",
                  border: "1.5px solid #e9d5ff",
                  borderRadius: 14,
                  alignItems: "flex-start",
                }}
              >
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    color: "#7c3aed",
                    background: "#f3e8ff",
                    padding: "0.25rem 0.5rem",
                    borderRadius: 6,
                    flexShrink: 0,
                  }}
                >
                  Recomendado
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontWeight: 700,
                      fontSize: "1rem",
                      color: "var(--blue-950)",
                      margin: "0 0 0.25rem 0",
                    }}
                  >
                    {c.professionalName}
                  </p>
                  <p style={{ fontSize: "0.875rem", color: "var(--gray-600)", margin: 0 }}>
                    {c.categoryIcon && c.categoryName ? `${c.categoryIcon} ${c.categoryName}` : "Rubro a confirmar"}
                    {c.neighborhoodName && (
                      <span style={{ color: "var(--gray-400)" }}> · {c.neighborhoodName}</span>
                    )}
                  </p>
                </div>
                <Link
                  href="/registrar/oficio"
                  style={{
                    fontSize: "0.8125rem",
                    fontWeight: 600,
                    color: "var(--blue-600)",
                    textDecoration: "none",
                    flexShrink: 0,
                    alignSelf: "center",
                  }}
                >
                  ¿Sos vos? Registrate
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    </BuscarCompareProvider>
  );
}
