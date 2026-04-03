/**
 * Parámetros y helpers de /buscar sin dependencia de DB (seguro para importar en cliente).
 */

export type BuscarSearchParams = {
  q?: string;
  categorias?: string;
  barrio?: string;
  barrios?: string;
  minRating?: string;
  minYears?: string;
  maxYears?: string;
  jurisd?: string;
  sort?: string;
  priceBand?: string;
  lang?: string;
  urgent?: string;
  nearLat?: string;
  nearLng?: string;
  radiusKm?: string;
  page?: string;
  per?: string;
};

export const BUSCAR_PER_PAGE_OPTIONS = [10, 20, 50] as const;
export type BuscarPerPage = (typeof BUSCAR_PER_PAGE_OPTIONS)[number];

export function parseBuscarPerPage(raw: string | undefined): BuscarPerPage {
  const n = parseInt(raw ?? "", 10);
  if (n === 10 || n === 20 || n === 50) return n;
  return 20;
}

/** Página y tamaño; `page` se ajusta si queda fuera de rango. */
export function parseBuscarPagination(
  params: BuscarSearchParams,
  total: number,
): {
  page: number;
  perPage: BuscarPerPage;
  pagedStart: number;
  pagedEnd: number;
} {
  const perPage = parseBuscarPerPage(params.per);
  const requested = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const maxPage = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(requested, maxPage);
  const pagedStart = total === 0 ? 0 : (page - 1) * perPage + 1;
  const pagedEnd = Math.min(page * perPage, total);
  return { page, perPage, pagedStart, pagedEnd };
}

export function selectedNeighborhoodSlugs(p: BuscarSearchParams): string[] {
  const fromCsv = p.barrios?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const legacy = p.barrio ? [p.barrio] : [];
  return [...new Set([...fromCsv, ...legacy])];
}

/** Serializa params actuales de búsqueda para armar hrefs (solo valores definidos). */
export function buscarParamsRecord(p: BuscarSearchParams & { compare?: string }): Record<string, string | undefined> {
  return {
    q: p.q,
    categorias: p.categorias,
    barrio: p.barrio,
    barrios: p.barrios,
    minRating: p.minRating,
    minYears: p.minYears,
    maxYears: p.maxYears,
    jurisd: p.jurisd,
    sort: p.sort,
    priceBand: p.priceBand,
    lang: p.lang,
    urgent: p.urgent,
    compare: p.compare,
    nearLat: p.nearLat,
    nearLng: p.nearLng,
    radiusKm: p.radiusKm,
    page: p.page,
    per: p.per,
  };
}
