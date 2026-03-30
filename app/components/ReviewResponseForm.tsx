"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReviewResponseForm({ reviewId }: { reviewId: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setStatus("loading");

    const res = await fetch(`/api/reviews/${reviewId}/respond`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ response: text }),
    });

    if (res.ok) {
      setStatus("done");
      router.refresh();
    } else {
      setStatus("error");
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          marginTop: "0.625rem",
          padding: "0.375rem 0.875rem",
          background: "none",
          border: "1.5px solid var(--blue-200, #bfdbfe)",
          borderRadius: 8,
          color: "var(--blue-600)",
          fontSize: "0.8125rem",
          fontWeight: 600,
          cursor: "pointer",
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        💬 Responder a esta reseña
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginTop: "0.875rem",
        padding: "1rem",
        background: "var(--blue-50, #eff6ff)",
        border: "1.5px solid var(--blue-200, #bfdbfe)",
        borderRadius: 10,
      }}
    >
      <p style={{ fontSize: "0.8125rem", fontWeight: 700, color: "var(--blue-800)", marginBottom: "0.5rem" }}>
        Tu respuesta
      </p>
      <textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Respondé a esta reseña de forma profesional..."
        style={{
          width: "100%",
          padding: "0.625rem 0.875rem",
          borderRadius: 8,
          border: "1.5px solid var(--blue-200, #bfdbfe)",
          fontSize: "0.9375rem",
          fontFamily: "'DM Sans', sans-serif",
          outline: "none",
          resize: "vertical",
          boxSizing: "border-box",
          color: "var(--gray-900)",
        }}
      />
      {status === "error" && (
        <p style={{ fontSize: "0.8125rem", color: "#dc2626", marginTop: "0.375rem" }}>
          Error al guardar. Intentá de nuevo.
        </p>
      )}
      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.625rem" }}>
        <button
          type="submit"
          disabled={status === "loading" || !text.trim()}
          style={{
            padding: "0.5rem 1.25rem",
            background: status === "loading" ? "var(--gray-300)" : "var(--blue-600)",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontWeight: 700,
            fontSize: "0.875rem",
            cursor: status === "loading" ? "not-allowed" : "pointer",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          {status === "loading" ? "Guardando..." : "Publicar respuesta"}
        </button>
        <button
          type="button"
          onClick={() => { setOpen(false); setText(""); setStatus("idle"); }}
          style={{
            padding: "0.5rem 1rem",
            background: "none",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 8,
            color: "var(--gray-600)",
            fontSize: "0.875rem",
            cursor: "pointer",
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
