"use client";

import { useEffect, useState } from "react";

export default function NotificationPreferencesForm() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [emailOnProfessionalReply, setEmailOnProfessionalReply] = useState(true);
  const [emailOnDigest, setEmailOnDigest] = useState(false);
  const [emailMarketing, setEmailMarketing] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/me/notification-preferences", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.emailOnProfessionalReply === "boolean") setEmailOnProfessionalReply(d.emailOnProfessionalReply);
        if (typeof d.emailOnDigest === "boolean") setEmailOnDigest(d.emailOnDigest);
        if (typeof d.emailMarketing === "boolean") setEmailMarketing(d.emailMarketing);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    await fetch("/api/me/notification-preferences", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailOnProfessionalReply, emailOnDigest, emailMarketing }),
    });
    setSaving(false);
    setSaved(true);
  }

  if (loading) {
    return <p style={{ color: "var(--gray-500)" }}>Cargando…</p>;
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 480 }}>
      <label style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={emailOnProfessionalReply}
          onChange={(e) => setEmailOnProfessionalReply(e.target.checked)}
          style={{ marginTop: 4 }}
        />
        <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
          Recibir email cuando un profesional responda a una reseña mía (cuando esté disponible el envío).
        </span>
      </label>
      <label style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", cursor: "pointer" }}>
        <input type="checkbox" checked={emailOnDigest} onChange={(e) => setEmailOnDigest(e.target.checked)} style={{ marginTop: 4 }} />
        <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
          Resumen ocasional de novedades del directorio (digest).
        </span>
      </label>
      <label style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", cursor: "pointer" }}>
        <input type="checkbox" checked={emailMarketing} onChange={(e) => setEmailMarketing(e.target.checked)} style={{ marginTop: 4 }} />
        <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)" }}>
          Ofertas y novedades de De boca a boca (marketing).
        </span>
      </label>
      {saved && <p style={{ color: "#059669", fontSize: "0.875rem", margin: 0 }}>Preferencias guardadas.</p>}
      <button
        type="submit"
        disabled={saving}
        style={{
          padding: "0.6rem 1.25rem",
          background: "var(--blue-600)",
          color: "#fff",
          border: "none",
          borderRadius: 10,
          fontWeight: 600,
          cursor: saving ? "wait" : "pointer",
          alignSelf: "flex-start",
        }}
      >
        {saving ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
