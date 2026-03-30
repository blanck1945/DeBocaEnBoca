"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  defaultValue?: string;
  categorias?: string;
  barrio?: string;
  minRating?: string;
};

export default function SearchInput({ defaultValue = "", categorias, barrio, minRating }: Props) {
  const [value, setValue] = useState(defaultValue);
  const router = useRouter();

  function navigate(q: string) {
    const params = new URLSearchParams();
    if (categorias) params.set("categorias", categorias);
    if (barrio) params.set("barrio", barrio);
    if (minRating) params.set("minRating", minRating);
    if (q.trim()) params.set("q", q.trim());
    router.push(`/buscar?${params.toString()}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate(value);
  }

  function handleClear() {
    setValue("");
    navigate("");
  }

  return (
    <form onSubmit={handleSubmit} style={{ position: "relative", width: "100%", maxWidth: 400 }}>
      <span
        style={{
          position: "absolute",
          left: "0.75rem",
          top: "50%",
          transform: "translateY(-50%)",
          color: "rgba(255,255,255,0.5)",
          fontSize: "1rem",
          pointerEvents: "none",
        }}
      >
        🔍
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Buscar por nombre..."
        style={{
          width: "100%",
          padding: "0.5rem 2.5rem 0.5rem 2.25rem",
          borderRadius: 8,
          border: "1.5px solid rgba(255,255,255,0.2)",
          background: "rgba(255,255,255,0.1)",
          color: "#fff",
          fontSize: "0.9375rem",
          outline: "none",
          fontFamily: "'DM Sans', sans-serif",
          boxSizing: "border-box",
        }}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          style={{
            position: "absolute",
            right: "0.625rem",
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            color: "rgba(255,255,255,0.6)",
            cursor: "pointer",
            fontSize: "1rem",
            padding: "0.125rem",
            lineHeight: 1,
          }}
        >
          ×
        </button>
      )}
    </form>
  );
}
