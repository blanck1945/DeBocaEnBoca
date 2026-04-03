"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import type { VistaPeriodo } from "@/lib/admin-weekly";

function defaultRangoDesdeHasta() {
  const hasta = new Date();
  const desde = new Date(hasta);
  desde.setDate(desde.getDate() - 29);
  return {
    desde: desde.toISOString().slice(0, 10),
    hasta: hasta.toISOString().slice(0, 10),
  };
}

export default function ActivityPeriodSelector() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [, startTransition] = useTransition();
  const vista = (sp.get("vista") ?? "semana") as VistaPeriodo;
  const desdeUrl = sp.get("desde") ?? "";
  const hastaUrl = sp.get("hasta") ?? "";
  const defaults = useMemo(() => defaultRangoDesdeHasta(), []);
  const [desde, setDesde] = useState(desdeUrl || defaults.desde);
  const [hasta, setHasta] = useState(hastaUrl || defaults.hasta);

  useEffect(() => {
    if (desdeUrl) setDesde(desdeUrl);
  }, [desdeUrl]);
  useEffect(() => {
    if (hastaUrl) setHasta(hastaUrl);
  }, [hastaUrl]);

  const pushQuery = useCallback(
    (next: Record<string, string | undefined>) => {
      const p = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(next)) {
        if (v === undefined || v === "") p.delete(k);
        else p.set(k, v);
      }
      const qs = p.toString();
      const href = qs ? `${pathname}?${qs}` : pathname || "/admin";
      startTransition(() => {
        router.replace(href, { scroll: false });
        router.refresh();
      });
    },
    [router, pathname, sp, startTransition],
  );

  const onVistaChange = (v: VistaPeriodo) => {
    if (v === "rango") {
      const d = defaultRangoDesdeHasta();
      pushQuery({ vista: "rango", desde: d.desde, hasta: d.hasta });
      setDesde(d.desde);
      setHasta(d.hasta);
    } else {
      pushQuery({ vista: v, desde: undefined, hasta: undefined });
    }
  };

  const aplicarRango = () => {
    pushQuery({ vista: "rango", desde, hasta });
  };

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0.75rem",
        marginBottom: "1rem",
      }}
    >
      <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-600)" }}>Ver actividad por:</span>
      <select
        value={["semana", "mes", "anio", "rango"].includes(vista) ? vista : "semana"}
        onChange={(e) => onVistaChange(e.target.value as VistaPeriodo)}
        style={{
          padding: "0.45rem 0.75rem",
          borderRadius: 8,
          border: "1.5px solid var(--gray-200)",
          fontSize: "0.875rem",
          background: "#fff",
          cursor: "pointer",
          maxWidth: "100%",
        }}
      >
        <option value="semana">Semana (últimas 12)</option>
        <option value="mes">Mes (últimos 12)</option>
        <option value="anio">Año (últimos 6)</option>
        <option value="rango">Rango de fechas</option>
      </select>

      {vista === "rango" && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
          <label style={{ fontSize: "0.8125rem", color: "var(--gray-600)" }}>
            Desde
            <input
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              style={{
                marginLeft: 6,
                padding: "0.35rem 0.5rem",
                borderRadius: 6,
                border: "1.5px solid var(--gray-200)",
                fontSize: "0.8125rem",
              }}
            />
          </label>
          <label style={{ fontSize: "0.8125rem", color: "var(--gray-600)" }}>
            Hasta
            <input
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              style={{
                marginLeft: 6,
                padding: "0.35rem 0.5rem",
                borderRadius: 6,
                border: "1.5px solid var(--gray-200)",
                fontSize: "0.8125rem",
              }}
            />
          </label>
          <button
            type="button"
            onClick={aplicarRango}
            style={{
              padding: "0.4rem 0.9rem",
              borderRadius: 8,
              border: "none",
              background: "var(--blue-600)",
              color: "#fff",
              fontWeight: 600,
              fontSize: "0.8125rem",
              cursor: "pointer",
            }}
          >
            Aplicar
          </button>
        </div>
      )}
    </div>
  );
}
