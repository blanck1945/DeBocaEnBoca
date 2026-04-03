"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

const CATEGORIES = [
  { label: "Plomería", slug: "plomeria" },
  { label: "Gasista", slug: "gasista" },
  { label: "Electricidad", slug: "electricidad" },
  { label: "Pintura", slug: "pintura" },
  { label: "Personal doméstico", slug: "personal-domestico" },
  { label: "Carpintería", slug: "carpinteria" },
  { label: "Cerrajería", slug: "cerrajeria" },
  { label: "Jardinería", slug: "jardineria" },
  { label: "Mudanzas", slug: "mudanzas" },
  { label: "Albañilería", slug: "albanileria" },
  { label: "Herrería", slug: "herreria" },
  { label: "Vidriería", slug: "vidrieria" },
  { label: "Techista", slug: "techista" },
];

type NbRow = { id: number; name: string; slug: string; jurisdiction: "caba" | "pba" };

export default function SearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [barrio, setBarrio] = useState("");
  const [zonas, setZonas] = useState<NbRow[]>([]);

  useEffect(() => {
    fetch("/api/neighborhoods")
      .then((r) => r.json())
      .then((data: NbRow[]) => {
        if (Array.isArray(data)) setZonas(data);
      })
      .catch(() => {});
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("categorias", category);
    if (barrio) params.set("barrio", barrio);
    router.push("/buscar?" + params.toString());
  }

  const inputBase: React.CSSProperties = {
    height: 52,
    padding: "0 1rem",
    borderRadius: 10,
    border: "1.5px solid rgba(255,255,255,0.2)",
    background: "rgba(255,255,255,0.12)",
    color: "#fff",
    fontSize: "0.9375rem",
    backdropFilter: "blur(4px)",
    outline: "none",
    transition: "border-color 0.15s, background 0.15s",
    width: "100%",
  };

  const caba = zonas.filter((z) => z.jurisdiction === "caba");
  const pba = zonas.filter((z) => z.jurisdiction === "pba");

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "grid",
        gridTemplateColumns: "1fr auto auto auto",
        gap: "0.75rem",
        width: "100%",
        maxWidth: 860,
      }}
    >
      <input
        type="text"
        placeholder="¿Qué necesitás? (ej: plomero urgente)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={inputBase}
        onFocus={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.6)";
          e.currentTarget.style.background = "rgba(255,255,255,0.18)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.2)";
          e.currentTarget.style.background = "rgba(255,255,255,0.12)";
        }}
      />

      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        style={{ ...inputBase, width: 190, cursor: "pointer" }}
        onFocus={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.6)";
          e.currentTarget.style.background = "rgba(255,255,255,0.18)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.2)";
          e.currentTarget.style.background = "rgba(255,255,255,0.12)";
        }}
      >
        <option value="" style={{ background: "#1e3a8a", color: "#fff" }}>Todas las categorías</option>
        {CATEGORIES.map((c) => (
          <option key={c.slug} value={c.slug} style={{ background: "#1e3a8a", color: "#fff" }}>
            {c.label}
          </option>
        ))}
      </select>

      <select
        value={barrio}
        onChange={(e) => setBarrio(e.target.value)}
        style={{ ...inputBase, width: 200, cursor: "pointer" }}
        onFocus={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.6)";
          e.currentTarget.style.background = "rgba(255,255,255,0.18)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.2)";
          e.currentTarget.style.background = "rgba(255,255,255,0.12)";
        }}
      >
        <option value="" style={{ background: "#1e3a8a", color: "#fff" }}>Todas las zonas</option>
        {caba.length > 0 && (
          <optgroup label="CABA" style={{ background: "#1e3a8a", color: "#fff" }}>
            {caba.map((z) => (
              <option key={z.slug} value={z.slug} style={{ background: "#1e3a8a", color: "#fff" }}>
                {z.name}
              </option>
            ))}
          </optgroup>
        )}
        {pba.length > 0 && (
          <optgroup label="Provincia BA" style={{ background: "#1e3a8a", color: "#fff" }}>
            {pba.map((z) => (
              <option key={z.slug} value={z.slug} style={{ background: "#1e3a8a", color: "#fff" }}>
                {z.name}
              </option>
            ))}
          </optgroup>
        )}
      </select>

      <button
        type="submit"
        style={{
          height: 52,
          padding: "0 1.5rem",
          borderRadius: 10,
          border: "none",
          background: "var(--amber-500)",
          color: "var(--blue-950)",
          fontWeight: 700,
          fontSize: "0.9375rem",
          cursor: "pointer",
          transition: "background 0.15s, transform 0.1s",
          whiteSpace: "nowrap",
          flexShrink: 0,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--amber-400)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "var(--amber-500)")}
      >
        Buscar →
      </button>
    </form>
  );
}
