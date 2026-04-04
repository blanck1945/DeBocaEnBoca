import { NextResponse } from "next/server";
import { queryBuscarResults } from "@/lib/buscar-query";
import type { BuscarSearchParams } from "@/lib/buscar-params";
import { parseBuscarPagination } from "@/lib/buscar-params";
import { addMapLatLng } from "@/lib/buscar-map-coords";

const SEARCH_KEYS: (keyof BuscarSearchParams)[] = [
  "q",
  "categorias",
  "barrio",
  "barrios",
  "minRating",
  "minYears",
  "maxYears",
  "jurisd",
  "sort",
  "priceBand",
  "lang",
  "urgent",
  "nearLat",
  "nearLng",
  "radiusKm",
  "page",
  "per",
];

/** Misma lógica que /buscar (web), con paginación. Para la app mobile y clientes JSON. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const params: BuscarSearchParams = {};
  for (const k of SEARCH_KEYS) {
    const v = url.searchParams.get(k);
    if (v !== null && v !== "") params[k] = v;
  }

  const raw = await queryBuscarResults(params);
  const allResults = raw.map((r) => addMapLatLng(r));
  const total = allResults.length;
  const { page, perPage, pagedStart, pagedEnd } = parseBuscarPagination(params, total);
  const results = allResults.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return NextResponse.json({
    results,
    total,
    page,
    perPage,
    totalPages,
    pagedStart,
    pagedEnd,
  });
}
