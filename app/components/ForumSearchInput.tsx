"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ForumSearchInput({ defaultValue = "" }: { defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const router = useRouter();

  function navigate(q: string) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    router.push(`/foro?${params.toString()}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate(value);
  }

  return (
    <form onSubmit={handleSubmit} style={{ position: "relative", width: "100%", maxWidth: 460 }}>
      <span
        style={{
          position: "absolute",
          left: "0.875rem",
          top: "50%",
          transform: "translateY(-50%)",
          fontSize: "1rem",
          pointerEvents: "none",
          color: "var(--gray-400)",
        }}
      >
        🔍
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Buscar en el foro..."
        style={{
          width: "100%",
          padding: "0.625rem 2.5rem 0.625rem 2.375rem",
          borderRadius: 10,
          border: "1.5px solid var(--gray-200)",
          background: "#fff",
          color: "var(--gray-900)",
          fontSize: "0.9375rem",
          outline: "none",
          fontFamily: "'DM Sans', sans-serif",
          boxSizing: "border-box",
          transition: "border-color 0.15s",
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
        onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
      />
      {value && (
        <button
          type="button"
          onClick={() => { setValue(""); navigate(""); }}
          style={{
            position: "absolute",
            right: "0.625rem",
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            color: "var(--gray-400)",
            cursor: "pointer",
            fontSize: "1.125rem",
            padding: "0.125rem",
            lineHeight: 1,
          }}
          aria-label="Limpiar búsqueda"
        >
          ×
        </button>
      )}
    </form>
  );
}
