"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import BuscarNearControls from "./BuscarNearControls";

function hasNearParams(sp: URLSearchParams): boolean {
  return !!(sp.get("nearLat") && sp.get("nearLng"));
}

export default function BuscarCercaModal({
  flatParams,
  triggerLabel,
  triggerVariant = "cta",
}: {
  flatParams: Record<string, string | undefined>;
  triggerLabel: string;
  /** cta: botón con borde (CTA inicial); link: texto como enlace (Cambiar ubicación) */
  triggerVariant?: "cta" | "link";
}) {
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const hadNearOnOpenRef = useRef(false);
  const titleId = "buscar-cerca-modal-title";

  useEffect(() => {
    setMounted(true);
  }, []);

  const openModal = useCallback(() => {
    hadNearOnOpenRef.current = hasNearParams(searchParams);
    setOpen(true);
  }, [searchParams]);

  const closeModal = useCallback(() => setOpen(false), []);

  const nearLat = searchParams.get("nearLat");
  const nearLng = searchParams.get("nearLng");
  useEffect(() => {
    if (!open) return;
    const nowNear = !!(nearLat && nearLng);
    if (!hadNearOnOpenRef.current && nowNear) {
      setOpen(false);
    }
  }, [open, nearLat, nearLng]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, closeModal]);

  const triggerStyle: CSSProperties =
    triggerVariant === "link"
      ? {
          fontSize: "0.8125rem",
          fontWeight: 600,
          color: "var(--blue-600)",
          textDecoration: "none",
          background: "none",
          border: "none",
          padding: 0,
          cursor: "pointer",
          fontFamily: "'DM Sans', sans-serif",
          textAlign: "left",
        }
      : {
          display: "inline-block",
          padding: "0.45rem 0.65rem",
          borderRadius: 8,
          border: "1.5px solid var(--gray-200)",
          background: "#fff",
          fontSize: "0.8125rem",
          fontWeight: 600,
          color: "var(--blue-600)",
          fontFamily: "'DM Sans', sans-serif",
          cursor: "pointer",
        };

  const modal = open && mounted && (
    <div
      role="presentation"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(10, 22, 40, 0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        overflowY: "auto",
        overflowX: "hidden",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{
          width: "100%",
          maxWidth: 420,
          margin: "auto",
          background: "#fff",
          borderRadius: 14,
          border: "1.5px solid var(--gray-200)",
          boxShadow: "0 20px 50px rgba(0,0,0,0.18)",
          padding: "1.25rem",
          overflow: "visible",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", marginBottom: "0.75rem" }}>
          <h2
            id={titleId}
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "1.125rem",
              color: "var(--blue-950)",
              margin: 0,
              lineHeight: 1.3,
            }}
          >
            Buscar cerca de tu ubicación
          </h2>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Cerrar"
            style={{
              flexShrink: 0,
              width: 32,
              height: 32,
              borderRadius: 8,
              border: "1px solid var(--gray-200)",
              background: "var(--gray-50)",
              cursor: "pointer",
              fontSize: "1.1rem",
              lineHeight: 1,
              color: "var(--gray-600)",
            }}
          >
            ×
          </button>
        </div>
        <p style={{ fontSize: "0.875rem", color: "var(--gray-600)", margin: "0 0 1rem 0", lineHeight: 1.45 }}>
          Usamos la ubicación aproximada del navegador (coordenadas por GPS o red del dispositivo), no una dirección
          escrita. Con eso filtramos por distancia; se mantienen los mismos filtros de búsqueda que ya elegiste.
        </p>
        <div
          style={{
            border: "1.5px solid var(--gray-100)",
            borderRadius: 12,
            padding: "1rem",
            background: "var(--gray-50)",
          }}
        >
          <Suspense fallback={<div style={{ color: "var(--gray-500)", fontSize: "0.875rem" }}>Cargando…</div>}>
            <BuscarNearControls flatParams={flatParams} onAfterApplyNear={closeModal} />
          </Suspense>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <button type="button" onClick={openModal} style={triggerStyle}>
        {triggerLabel}
      </button>
      {mounted && modal ? createPortal(modal, document.body) : null}
    </>
  );
}
