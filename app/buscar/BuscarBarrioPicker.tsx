"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { buildBuscarHref } from "@/lib/buscar-url";
import { useMergedBuscarFlat } from "./BuscarCompareContext";

type Nb = { slug: string; name: string; jurisdiction: "caba" | "pba" };

function slugsFromParams(searchParams: URLSearchParams): string[] {
  const csv = searchParams.get("barrios")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const legacy = searchParams.get("barrio");
  return [...new Set([...csv, ...(legacy ? [legacy] : [])])];
}

export default function BuscarBarrioPicker({
  allNeighborhoods,
  flatParams,
}: {
  allNeighborhoods: Nb[];
  /** Params actuales de /buscar sin depender del cliente (para armar hrefs base) */
  flatParams: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mergedFlat = useMergedBuscarFlat(flatParams);

  const selected = useMemo(() => slugsFromParams(searchParams), [searchParams]);

  const applySlugs = useCallback(
    (nextSlugs: string[]) => {
      const unique = [...new Set(nextSlugs)];
      const href = buildBuscarHref(mergedFlat, {
        barrio: null,
        barrios: unique.length ? unique.join(",") : null,
        page: null,
      });
      router.replace(href);
    },
    [mergedFlat, router],
  );

  const toggle = useCallback(
    (slug: string) => {
      const next = selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug];
      applySlugs(next);
    },
    [selected, applySlugs],
  );

  const clearAll = useCallback(() => {
    applySlugs([]);
  }, [applySlugs]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.125rem",
        maxHeight: 320,
        overflowY: "auto",
      }}
    >
      <button
        type="button"
        onClick={clearAll}
        style={{
          padding: "0.4rem 0.625rem",
          borderRadius: 6,
          fontSize: "0.875rem",
          textAlign: "left",
          background: selected.length === 0 ? "var(--blue-50)" : "transparent",
          color: selected.length === 0 ? "var(--blue-600)" : "var(--gray-700)",
          fontWeight: selected.length === 0 ? 600 : 400,
          border: "none",
          cursor: "pointer",
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        Todas las zonas
      </button>
      {(["caba", "pba"] as const).map((j) => {
        const group = allNeighborhoods.filter((n) => n.jurisdiction === j);
        if (group.length === 0) return null;
        return (
          <div key={j} style={{ marginTop: j === "pba" ? "0.5rem" : 0 }}>
            <p
              style={{
                fontSize: "0.6875rem",
                fontWeight: 700,
                color: "var(--gray-400)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                margin: "0.35rem 0.5rem 0.25rem",
              }}
            >
              {j === "caba" ? "CABA" : "Provincia de Buenos Aires"}
            </p>
            {group.map((nb) => {
              const checked = selected.includes(nb.slug);
              return (
                <label
                  key={nb.slug}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.35rem 0.5rem",
                    borderRadius: 6,
                    fontSize: "0.875rem",
                    cursor: "pointer",
                    background: checked ? "var(--blue-50)" : "transparent",
                    color: checked ? "var(--blue-600)" : "var(--gray-700)",
                    fontWeight: checked ? 600 : 400,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(nb.slug)}
                    style={{ accentColor: "var(--blue-600)" }}
                  />
                  <span>{nb.name}</span>
                </label>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
