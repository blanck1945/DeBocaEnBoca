"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const TOP_BARRIOS = [
  "Palermo",
  "Belgrano",
  "Caballito",
  "Almagro",
  "Recoleta",
  "San Telmo",
  "Villa Crespo",
  "Balvanera",
  "Boedo",
  "Flores",
];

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
];

export default function SearchForm() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [barrio, setBarrio] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("categoria", category);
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
      {/* Text query */}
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

      {/* Category */}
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

      {/* Barrio */}
      <select
        value={barrio}
        onChange={(e) => setBarrio(e.target.value)}
        style={{ ...inputBase, width: 170, cursor: "pointer" }}
        onFocus={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.6)";
          e.currentTarget.style.background = "rgba(255,255,255,0.18)";
        }}
        onBlur={(e) => {
          e.currentTarget.style.border = "1.5px solid rgba(255,255,255,0.2)";
          e.currentTarget.style.background = "rgba(255,255,255,0.12)";
        }}
      >
        <option value="" style={{ background: "#1e3a8a", color: "#fff" }}>Todos los barrios</option>
        {TOP_BARRIOS.map((b) => (
          <option key={b} value={b.toLowerCase().replace(/ /g, "-")} style={{ background: "#1e3a8a", color: "#fff" }}>
            {b}
          </option>
        ))}
        <option value="ver-todos" style={{ background: "#1e3a8a", color: "#fff" }}>Ver todos →</option>
      </select>

      {/* Submit */}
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
