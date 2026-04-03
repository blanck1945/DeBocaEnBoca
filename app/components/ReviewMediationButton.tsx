"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReviewMediationButton({
  reviewId,
  hasOpenCase,
}: {
  reviewId: number;
  hasOpenCase: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reasonCode, setReasonCode] = useState("");
  const [openingStatement, setOpeningStatement] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  if (hasOpenCase) {
    return (
      <p style={{ marginTop: "0.5rem", fontSize: "0.8125rem", color: "var(--amber-700)", fontWeight: 600 }}>
        Mediación en curso
      </p>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!openingStatement.trim()) {
      setError("Describí el motivo de la impugnación");
      return;
    }
    setStatus("loading");
    setError(null);
    const res = await fetch(`/api/reviews/${reviewId}/mediation`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        openingStatement: openingStatement.trim(),
        reasonCode: reasonCode.trim() || undefined,
      }),
    });
    if (res.ok) {
      setStatus("done");
      router.refresh();
    } else {
      const j = await res.json().catch(() => ({}));
      setError((j as { error?: string }).error ?? "No se pudo enviar");
      setStatus("error");
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{
          marginTop: "0.625rem",
          padding: "0.375rem 0.875rem",
          background: "var(--gray-50)",
          border: "1.5px solid var(--gray-300)",
          borderRadius: 8,
          color: "var(--gray-700)",
          fontSize: "0.8125rem",
          fontWeight: 600,
          cursor: "pointer",
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        Solicitar mediación (impugnar reseña)
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginTop: "0.875rem",
        padding: "1rem",
        background: "var(--gray-50)",
        border: "1.5px solid var(--gray-200)",
        borderRadius: 10,
      }}
    >
      <p style={{ fontSize: "0.8125rem", fontWeight: 700, color: "var(--gray-800)", marginBottom: "0.5rem" }}>
        Impugnación / mediación
      </p>
      <p style={{ fontSize: "0.75rem", color: "var(--gray-500)", margin: "0 0 0.75rem 0" }}>
        El equipo revisará tu argumento. La reseña sigue visible hasta una decisión.
      </p>
      <label style={{ display: "block", fontSize: "0.75rem", color: "var(--gray-600)", marginBottom: "0.35rem" }}>
        Motivo (opcional, corto)
      </label>
      <input
        value={reasonCode}
        onChange={(e) => setReasonCode(e.target.value)}
        placeholder="Ej. cliente_no_contratado"
        maxLength={64}
        style={{
          width: "100%",
          maxWidth: 360,
          padding: "0.5rem 0.75rem",
          borderRadius: 8,
          border: "1.5px solid var(--gray-200)",
          fontSize: "0.875rem",
          marginBottom: "0.75rem",
          boxSizing: "border-box",
        }}
      />
      <label style={{ display: "block", fontSize: "0.75rem", color: "var(--gray-600)", marginBottom: "0.35rem" }}>
        Argumento
      </label>
      <textarea
        rows={4}
        value={openingStatement}
        onChange={(e) => setOpeningStatement(e.target.value)}
        placeholder="Explicá por qué considerás que la reseña debería revisarse…"
        style={{
          width: "100%",
          padding: "0.625rem 0.875rem",
          borderRadius: 8,
          border: "1.5px solid var(--gray-200)",
          fontSize: "0.9375rem",
          fontFamily: "'DM Sans', sans-serif",
          marginBottom: "0.75rem",
          boxSizing: "border-box",
        }}
      />
      {error && <p style={{ color: "#b91c1c", fontSize: "0.8125rem", margin: "0 0 0.5rem 0" }}>{error}</p>}
      {status === "done" && <p style={{ color: "#059669", fontSize: "0.8125rem", margin: "0 0 0.5rem 0" }}>Caso registrado.</p>}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <button
          type="submit"
          disabled={status === "loading"}
          style={{
            padding: "0.45rem 1rem",
            background: "var(--blue-600)",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontWeight: 600,
            fontSize: "0.875rem",
            cursor: status === "loading" ? "wait" : "pointer",
          }}
        >
          {status === "loading" ? "Enviando…" : "Enviar solicitud"}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
            setStatus("idle");
          }}
          style={{
            padding: "0.45rem 1rem",
            background: "transparent",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 8,
            fontSize: "0.875rem",
            cursor: "pointer",
          }}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
