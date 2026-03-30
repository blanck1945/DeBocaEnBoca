"use client";

import { useState } from "react";

export default function ReviewForm({ oficioProfileId }: { oficioProfileId: number }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setErrorMsg("Seleccioná una puntuación");
      return;
    }
    setStatus("loading");
    setErrorMsg("");

    const res = await fetch("/api/reviews", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oficioProfileId, rating, comment }),
    });

    if (res.ok) {
      setStatus("success");
      setRating(0);
      setComment("");
    } else {
      const data = await res.json();
      setErrorMsg(data.error ?? "Error al enviar la reseña");
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div
        style={{
          padding: "1.5rem",
          background: "#f0fdf4",
          border: "1.5px solid #bbf7d0",
          borderRadius: 12,
          textAlign: "center",
        }}
      >
        <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>✅</p>
        <p style={{ fontWeight: 600, color: "#166534" }}>¡Gracias por tu reseña!</p>
        <p style={{ color: "#15803d", fontSize: "0.875rem" }}>Ayudás a otros vecinos a elegir mejor.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {/* Stars */}
      <div>
        <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", marginBottom: "0.5rem" }}>
          Puntuación *
        </p>
        <div style={{ display: "flex", gap: "0.25rem" }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "1.75rem",
                color: star <= (hover || rating) ? "var(--amber-500)" : "var(--gray-300)",
                padding: "0 2px",
                transition: "color 0.1s, transform 0.1s",
                transform: star <= (hover || rating) ? "scale(1.15)" : "scale(1)",
              }}
            >
              ★
            </button>
          ))}
          {rating > 0 && (
            <span style={{ marginLeft: "0.5rem", fontSize: "0.875rem", color: "var(--gray-500)", alignSelf: "center" }}>
              {["", "Muy malo", "Malo", "Regular", "Bueno", "Excelente"][rating]}
            </span>
          )}
        </div>
      </div>

      {/* Comment */}
      <div>
        <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.5rem" }}>
          Comentario (opcional)
        </label>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          placeholder="Contá tu experiencia..."
          style={{
            width: "100%",
            padding: "0.75rem 1rem",
            borderRadius: 10,
            border: "1.5px solid var(--gray-200)",
            fontSize: "0.9375rem",
            resize: "vertical",
            outline: "none",
            fontFamily: "'DM Sans', sans-serif",
            transition: "border-color 0.15s",
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
          onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
        />
      </div>

      {errorMsg && (
        <p style={{ fontSize: "0.875rem", color: "#dc2626", background: "#fef2f2", padding: "0.625rem 0.875rem", borderRadius: 8, border: "1px solid #fecaca" }}>
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        style={{
          padding: "0.75rem 1.5rem",
          background: "var(--blue-600)",
          color: "#fff",
          fontWeight: 700,
          fontSize: "0.9375rem",
          border: "none",
          borderRadius: 10,
          cursor: status === "loading" ? "not-allowed" : "pointer",
          opacity: status === "loading" ? 0.7 : 1,
          alignSelf: "flex-start",
          transition: "background 0.15s",
        }}
      >
        {status === "loading" ? "Enviando..." : "Publicar reseña"}
      </button>
    </form>
  );
}
