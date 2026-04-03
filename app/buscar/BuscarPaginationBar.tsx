"use client";

import Link from "next/link";
import { BUSCAR_PER_PAGE_OPTIONS } from "@/lib/buscar-params";
import { buildBuscarHref, buildBuscarFilterHref } from "@/lib/buscar-url";
import { useMergedBuscarFlat } from "./BuscarCompareContext";

export default function BuscarPaginationBar({
  flat,
  total,
  perPage,
  page,
  maxPage,
  marginBottom,
  marginTop,
}: {
  flat: Record<string, string | undefined>;
  total: number;
  perPage: number;
  page: number;
  maxPage: number;
  marginBottom?: string;
  marginTop?: string;
}) {
  const mergedFlat = useMergedBuscarFlat(flat);

  if (total === 0) return null;

  return (
    <div
      style={{
        marginBottom,
        marginTop,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0.75rem",
        fontSize: "0.875rem",
        color: "var(--gray-600)",
      }}
    >
      <span style={{ fontWeight: 600, color: "var(--gray-700)" }}>Por página:</span>
      {BUSCAR_PER_PAGE_OPTIONS.map((n) => {
        const active = perPage === n;
        return (
          <Link
            key={n}
            href={buildBuscarFilterHref(mergedFlat, { per: String(n) })}
            style={{
              padding: "0.35rem 0.65rem",
              borderRadius: 8,
              textDecoration: "none",
              fontWeight: active ? 700 : 500,
              background: active ? "var(--blue-50)" : "transparent",
              color: active ? "var(--blue-700)" : "var(--blue-600)",
              border: active ? "1.5px solid var(--blue-200)" : "1.5px solid transparent",
            }}
          >
            {n}
          </Link>
        );
      })}
      {maxPage > 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginLeft: "auto" }}>
          {page > 1 ? (
            <Link
              href={buildBuscarHref(mergedFlat, { page: String(page - 1) })}
              style={{
                padding: "0.4rem 0.75rem",
                borderRadius: 8,
                textDecoration: "none",
                fontWeight: 600,
                color: "var(--blue-600)",
                border: "1.5px solid var(--gray-200)",
                background: "#fff",
              }}
            >
              Anterior
            </Link>
          ) : (
            <span style={{ padding: "0.4rem 0.75rem", color: "var(--gray-400)" }}>Anterior</span>
          )}
          {page < maxPage ? (
            <Link
              href={buildBuscarHref(mergedFlat, { page: String(page + 1) })}
              style={{
                padding: "0.4rem 0.75rem",
                borderRadius: 8,
                textDecoration: "none",
                fontWeight: 600,
                color: "var(--blue-600)",
                border: "1.5px solid var(--gray-200)",
                background: "#fff",
              }}
            >
              Siguiente
            </Link>
          ) : (
            <span style={{ padding: "0.4rem 0.75rem", color: "var(--gray-400)" }}>Siguiente</span>
          )}
        </div>
      )}
    </div>
  );
}
