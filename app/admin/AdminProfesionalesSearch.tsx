"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type AdminProfesionalRow = {
  id: number;
  name: string;
  email: string;
  categoryName: string | null;
  neighborhoodName: string | null;
  status: string;
};

const statusLabel: Record<string, string> = {
  pending: "Pendiente",
  approved: "Aprobado",
  rejected: "Rechazado",
};

function statusColor(status: string): string {
  if (status === "approved") return "#059669";
  if (status === "rejected") return "var(--gray-500)";
  return "var(--amber-600)";
}

type StatusFilter = "all" | "approved" | "pending" | "notApproved";

export default function AdminProfesionalesSearch({ rows }: { rows: AdminProfesionalRow[] }) {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const scopedRows = useMemo(() => {
    if (statusFilter === "all") return rows;
    if (statusFilter === "approved") return rows.filter((r) => r.status === "approved");
    if (statusFilter === "pending") return rows.filter((r) => r.status === "pending");
    return rows.filter((r) => r.status !== "approved");
  }, [rows, statusFilter]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return scopedRows;
    return scopedRows.filter((r) => {
      const hay = [
        r.name,
        r.email,
        r.categoryName ?? "",
        r.neighborhoodName ?? "",
        String(r.id),
        statusLabel[r.status] ?? r.status,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(s);
    });
  }, [scopedRows, q]);

  return (
    <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
      <h2
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 700,
          fontSize: "1.0625rem",
          color: "var(--blue-950)",
          margin: "0 0 0.75rem 0",
        }}
      >
        Profesionales
      </h2>
      <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", margin: "0 0 1rem 0" }}>
        Filtrá por estado y buscá por nombre, email, rubro, barrio o ID. Cada fila abre la ficha en el CRM con datos completos y acciones de moderación.{" "}
        <strong>No aprobados</strong> agrupa perfiles pendientes y rechazados (todo lo que no está aprobado).
      </p>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "0.75rem",
          marginBottom: "0.75rem",
        }}
      >
        <label style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-600)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          Mostrar
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            style={{
              padding: "0.45rem 0.65rem",
              borderRadius: 8,
              border: "1.5px solid var(--gray-200)",
              fontSize: "0.875rem",
              background: "#fff",
              cursor: "pointer",
              minWidth: 160,
            }}
          >
            <option value="all">Todos</option>
            <option value="approved">Aprobados</option>
            <option value="pending">Pendiente</option>
            <option value="notApproved">No aprobados</option>
          </select>
        </label>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ej. plomero, nombre, email…"
          autoComplete="off"
          style={{
            flex: "1 1 200px",
            minWidth: 180,
            maxWidth: 420,
            padding: "0.55rem 0.85rem",
            borderRadius: 10,
            border: "1.5px solid var(--gray-200)",
            fontSize: "0.9375rem",
            boxSizing: "border-box",
          }}
        />
      </div>
      <p style={{ fontSize: "0.75rem", color: "var(--gray-500)", margin: "0 0 0.75rem 0" }}>
        Mostrando {filtered.length} de {scopedRows.length}
        {statusFilter !== "all" ? ` (${rows.length} en total)` : ""}
      </p>
      {rows.length === 0 ? (
        <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>No hay perfiles de oficio cargados.</p>
      ) : scopedRows.length === 0 ? (
        <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>
          No hay profesionales en esta categoría.
        </p>
      ) : filtered.length === 0 ? (
        <p style={{ color: "var(--gray-500)", margin: 0, fontSize: "0.9375rem" }}>No hay coincidencias con la búsqueda.</p>
      ) : (
        <ul
          style={{
            listStyle: "none",
            margin: 0,
            padding: 0,
            maxHeight: "min(420px, 50vh)",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
          }}
        >
          {filtered.map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/profesional/${r.id}`}
                className="admin-pro-row"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "0.75rem",
                  padding: "0.6rem 0.85rem",
                  borderRadius: 10,
                  border: "1px solid var(--gray-100)",
                  textDecoration: "none",
                  color: "inherit",
                  background: "var(--gray-50)",
                }}
              >
                <span style={{ minWidth: 0 }}>
                  <span style={{ fontWeight: 600, color: "var(--blue-950)", display: "block" }}>{r.name}</span>
                  <span style={{ fontSize: "0.8125rem", color: "var(--gray-600)", display: "block", wordBreak: "break-word" }}>
                    {r.email}
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "var(--gray-500)", marginTop: "0.2rem", display: "block" }}>
                    {[r.categoryName ?? "—", r.neighborhoodName ?? "—"].join(" · ")} · id {r.id}
                  </span>
                </span>
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: statusColor(r.status),
                    flexShrink: 0,
                  }}
                >
                  {statusLabel[r.status] ?? r.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
