"use client";

import { useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";

type Cita = {
  id: number;
  title: string;
  clientName: string | null;
  clientPhone?: string | null;
  date: string;
  time: string;
  notes: string | null;
  status: string;
  source?: string;
};

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

function pad(n: number) { return String(n).padStart(2, "0"); }
function toDateStr(y: number, m: number, d: number) { return `${y}-${pad(m + 1)}-${pad(d)}`; }

export default function CalendarioPage() {
  const queryClient = useQueryClient();
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: "", clientName: "", time: "09:00", notes: "" });
  const [saving, setSaving] = useState(false);

  const mesStr = `${year}-${pad(month + 1)}`;

  const { data: citas = [], isPending, isFetching } = useQuery({
    queryKey: ["citas", mesStr],
    queryFn: async () => {
      const r = await fetch(`/api/citas?mes=${mesStr}`, { credentials: "include" });
      if (!r.ok) throw new Error("No se pudieron cargar las citas");
      return r.json() as Promise<Cita[]>;
    },
    placeholderData: keepPreviousData,
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const citasByDay: Record<string, Cita[]> = {};
  for (const c of citas) {
    if (!citasByDay[c.date]) citasByDay[c.date] = [];
    citasByDay[c.date].push(c);
  }

  const selectedCitas = selectedDay ? (citasByDay[selectedDay] ?? []) : [];

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  }

  async function saveCita() {
    if (!form.title || !selectedDay) return;
    setSaving(true);
    const res = await fetch("/api/citas", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, date: selectedDay }),
    });
    if (res.ok) {
      await res.json();
      await queryClient.invalidateQueries({ queryKey: ["citas", mesStr] });
      setForm({ title: "", clientName: "", time: "09:00", notes: "" });
      setShowModal(false);
    }
    setSaving(false);
  }

  async function updateStatus(id: number, status: string) {
    const res = await fetch("/api/citas", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await queryClient.invalidateQueries({ queryKey: ["citas", mesStr] });
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "0.625rem 0.875rem", borderRadius: 8,
    border: "1.5px solid var(--gray-200)", fontSize: "0.9375rem",
    outline: "none", fontFamily: "'DM Sans', sans-serif", color: "var(--gray-900)",
    background: "#fff",
  };

  return (
    <div style={{ display: "flex", gap: "1.5rem", alignItems: "flex-start", flexWrap: "wrap" }}>

      {/* Calendario */}
      <div style={{ flex: "1 1 300px", background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.5rem" }}>
        {/* Header mes */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
          <button onClick={prevMonth} style={{ background: "none", border: "none", fontSize: "1.25rem", cursor: "pointer", color: "var(--gray-500)", padding: "0.25rem 0.5rem" }}>‹</button>
          <div style={{ textAlign: "center" }}>
            <p style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.125rem", color: "var(--blue-950)", margin: 0 }}>
              {MESES[month]} {year}
            </p>
            {isFetching && (
              <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", margin: "0.25rem 0 0 0" }}>Actualizando…</p>
            )}
          </div>
          <button onClick={nextMonth} style={{ background: "none", border: "none", fontSize: "1.25rem", cursor: "pointer", color: "var(--gray-500)", padding: "0.25rem 0.5rem" }}>›</button>
        </div>

        {isPending && citas.length === 0 && (
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginBottom: "1rem", textAlign: "center" }}>Cargando citas…</p>
        )}

        {/* Días de semana */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.25rem", marginBottom: "0.5rem" }}>
          {DIAS.map((d) => (
            <div key={d} style={{ textAlign: "center", fontSize: "0.75rem", fontWeight: 600, color: "var(--gray-400)", padding: "0.25rem 0" }}>{d}</div>
          ))}
        </div>

        {/* Días del mes */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0.25rem" }}>
          {Array.from({ length: firstDay }).map((_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = toDateStr(year, month, day);
            const hasCitas = !!citasByDay[dateStr]?.length;
            const isToday = dateStr === toDateStr(today.getFullYear(), today.getMonth(), today.getDate());
            const isSelected = dateStr === selectedDay;
            return (
              <button
                key={day}
                onClick={() => setSelectedDay(dateStr)}
                style={{
                  position: "relative",
                  padding: "0.5rem 0.25rem",
                  borderRadius: 8,
                  border: "none",
                  background: isSelected ? "var(--blue-600)" : isToday ? "var(--blue-50)" : "transparent",
                  color: isSelected ? "#fff" : isToday ? "var(--blue-700)" : "var(--gray-700)",
                  fontWeight: isToday || isSelected ? 700 : 400,
                  fontSize: "0.875rem",
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                {day}
                {hasCitas && (
                  <span style={{
                    position: "absolute", bottom: 3, left: "50%", transform: "translateX(-50%)",
                    width: 5, height: 5, borderRadius: "50%",
                    background: isSelected ? "#fff" : "var(--blue-500)",
                    display: "block",
                  }} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Panel lateral del día */}
      <div style={{ flex: "1 1 280px", display: "flex", flexDirection: "column", gap: "1rem" }}>
        {selectedDay ? (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <p style={{ fontWeight: 700, color: "var(--blue-950)", fontSize: "1rem" }}>
                {new Date(selectedDay + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })}
              </p>
              <button
                onClick={() => setShowModal(true)}
                style={{ padding: "0.5rem 1rem", borderRadius: 8, background: "var(--blue-600)", color: "#fff", border: "none", fontWeight: 600, fontSize: "0.875rem", cursor: "pointer" }}
              >
                + Agregar cita
              </button>
            </div>

            {selectedCitas.length === 0 ? (
              <div style={{ padding: "2rem", textAlign: "center", background: "var(--gray-50)", borderRadius: 12, border: "1.5px dashed var(--gray-200)" }}>
                <p style={{ color: "var(--gray-400)", fontSize: "0.9375rem" }}>Sin citas para este día</p>
              </div>
            ) : (
              selectedCitas
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((c) => (
                  <div key={c.id} style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 12, padding: "1rem 1.125rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.25rem" }}>
                      <p style={{ fontWeight: 700, color: "var(--gray-800)", fontSize: "0.9375rem" }}>{c.title}</p>
                      <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--blue-600)" }}>{c.time}</span>
                    </div>
                    {c.clientName && <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)" }}>👤 {c.clientName}</p>}
                    {c.clientPhone && (
                      <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)" }}>📱 {c.clientPhone}</p>
                    )}
                    {c.source === "whatsapp" && (
                      <p style={{ fontSize: "0.75rem", color: "var(--blue-700)", fontWeight: 600, marginTop: "0.15rem" }}>
                        Origen: WhatsApp
                      </p>
                    )}
                    {c.notes && <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.25rem" }}>{c.notes}</p>}
                    <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.625rem" }}>
                      {c.status === "scheduled" && (
                        <>
                          <button onClick={() => updateStatus(c.id, "completed")} style={{ fontSize: "0.75rem", padding: "0.25rem 0.625rem", borderRadius: 6, border: "1px solid #86efac", background: "#f0fdf4", color: "#15803d", cursor: "pointer" }}>✓ Completada</button>
                          <button onClick={() => updateStatus(c.id, "cancelled")} style={{ fontSize: "0.75rem", padding: "0.25rem 0.625rem", borderRadius: 6, border: "1px solid #fca5a5", background: "#fef2f2", color: "#dc2626", cursor: "pointer" }}>✕ Cancelar</button>
                        </>
                      )}
                      {c.status === "completed" && <span style={{ fontSize: "0.75rem", color: "#15803d", fontWeight: 600 }}>✓ Completada</span>}
                      {c.status === "cancelled" && <span style={{ fontSize: "0.75rem", color: "#dc2626", fontWeight: 600 }}>Cancelada</span>}
                    </div>
                  </div>
                ))
            )}
          </>
        ) : (
          <div style={{ padding: "2.5rem 2rem", textAlign: "center", background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16 }}>
            <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>📅</p>
            <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem" }}>Hacé click en un día para ver o agregar citas</p>
          </div>
        )}
      </div>

      {/* Modal nueva cita */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "1rem" }}>
          <div style={{ background: "#fff", borderRadius: 16, padding: "2rem", width: "100%", maxWidth: 420, boxShadow: "0 8px 40px rgba(0,0,0,0.18)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.25rem", color: "var(--blue-950)" }}>Nueva cita</h3>
              <button onClick={() => setShowModal(false)} style={{ background: "none", border: "none", fontSize: "1.25rem", cursor: "pointer", color: "var(--gray-400)", lineHeight: 1 }}>✕</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {[
                { label: "Título *", key: "title", type: "text", placeholder: "Ej: Instalación sanitaria" },
                { label: "Cliente", key: "clientName", type: "text", placeholder: "Nombre del cliente" },
                { label: "Hora *", key: "time", type: "time", placeholder: "" },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>{label}</label>
                  <input type={type} placeholder={placeholder} value={form[key as keyof typeof form]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} style={inputStyle} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>Notas</label>
                <textarea placeholder="Detalles, dirección, etc." value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={3} style={{ ...inputStyle, resize: "vertical" }} />
              </div>
              <button
                onClick={saveCita}
                disabled={saving || !form.title}
                style={{ width: "100%", padding: "0.875rem", borderRadius: 10, border: "none", background: saving || !form.title ? "var(--gray-300)" : "var(--blue-600)", color: "#fff", fontWeight: 700, fontSize: "1rem", cursor: saving || !form.title ? "not-allowed" : "pointer" }}
              >
                {saving ? "Guardando..." : "Guardar cita"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
