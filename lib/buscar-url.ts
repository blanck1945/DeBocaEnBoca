/** Parámetros de búsqueda soportados en `/buscar` (query string). */
export type BuscarQuery = {
  q?: string;
  categorias?: string;
  /** Un solo barrio (compatibilidad) */
  barrio?: string;
  /** Varios barrios, CSV de slugs */
  barrios?: string;
  minRating?: string;
  minYears?: string;
  maxYears?: string;
  jurisd?: string;
  sort?: string;
  priceBand?: string;
  lang?: string;
  urgent?: string;
  /** Hasta 3 ids para comparar (CSV) */
  compare?: string;
  nearLat?: string;
  nearLng?: string;
  radiusKm?: string;
  /** Página (1-based) */
  page?: string;
  /** Resultados por página: 10, 20 o 50 */
  per?: string;
};

function mergeBuscarParams(
  current: Record<string, string | undefined>,
  patch: Record<string, string | undefined | null>,
): Record<string, string | undefined> {
  const merged = { ...current, ...patch } as Record<string, string | undefined | null>;
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) delete merged[k];
  }
  return merged as Record<string, string | undefined>;
}

function buscarParamsToSearchString(merged: Record<string, string | undefined>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== null && v !== "") p.set(k, v);
  }
  return p.toString();
}

export function buildBuscarHref(
  current: Record<string, string | undefined>,
  patch: Record<string, string | undefined | null>,
): string {
  const merged = mergeBuscarParams(current, patch);
  const s = buscarParamsToSearchString(merged);
  return s ? `/buscar?${s}` : "/buscar";
}

/** Misma query que `/buscar` pero ruta `/buscar/cerca` (ubicación + radio). */
export function buildBuscarCercaHref(
  current: Record<string, string | undefined>,
  patch: Record<string, string | undefined | null>,
): string {
  const merged = mergeBuscarParams(current, patch);
  const s = buscarParamsToSearchString(merged);
  return s ? `/buscar/cerca?${s}` : "/buscar/cerca";
}

/** Misma URL que `buildBuscarHref` pero vuelve a la página 1 (al cambiar filtros). */
export function buildBuscarFilterHref(
  flat: Record<string, string | undefined>,
  patch: Record<string, string | undefined | null>,
) {
  return buildBuscarHref(flat, { ...patch, page: null });
}
