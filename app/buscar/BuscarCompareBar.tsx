"use client";

import Link from "next/link";
import { useBuscarCompare } from "./BuscarCompareContext";

export default function BuscarCompareBar() {
  const { ids } = useBuscarCompare();
  if (ids.length < 2) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        padding: "0.75rem 1rem",
        background: "var(--blue-950)",
        boxShadow: "0 -4px 20px rgba(0,0,0,0.12)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "1rem",
      }}
    >
      <span style={{ color: "rgba(255,255,255,0.9)", fontSize: "0.9375rem" }}>
        {ids.length} seleccionados para comparar
      </span>
      <Link
        href={`/buscar/comparar?ids=${ids.join(",")}`}
        style={{
          background: "var(--amber-500)",
          color: "var(--blue-950)",
          fontWeight: 700,
          padding: "0.5rem 1.25rem",
          borderRadius: 8,
          textDecoration: "none",
          fontSize: "0.9375rem",
        }}
      >
        Ver comparación
      </Link>
    </div>
  );
}
