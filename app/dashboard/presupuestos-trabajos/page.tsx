"use client";

import type { CSSProperties } from "react";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  computeBudgetTotal,
  defaultBudgetPayload,
  type BudgetPayload,
  type CompletionPayload,
} from "@/lib/job-documents-payload";
import { formatBudgetWhatsApp, formatCompletionWhatsApp } from "@/lib/job-documents-format";

type Cita = { id: number; title: string; clientName: string | null; date: string; time: string };

type JobDoc = {
  id: number;
  kind: "budget" | "completion";
  status: string;
  clientName: string | null;
  clientPhone: string | null;
  appointmentId: number | null;
  payload: BudgetPayload | CompletionPayload | null;
  payloadError?: string;
  updatedAt: string;
};

const inputStyle: CSSProperties = {
  width: "100%",
  padding: "0.5rem 0.6rem",
  border: "1px solid var(--gray-300)",
  borderRadius: 8,
  fontSize: "0.9375rem",
};

const btnPrimary: CSSProperties = {
  padding: "0.5rem 1rem",
  background: "var(--blue-600)",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  cursor: "pointer",
  fontWeight: 600,
};

const btnGhost: CSSProperties = {
  padding: "0.45rem 0.85rem",
  background: "#fff",
  color: "var(--gray-800)",
  border: "1px solid var(--gray-300)",
  borderRadius: 8,
  cursor: "pointer",
};

export default function PresupuestosTrabajosPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"budget" | "completion">("budget");
  const [selectedId, setSelectedId] = useState<number | "new" | null>("new");

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [appointmentId, setAppointmentId] = useState<string>("");

  const [budget, setBudget] = useState<BudgetPayload>(() => defaultBudgetPayload());
  const [completion, setCompletion] = useState<CompletionPayload>({ workDescription: "", items: [] });
  const [itemLines, setItemLines] = useState("");

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const { data: docs = [], isPending } = useQuery({
    queryKey: ["job-documents", tab],
    queryFn: async () => {
      const r = await fetch(`/api/oficios/me/job-documents?kind=${tab}`, { credentials: "include" });
      if (r.status === 404) return [];
      if (!r.ok) throw new Error("No se pudieron cargar los documentos");
      return r.json() as Promise<JobDoc[]>;
    },
  });

  const { data: citas = [] } = useQuery({
    queryKey: ["citas-all"],
    queryFn: async () => {
      const r = await fetch("/api/citas", { credentials: "include" });
      if (!r.ok) throw new Error("Citas");
      return r.json() as Promise<Cita[]>;
    },
  });

  function resetFormForTab(k: "budget" | "completion") {
    setSelectedId("new");
    setClientName("");
    setClientPhone("");
    setAppointmentId("");
    if (k === "budget") setBudget(defaultBudgetPayload());
    else {
      setCompletion({ workDescription: "", items: [] });
      setItemLines("");
    }
  }

  function loadDoc(d: JobDoc) {
    setSelectedId(d.id);
    setClientName(d.clientName ?? "");
    setClientPhone(d.clientPhone ?? "");
    setAppointmentId(d.appointmentId != null ? String(d.appointmentId) : "");
    if (d.kind === "budget" && d.payload && "materials" in d.payload) {
      setBudget({ ...d.payload, total: computeBudgetTotal(d.payload) });
    }
    if (d.kind === "completion" && d.payload && "workDescription" in d.payload) {
      setCompletion(d.payload);
      setItemLines((d.payload.items ?? []).join("\n"));
    }
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const appt = appointmentId === "" ? null : parseInt(appointmentId, 10);
      if (tab === "budget") {
        const payload = { ...budget, total: computeBudgetTotal(budget) };
        const body =
          selectedId === "new" || selectedId === null
            ? {
                kind: "budget",
                clientName: clientName || null,
                clientPhone: clientPhone || null,
                appointmentId: appt,
                payload,
              }
            : {
                clientName: clientName || null,
                clientPhone: clientPhone || null,
                appointmentId: appt,
                payload,
              };
        const url =
          selectedId === "new" || selectedId === null
            ? "/api/oficios/me/job-documents"
            : `/api/oficios/me/job-documents/${selectedId}`;
        const r = await fetch(url, {
          method: selectedId === "new" || selectedId === null ? "POST" : "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          setMsg((e as { error?: string }).error ?? "Error al guardar");
          return;
        }
        const saved = (await r.json()) as JobDoc;
        await qc.invalidateQueries({ queryKey: ["job-documents", tab] });
        setSelectedId(saved.id);
        loadDoc(saved);
        setMsg("Guardado.");
      } else {
        const items = itemLines
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        const payload: CompletionPayload = {
          workDescription: completion.workDescription,
          items: items.length ? items : undefined,
        };
        const body =
          selectedId === "new" || selectedId === null
            ? {
                kind: "completion",
                clientName: clientName || null,
                clientPhone: clientPhone || null,
                appointmentId: appt,
                payload,
              }
            : {
                clientName: clientName || null,
                clientPhone: clientPhone || null,
                appointmentId: appt,
                payload,
              };
        const url =
          selectedId === "new" || selectedId === null
            ? "/api/oficios/me/job-documents"
            : `/api/oficios/me/job-documents/${selectedId}`;
        const r = await fetch(url, {
          method: selectedId === "new" || selectedId === null ? "POST" : "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!r.ok) {
          const e = await r.json().catch(() => ({}));
          setMsg((e as { error?: string }).error ?? "Error al guardar");
          return;
        }
        const saved = (await r.json()) as JobDoc;
        await qc.invalidateQueries({ queryKey: ["job-documents", tab] });
        setSelectedId(saved.id);
        loadDoc(saved);
        setMsg("Guardado.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function removeDoc() {
    if (selectedId === "new" || selectedId === null) return;
    if (!confirm("¿Borrar este documento?")) return;
    const r = await fetch(`/api/oficios/me/job-documents/${selectedId}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (r.ok) {
      await qc.invalidateQueries({ queryKey: ["job-documents", tab] });
      resetFormForTab(tab);
      setMsg("Eliminado.");
    }
  }

  async function copyWa() {
    if (selectedId === "new" || selectedId === null) {
      setMsg("Guardá primero el documento.");
      return;
    }
    const d = docs.find((x) => x.id === selectedId);
    if (!d?.payload) return;
    const text =
      d.kind === "budget"
        ? formatBudgetWhatsApp(d.payload as BudgetPayload, d.clientName)
        : formatCompletionWhatsApp(d.payload as CompletionPayload, d.clientName);
    await navigator.clipboard.writeText(text);
    setMsg("Texto copiado al portapapeles.");
  }

  function openPdf() {
    if (selectedId === "new" || selectedId === null) return;
    window.open(`/api/oficios/me/job-documents/${selectedId}/pdf`, "_blank");
  }

  async function sendWa() {
    if (selectedId === "new" || selectedId === null) {
      setMsg("Guardá primero el documento.");
      return;
    }
    setMsg(null);
    const r = await fetch(`/api/oficios/me/job-documents/${selectedId}/send-whatsapp`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      setMsg((e as { error?: string }).error ?? "No se pudo enviar");
      return;
    }
    setMsg("Enviado por WhatsApp (si la integración está configurada).");
    await qc.invalidateQueries({ queryKey: ["job-documents", tab] });
  }

  const totalPreview = tab === "budget" ? computeBudgetTotal(budget) : null;

  return (
    <div>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Presupuestos y trabajos</h1>
      <p style={{ color: "var(--gray-600)", marginBottom: "1.25rem", fontSize: "0.95rem" }}>
        Creá presupuestos o informes de fin de obra, exportá PDF y enviá el resumen por WhatsApp al cliente.
      </p>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
        <button
          type="button"
          onClick={() => {
            setTab("budget");
            resetFormForTab("budget");
          }}
          style={{
            ...btnGhost,
            fontWeight: tab === "budget" ? 700 : 500,
            borderColor: tab === "budget" ? "var(--blue-600)" : "var(--gray-300)",
          }}
        >
          Presupuestos
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("completion");
            resetFormForTab("completion");
          }}
          style={{
            ...btnGhost,
            fontWeight: tab === "completion" ? 700 : 500,
            borderColor: tab === "completion" ? "var(--blue-600)" : "var(--gray-300)",
          }}
        >
          Fin de obra
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)",
          gap: "1.25rem",
          alignItems: "start",
        }}
      >
        <div style={{ background: "#fff", borderRadius: 12, padding: "1rem", border: "1px solid var(--gray-200)" }}>
          <h2 style={{ fontSize: "1rem", marginBottom: "0.75rem" }}>Documentos</h2>
          {isPending ? (
            <p style={{ color: "var(--gray-500)" }}>Cargando…</p>
          ) : docs.length === 0 ? (
            <p style={{ color: "var(--gray-500)", fontSize: "0.9rem" }}>No hay documentos aún.</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {docs.map((d) => (
                <li key={d.id} style={{ marginBottom: "0.5rem" }}>
                  <button
                    type="button"
                    onClick={() => loadDoc(d)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "0.5rem 0.6rem",
                      borderRadius: 8,
                      border:
                        selectedId === d.id ? "1px solid var(--blue-500)" : "1px solid var(--gray-200)",
                      background: selectedId === d.id ? "var(--blue-50)" : "#fff",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                      {d.clientName || "Sin nombre"} · {d.status === "sent" ? "Enviado" : "Borrador"}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--gray-600)" }}>
                      #{d.id} · {new Date(d.updatedAt).toLocaleString("es-AR")}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div style={{ background: "#fff", borderRadius: 12, padding: "1rem", border: "1px solid var(--gray-200)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "1rem", margin: 0 }}>{selectedId === "new" ? "Nuevo" : "Editar"}</h2>
            <button type="button" style={{ ...btnGhost, fontSize: "0.85rem" }} onClick={() => resetFormForTab(tab)}>
              Nuevo borrador
            </button>
          </div>

          <label style={{ display: "block", marginBottom: "0.75rem" }}>
            <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Cliente</span>
            <input style={inputStyle} value={clientName} onChange={(e) => setClientName(e.target.value)} />
          </label>
          <label style={{ display: "block", marginBottom: "0.75rem" }}>
            <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Teléfono (WhatsApp)</span>
            <input style={inputStyle} value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} />
          </label>
          <label style={{ display: "block", marginBottom: "1rem" }}>
            <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Cita vinculada (opcional)</span>
            <select
              style={inputStyle}
              value={appointmentId}
              onChange={(e) => setAppointmentId(e.target.value)}
            >
              <option value="">— Ninguna —</option>
              {citas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.date} {c.time} — {c.title}
                  {c.clientName ? ` (${c.clientName})` : ""}
                </option>
              ))}
            </select>
          </label>

          {tab === "budget" ? (
            <>
              <p style={{ fontSize: "0.9rem", fontWeight: 600, marginBottom: "0.5rem" }}>Materiales</p>
              {budget.materials.map((m, i) => (
                <div
                  key={i}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 70px 90px 90px 36px",
                    gap: "0.35rem",
                    marginBottom: "0.35rem",
                    alignItems: "center",
                  }}
                >
                  <input
                    style={inputStyle}
                    placeholder="Descripción"
                    value={m.description}
                    onChange={(e) => {
                      const next = [...budget.materials];
                      next[i] = { ...next[i]!, description: e.target.value };
                      setBudget({ ...budget, materials: next });
                    }}
                  />
                  <input
                    style={inputStyle}
                    placeholder="Cant."
                    type="number"
                    value={m.quantity ?? ""}
                    onChange={(e) => {
                      const next = [...budget.materials];
                      const q = e.target.value === "" ? undefined : Number(e.target.value);
                      next[i] = { ...next[i]!, quantity: q };
                      setBudget({ ...budget, materials: next });
                    }}
                  />
                  <input
                    style={inputStyle}
                    placeholder="P. unit."
                    type="number"
                    value={m.unitPrice ?? ""}
                    onChange={(e) => {
                      const next = [...budget.materials];
                      const q = e.target.value === "" ? undefined : Number(e.target.value);
                      next[i] = { ...next[i]!, unitPrice: q };
                      setBudget({ ...budget, materials: next });
                    }}
                  />
                  <input
                    style={inputStyle}
                    placeholder="Subt."
                    type="number"
                    readOnly
                    value={
                      m.lineTotal != null
                        ? m.lineTotal
                        : m.quantity != null && m.unitPrice != null
                          ? Math.round(m.quantity * m.unitPrice * 100) / 100
                          : ""
                    }
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = budget.materials.filter((_, j) => j !== i);
                      setBudget({ ...budget, materials: next, total: computeBudgetTotal({ ...budget, materials: next }) });
                    }}
                    style={{ border: "none", background: "transparent", cursor: "pointer", color: "var(--red-600)" }}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                style={{ ...btnGhost, marginBottom: "1rem", fontSize: "0.85rem" }}
                onClick={() =>
                  setBudget({
                    ...budget,
                    materials: [...budget.materials, { description: "" }],
                  })
                }
              >
                + Línea
              </button>
              <label style={{ display: "block", marginBottom: "0.5rem" }}>
                <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Mano de obra</span>
                <input
                  style={inputStyle}
                  type="number"
                  value={budget.laborAmount ?? 0}
                  onChange={(e) =>
                    setBudget({ ...budget, laborAmount: Number(e.target.value) || 0 })
                  }
                />
              </label>
              <label style={{ display: "block", marginBottom: "0.5rem" }}>
                <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Impuestos / otros</span>
                <input
                  style={inputStyle}
                  type="number"
                  value={budget.tax ?? 0}
                  onChange={(e) => setBudget({ ...budget, tax: Number(e.target.value) || 0 })}
                />
              </label>
              <label style={{ display: "block", marginBottom: "0.75rem" }}>
                <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Moneda</span>
                <input
                  style={inputStyle}
                  value={budget.currency ?? "ARS"}
                  onChange={(e) => setBudget({ ...budget, currency: e.target.value })}
                />
              </label>
              <label style={{ display: "block", marginBottom: "0.75rem" }}>
                <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Notas</span>
                <textarea
                  style={{ ...inputStyle, minHeight: 72 }}
                  value={budget.notes ?? ""}
                  onChange={(e) => setBudget({ ...budget, notes: e.target.value })}
                />
              </label>
              <p style={{ fontWeight: 700, marginBottom: "1rem" }}>
                Total estimado: {totalPreview != null ? totalPreview.toFixed(2) : "—"} {budget.currency ?? "ARS"}
              </p>
            </>
          ) : (
            <>
              <label style={{ display: "block", marginBottom: "0.75rem" }}>
                <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>Trabajo realizado</span>
                <textarea
                  style={{ ...inputStyle, minHeight: 120 }}
                  value={completion.workDescription}
                  onChange={(e) => setCompletion({ ...completion, workDescription: e.target.value })}
                />
              </label>
              <label style={{ display: "block", marginBottom: "1rem" }}>
                <span style={{ display: "block", fontSize: "0.85rem", marginBottom: 4 }}>
                  Ítems (uno por línea, opcional)
                </span>
                <textarea
                  style={{ ...inputStyle, minHeight: 88 }}
                  value={itemLines}
                  onChange={(e) => setItemLines(e.target.value)}
                />
              </label>
            </>
          )}

          {msg ? (
            <p style={{ fontSize: "0.9rem", color: "var(--gray-700)", marginBottom: "0.75rem" }}>{msg}</p>
          ) : null}

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            <button type="button" style={btnPrimary} onClick={() => void save()} disabled={saving}>
              {saving ? "Guardando…" : "Guardar"}
            </button>
            <button type="button" style={btnGhost} onClick={() => void copyWa()} disabled={selectedId === "new"}>
              Copiar texto WA
            </button>
            <button type="button" style={btnGhost} onClick={openPdf} disabled={selectedId === "new"}>
              PDF
            </button>
            <button type="button" style={btnGhost} onClick={() => void sendWa()} disabled={selectedId === "new"}>
              Enviar WhatsApp
            </button>
            {selectedId !== "new" && selectedId !== null ? (
              <button type="button" style={{ ...btnGhost, color: "var(--red-700)" }} onClick={() => void removeDoc()}>
                Borrar
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
