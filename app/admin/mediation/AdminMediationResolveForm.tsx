"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const STATUSES = [
  { value: "awaiting_admin", label: "En cola admin" },
  { value: "open", label: "Abierto" },
  { value: "resolved", label: "Resuelto" },
  { value: "dismissed", label: "Desestimado" },
] as const;

const RESOLUTIONS = [
  { value: "none", label: "Sin definir" },
  { value: "keep_review", label: "Mantener reseña" },
  { value: "request_review_edit", label: "Pedir edición al vecino" },
  { value: "hide_review", label: "Ocultar reseña" },
  { value: "remove_review", label: "Eliminar reseña (manual)" },
] as const;

export default function AdminMediationResolveForm({
  caseId,
  initialStatus,
  initialResolution,
  initialAdminNotes,
}: {
  caseId: number;
  initialStatus: string;
  initialResolution: string | null;
  initialAdminNotes: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [resolution, setResolution] = useState(initialResolution ?? "none");
  const [adminNotes, setAdminNotes] = useState(initialAdminNotes ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/admin/mediation-cases/${caseId}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        resolution,
        adminNotes: adminNotes.trim() || null,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError((j as { error?: string }).error ?? "Error al guardar");
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 480 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Estado</span>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          style={{ padding: "0.5rem 0.75rem", borderRadius: 8, border: "1.5px solid var(--gray-200)", fontSize: "0.9375rem" }}
        >
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Resolución (registro)</span>
        <select
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          style={{ padding: "0.5rem 0.75rem", borderRadius: 8, border: "1.5px solid var(--gray-200)", fontSize: "0.9375rem" }}
        >
          {RESOLUTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Notas internas</span>
        <textarea
          rows={4}
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          style={{ padding: "0.625rem 0.875rem", borderRadius: 8, border: "1.5px solid var(--gray-200)", fontSize: "0.9375rem", fontFamily: "inherit" }}
        />
      </label>
      {error && <p style={{ color: "#b91c1c", fontSize: "0.875rem", margin: 0 }}>{error}</p>}
      <button
        type="submit"
        disabled={loading}
        style={{
          padding: "0.6rem 1.25rem",
          background: "var(--blue-600)",
          color: "#fff",
          border: "none",
          borderRadius: 10,
          fontWeight: 600,
          cursor: loading ? "wait" : "pointer",
          alignSelf: "flex-start",
        }}
      >
        {loading ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
