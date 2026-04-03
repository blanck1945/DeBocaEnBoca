"use client";

import { useState } from "react";

type Cat = { id: number; name: string; icon: string };
type Nb = { id: number; name: string; slug: string };

export default function CommunityRecommendForm({ categories, neighborhoods }: { categories: Cat[]; neighborhoods: Nb[] }) {
  const [professionalName, setProfessionalName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [neighborhoodId, setNeighborhoodId] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setError(null);
    const res = await fetch("/api/community-suggestions", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        professionalName: professionalName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        note: note.trim() || undefined,
        categoryId: categoryId ? parseInt(categoryId, 10) : undefined,
        neighborhoodId: neighborhoodId ? parseInt(neighborhoodId, 10) : undefined,
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError((j as { error?: string }).error ?? "No se pudo enviar");
      setStatus("error");
      return;
    }
    setStatus("done");
    setProfessionalName("");
    setEmail("");
    setPhone("");
    setCategoryId("");
    setNeighborhoodId("");
    setNote("");
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.625rem 0.875rem",
    borderRadius: 8,
    border: "1.5px solid var(--gray-200)",
    fontSize: "0.9375rem",
    boxSizing: "border-box",
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 480 }}>
      <p style={{ fontSize: "0.875rem", color: "var(--gray-600)", margin: 0 }}>
        Sumá un profesional de confianza. Le enviaremos un mail para que se registre en el directorio. Aparecerá también en &quot;Recomendados por la comunidad&quot; en la búsqueda.
      </p>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Nombre del profesional</span>
        <input required value={professionalName} onChange={(e) => setProfessionalName(e.target.value)} style={inputStyle} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Email de contacto</span>
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Teléfono (opcional)</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Rubro (opcional)</span>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} style={inputStyle}>
          <option value="">—</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Zona / barrio (opcional)</span>
        <select value={neighborhoodId} onChange={(e) => setNeighborhoodId(e.target.value)} style={inputStyle}>
          <option value="">—</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)" }}>Nota (opcional)</span>
        <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} style={{ ...inputStyle, fontFamily: "inherit" }} />
      </label>
      {error && <p style={{ color: "#b91c1c", fontSize: "0.875rem", margin: 0 }}>{error}</p>}
      {status === "done" && <p style={{ color: "#059669", fontSize: "0.875rem", margin: 0 }}>¡Listo! Gracias por recomendar.</p>}
      <button
        type="submit"
        disabled={status === "loading"}
        style={{
          padding: "0.6rem 1.25rem",
          background: "var(--blue-600)",
          color: "#fff",
          border: "none",
          borderRadius: 10,
          fontWeight: 600,
          cursor: status === "loading" ? "wait" : "pointer",
          alignSelf: "flex-start",
        }}
      >
        {status === "loading" ? "Enviando…" : "Enviar recomendación"}
      </button>
    </form>
  );
}
