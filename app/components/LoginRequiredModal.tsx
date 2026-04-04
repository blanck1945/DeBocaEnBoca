"use client";

import { useEffect } from "react";
import Link from "next/link";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Texto bajo el título (opcional). */
  message?: string;
};

/**
 * Modal simple: requiere iniciar sesión (foro, favoritos, etc.).
 */
export default function LoginRequiredModal({ open, onClose, message }: Props) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 200,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.5rem",
        background: "rgba(15, 23, 42, 0.45)",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-required-title"
        style={{
          width: "100%",
          maxWidth: 380,
          background: "#fff",
          borderRadius: 14,
          padding: "1.5rem",
          boxShadow: "0 20px 50px rgba(0,0,0,0.2)",
          border: "1.5px solid var(--gray-200)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="login-required-title"
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.25rem",
            color: "var(--blue-950)",
            margin: "0 0 0.5rem 0",
          }}
        >
          Iniciá sesión
        </h2>
        <p style={{ margin: "0 0 1.25rem 0", fontSize: "0.9375rem", color: "var(--gray-600)", lineHeight: 1.5 }}>
          {message ?? "Para usar esta función tenés que iniciar sesión con tu cuenta."}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "0.625rem 1rem",
              background: "#fff",
              border: "1.5px solid var(--gray-200)",
              borderRadius: 10,
              fontWeight: 600,
              fontSize: "0.9375rem",
              color: "var(--gray-700)",
              cursor: "pointer",
            }}
          >
            Cerrar
          </button>
          <Link
            href="/login"
            onClick={onClose}
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "0.625rem 1.25rem",
              background: "var(--blue-600)",
              color: "#fff",
              borderRadius: 10,
              fontWeight: 700,
              fontSize: "0.9375rem",
              textDecoration: "none",
            }}
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    </div>
  );
}
