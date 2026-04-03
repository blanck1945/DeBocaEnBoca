"use client";

import { useState } from "react";

export default function VisibilidadForm() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [until, setUntil] = useState<string | null>(null);

  async function activar() {
    setLoading(true);
    setMsg(null);
    try {
      const r = await fetch("/api/oficios/me/boost", { method: "POST", credentials: "include" });
      const data = (await r.json()) as { ok?: boolean; featuredUntil?: string; error?: string };
      if (!r.ok) {
        setMsg(data.error ?? "No se pudo activar el destacado.");
        return;
      }
      setUntil(data.featuredUntil ?? null);
      setMsg("Listo: tu perfil aparece primero entre resultados con el mismo criterio de orden.");
    } catch {
      setMsg("Error de red. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 style={{ fontFamily: "'Fraunces', Georgia, serif", fontSize: "1.75rem", color: "var(--blue-950)", marginBottom: "0.5rem" }}>
        Visibilidad en búsqueda
      </h1>
      <p style={{ color: "var(--gray-600)", fontSize: "0.9375rem", lineHeight: 1.6, marginBottom: "1.5rem" }}>
        Activá <strong>7 días</strong> de perfil destacado en <code>/buscar</code>: aparecés antes que otros con la misma
        puntuación y filtros. En producción esto irá ligado a un pago (Mercado Pago u otro); hoy es un demo técnico con
        el flag <code>FEATURE_PRO_ADVERTISING_PAYMENTS</code> y <code>FEATURE_V2_ENABLED</code>.
      </p>

      <div
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          padding: "1.5rem",
          maxWidth: 480,
        }}
      >
        <button
          type="button"
          onClick={() => void activar()}
          disabled={loading}
          style={{
            padding: "0.75rem 1.25rem",
            borderRadius: 10,
            border: "none",
            background: "var(--blue-600)",
            color: "#fff",
            fontWeight: 600,
            cursor: loading ? "wait" : "pointer",
            fontSize: "0.9375rem",
          }}
        >
          {loading ? "Activando…" : "Activar destacado 7 días"}
        </button>
        {msg && (
          <p style={{ marginTop: "1rem", fontSize: "0.875rem", color: "var(--gray-700)" }}>{msg}</p>
        )}
        {until && (
          <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--gray-500)" }}>
            Válido hasta: {new Date(until).toLocaleString("es-AR")}
          </p>
        )}
      </div>
    </div>
  );
}
