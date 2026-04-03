"use client";

import { useState, type ReactNode } from "react";

function IconInforme({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" strokeWidth="1.75" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function IconGraficos({ className }: { className?: string }) {
  return (
    <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M4 20V10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M10 20V4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M16 20v-8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M22 20V8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export default function AdminActivityVisibility({
  informe,
  charts,
}: {
  informe: ReactNode;
  charts: ReactNode;
}) {
  const [showInforme, setShowInforme] = useState(true);
  const [showGraficos, setShowGraficos] = useState(true);

  return (
    <>
      <div
        className="admin-activity-toolbar"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "0.5rem",
          marginBottom: showInforme || showGraficos ? "1rem" : 0,
        }}
      >
        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-600)", marginRight: "0.25rem" }}>Vista:</span>
        <button
          type="button"
          className="admin-activity-icon-btn"
          aria-pressed={showInforme}
          aria-label={showInforme ? "Ocultar informe de actividad y detalle por período" : "Mostrar informe de actividad y detalle por período"}
          title="Informe (período e informe detallado)"
          onClick={() => setShowInforme((v) => !v)}
        >
          <IconInforme />
          <span className="admin-activity-icon-btn-label">Informe</span>
        </button>
        <button
          type="button"
          className="admin-activity-icon-btn"
          aria-pressed={showGraficos}
          aria-label={showGraficos ? "Ocultar gráficos de actividad" : "Mostrar gráficos de actividad"}
          title="Gráficos (barras y circular)"
          onClick={() => setShowGraficos((v) => !v)}
        >
          <IconGraficos />
          <span className="admin-activity-icon-btn-label">Gráficos</span>
        </button>
      </div>

      {showInforme ? informe : null}
      {showGraficos ? <div className="admin-activity-charts">{charts}</div> : null}
    </>
  );
}
