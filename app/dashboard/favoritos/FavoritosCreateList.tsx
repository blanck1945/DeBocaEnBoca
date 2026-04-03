"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function FavoritosCreateList() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/me/favorite-lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: n }),
      });
      if (res.ok) {
        setName("");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Nueva carpeta…"
        style={{
          padding: "0.5rem 0.75rem",
          borderRadius: 8,
          border: "1.5px solid var(--gray-200)",
          fontSize: "0.875rem",
          minWidth: 160,
        }}
      />
      <button
        type="submit"
        disabled={saving || !name.trim()}
        style={{
          padding: "0.5rem 1rem",
          borderRadius: 8,
          border: "none",
          background: "var(--blue-600)",
          color: "#fff",
          fontWeight: 600,
          fontSize: "0.875rem",
          cursor: saving ? "wait" : "pointer",
        }}
      >
        Crear
      </button>
    </form>
  );
}
