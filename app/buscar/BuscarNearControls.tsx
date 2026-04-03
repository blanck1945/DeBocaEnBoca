"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { buildBuscarHref } from "@/lib/buscar-url";
import { useMergedBuscarFlat } from "./BuscarCompareContext";

const PRESETS = ["1", "2", "5", "10"] as const;
const CUSTOM_VALUE = "__custom__";
const MAX_RADIUS_KM = 200;
const MIN_RADIUS_KM = 0.5;

function formatRadiusKm(n: number): string {
  const clamped = Math.min(MAX_RADIUS_KM, Math.max(MIN_RADIUS_KM, n));
  return Number.isInteger(clamped) ? String(clamped) : String(Math.round(clamped * 10) / 10);
}

function matchesPreset(radiusParam: string): string | undefined {
  const n = parseFloat(radiusParam);
  if (Number.isNaN(n)) return undefined;
  return PRESETS.find((p) => parseFloat(p) === n);
}

export default function BuscarNearControls({
  flatParams,
  /** Tras aplicar ubicación por GPS/red (getCurrentPosition). Útil p.ej. para cerrar un modal. */
  onAfterApplyNear,
}: {
  flatParams: Record<string, string | undefined>;
  onAfterApplyNear?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mergedFlat = useMergedBuscarFlat(flatParams);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [radiusErr, setRadiusErr] = useState<string | null>(null);
  const [customKm, setCustomKm] = useState("");
  /** Radio elegida antes de tener nearLat/nearLng (URL aún sin filtro por distancia). */
  const [pendingRadius, setPendingRadius] = useState<string | null>(null);
  /** El usuario eligió «Otro» en el select aunque la URL siga teniendo un preset. */
  const [pickedOtro, setPickedOtro] = useState(false);

  const radiusParam = searchParams.get("radiusKm") ?? "5";
  const hasNear = searchParams.get("nearLat") && searchParams.get("nearLng");

  /** Radio efectivo para UI: con ubicación viene de la URL; sin ubicación, lo elegido o default. */
  const effectiveRadius = hasNear ? radiusParam : (pendingRadius ?? radiusParam);

  const presetMatch = useMemo(() => matchesPreset(effectiveRadius), [effectiveRadius]);
  const selectValue =
    pickedOtro ? CUSTOM_VALUE : (presetMatch ?? CUSTOM_VALUE);

  useEffect(() => {
    if (hasNear) setPendingRadius(null);
  }, [hasNear]);

  useEffect(() => {
    if (presetMatch) {
      setCustomKm("");
      setPickedOtro(false);
    } else {
      setCustomKm(effectiveRadius);
      setPickedOtro(false);
    }
  }, [effectiveRadius, presetMatch]);

  const applyNear = useCallback(
    (lat: number, lng: number, r: string) => {
      const href = buildBuscarHref(mergedFlat, {
        nearLat: String(lat),
        nearLng: String(lng),
        radiusKm: r,
        page: null,
      });
      router.replace(href);
    },
    [mergedFlat, router],
  );

  const clearNear = useCallback(() => {
    router.replace(
      buildBuscarHref(mergedFlat, {
        nearLat: null,
        nearLng: null,
        radiusKm: null,
        page: null,
      }),
    );
  }, [mergedFlat, router]);

  const setRadiusOnly = useCallback(
    (r: string) => {
      const lat = searchParams.get("nearLat");
      const lng = searchParams.get("nearLng");
      if (!lat || !lng) return;
      applyNear(parseFloat(lat), parseFloat(lng), r);
    },
    [applyNear, searchParams],
  );

  const applyCustomKm = useCallback(() => {
    const raw = customKm.trim().replace(",", ".");
    const n = parseFloat(raw);
    if (raw === "" || Number.isNaN(n) || n <= 0) {
      setRadiusErr(`Ingresá un número entre ${MIN_RADIUS_KM} y ${MAX_RADIUS_KM}`);
      return;
    }
    if (n < MIN_RADIUS_KM || n > MAX_RADIUS_KM) {
      setRadiusErr(`Entre ${MIN_RADIUS_KM} y ${MAX_RADIUS_KM} km`);
      return;
    }
    setRadiusErr(null);
    const formatted = formatRadiusKm(n);
    if (!hasNear) {
      setPendingRadius(formatted);
      setPickedOtro(false);
      return;
    }
    setRadiusOnly(formatted);
  }, [customKm, hasNear, setRadiusOnly]);

  const useMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setErr("Tu navegador no permite ubicación");
      return;
    }
    setBusy(true);
    setErr(null);
    const r =
      selectValue === CUSTOM_VALUE && customKm.trim()
        ? (() => {
            const n = parseFloat(customKm.trim().replace(",", "."));
            if (!Number.isNaN(n) && n >= MIN_RADIUS_KM && n <= MAX_RADIUS_KM) {
              return formatRadiusKm(n);
            }
            return null;
          })()
        : null;
    const radiusToApply = r ?? pendingRadius ?? radiusParam;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        applyNear(pos.coords.latitude, pos.coords.longitude, radiusToApply);
        onAfterApplyNear?.();
      },
      () => {
        setBusy(false);
        setErr("No se pudo obtener la ubicación");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60_000 },
    );
  }, [applyNear, customKm, onAfterApplyNear, pendingRadius, radiusParam, selectValue]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <button
        type="button"
        disabled={busy}
        onClick={useMyLocation}
        style={{
          padding: "0.45rem 0.65rem",
          borderRadius: 8,
          border: "1.5px solid var(--gray-200)",
          background: "#fff",
          fontSize: "0.8125rem",
          fontWeight: 600,
          cursor: busy ? "wait" : "pointer",
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        {busy ? "Obteniendo…" : "Cerca de mi ubicación"}
      </button>
      {err && <p style={{ fontSize: "0.75rem", color: "#b91c1c", margin: 0 }}>{err}</p>}
      <label style={{ fontSize: "0.75rem", color: "var(--gray-600)", display: "block" }}>
        Radio (km)
        <select
          value={selectValue}
          onChange={(e) => {
            const v = e.target.value;
            if (v === CUSTOM_VALUE) {
              setPickedOtro(true);
              setCustomKm(effectiveRadius);
              setRadiusErr(null);
              return;
            }
            setPickedOtro(false);
            setRadiusErr(null);
            if (!hasNear) {
              setPendingRadius(v);
            } else {
              setRadiusOnly(v);
            }
          }}
          style={{
            display: "block",
            marginTop: "0.25rem",
            padding: "0.25rem",
            borderRadius: 6,
            border: "1px solid var(--gray-200)",
            fontSize: "0.8125rem",
            maxWidth: "100%",
          }}
        >
          {PRESETS.map((r) => (
            <option key={r} value={r}>
              {r} km
            </option>
          ))}
          <option value={CUSTOM_VALUE}>Otro…</option>
        </select>
      </label>
      {selectValue === CUSTOM_VALUE && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem" }}>
          <input
            type="number"
            min={MIN_RADIUS_KM}
            max={MAX_RADIUS_KM}
            step="0.5"
            value={customKm}
            onChange={(e) => {
              setCustomKm(e.target.value);
              setRadiusErr(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyCustomKm();
            }}
            placeholder={`${MIN_RADIUS_KM}–${MAX_RADIUS_KM}`}
            style={{
              width: 88,
              padding: "0.3rem 0.4rem",
              borderRadius: 6,
              border: "1px solid var(--gray-200)",
              fontSize: "0.8125rem",
            }}
          />
          <span style={{ fontSize: "0.75rem", color: "var(--gray-600)" }}>km</span>
          <button
            type="button"
            onClick={applyCustomKm}
            style={{
              padding: "0.3rem 0.5rem",
              fontSize: "0.75rem",
              fontWeight: 600,
              borderRadius: 6,
              border: "1.5px solid var(--gray-200)",
              background: "#fff",
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            Aplicar
          </button>
        </div>
      )}
      {radiusErr && (
        <p style={{ fontSize: "0.75rem", color: "#b91c1c", margin: 0 }}>{radiusErr}</p>
      )}
      {hasNear && (
        <button
          type="button"
          onClick={clearNear}
          style={{
            padding: "0.35rem 0.5rem",
            fontSize: "0.75rem",
            border: "none",
            background: "transparent",
            color: "var(--blue-600)",
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          Quitar filtro de distancia
        </button>
      )}
    </div>
  );
}
