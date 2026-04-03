"use client";

import { useState, useEffect } from "react";

type Profile = {
  id: number;
  bio: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  yearsExperience: number | null;
  status: string;
  categoryName: string | null;
  categoryIcon: string | null;
  neighborhoodId: number | null;
  neighborhoodName: string | null;
  address: string | null;
  provincia: string | null;
  localidad: string | null;
  priceBand: string | null;
  languages: string | null;
  acceptsUrgent: boolean | null;
};

type Neighborhood = { id: number; name: string; slug: string; jurisdiction: "caba" | "pba" };

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.625rem 0.875rem",
  borderRadius: 8,
  border: "1.5px solid var(--gray-200)",
  fontSize: "0.9375rem",
  outline: "none",
  fontFamily: "'DM Sans', sans-serif",
  color: "var(--gray-900)",
  background: "#fff",
  boxSizing: "border-box",
};

export default function ConfiguracionPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [form, setForm] = useState({
    bio: "",
    phone: "",
    whatsapp: "",
    instagram: "",
    yearsExperience: "",
    neighborhoodId: "",
    provincia: "",
    localidad: "",
    address: "",
    priceBand: "",
    languages: "",
    acceptsUrgent: false,
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/oficios/me", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/neighborhoods").then((r) => r.json()),
    ]).then(([profileData, nbData]) => {
      if (profileData.profile) {
        const p = profileData.profile as Profile;
        setProfile(p);
        setForm({
          bio: p.bio ?? "",
          phone: p.phone ?? "",
          whatsapp: p.whatsapp ?? "",
          instagram: p.instagram ?? "",
          yearsExperience: p.yearsExperience ? String(p.yearsExperience) : "",
          neighborhoodId: p.neighborhoodId ? String(p.neighborhoodId) : "",
          provincia: p.provincia ?? "",
          localidad: p.localidad ?? "",
          address: p.address ?? "",
          priceBand: p.priceBand ?? "",
          languages: p.languages ?? "",
          acceptsUrgent: !!p.acceptsUrgent,
        });
      }
      if (Array.isArray(nbData)) setNeighborhoods(nbData);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setSaveError(null);
    const res = await fetch("/api/oficios/me", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        yearsExperience: form.yearsExperience ? parseInt(form.yearsExperience, 10) : null,
        neighborhoodId: form.neighborhoodId ? parseInt(form.neighborhoodId, 10) : null,
        priceBand: form.priceBand || null,
        languages: form.languages.trim() || null,
        acceptsUrgent: form.acceptsUrgent,
      }),
    });
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } else {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setSaveError(data.error ?? "No se pudo guardar");
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div style={{ padding: "3rem 2rem", textAlign: "center" }}>
        <p style={{ color: "var(--gray-400)" }}>Cargando...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div style={{ padding: "3rem 2rem", textAlign: "center", background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16 }}>
        <p style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>⚙️</p>
        <p style={{ color: "var(--gray-500)" }}>
          Todavía no tenés un perfil publicado.{" "}
          <a href="/registrar/oficio" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
            Publicar mi oficio →
          </a>
        </p>
      </div>
    );
  }

  const fields: {
    label: string;
    key: "whatsapp" | "phone" | "instagram" | "yearsExperience";
    type?: string;
    placeholder?: string;
  }[] = [
    { label: "WhatsApp", key: "whatsapp", placeholder: "+54 9 11 1234-5678" },
    { label: "Teléfono", key: "phone", placeholder: "+54 11 1234-5678" },
    { label: "Instagram", key: "instagram", placeholder: "@tu_usuario" },
    { label: "Años de experiencia", key: "yearsExperience", type: "number", placeholder: "5" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

      {/* Info del perfil */}
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", gap: "1rem" }}>
        <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg, var(--blue-600), var(--blue-800))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.25rem", flexShrink: 0 }}>
          {profile.categoryIcon ?? "🛠️"}
        </div>
        <div>
          <p style={{ fontWeight: 700, color: "var(--blue-950)", fontSize: "0.9375rem" }}>{profile.categoryName ?? "Oficio"}</p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)" }}>
            {profile.neighborhoodName ? `📍 ${profile.neighborhoodName}` : "Sin barrio"}
            {" · "}
            <span style={{
              fontWeight: 600,
              color: profile.status === "approved" ? "#15803d" : profile.status === "pending" ? "#a16207" : "#b91c1c",
            }}>
              {profile.status === "approved" ? "✓ Aprobado" : profile.status === "pending" ? "⏳ En revisión" : "Rechazado"}
            </span>
          </p>
        </div>
      </div>

      {/* Formulario */}
      <form onSubmit={handleSave} style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 16, padding: "1.75rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.125rem", color: "var(--blue-950)", marginBottom: "0.25rem" }}>
          Editar perfil
        </h2>

        {/* Bio */}
        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
            Descripción / Bio
          </label>
          <textarea
            placeholder="Contá brevemente tu experiencia y especialidades..."
            value={form.bio}
            onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            rows={4}
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </div>

        {/* Provincia */}
        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
            Provincia
          </label>
          <select
            value={form.provincia}
            onChange={(e) => setForm((f) => ({ ...f, provincia: e.target.value }))}
            style={{ ...inputStyle, cursor: "pointer" }}
          >
            <option value="">Seleccioná una provincia</option>
            <option value="caba">Ciudad Autónoma de Buenos Aires</option>
            <option value="pba">Provincia de Buenos Aires</option>
          </select>
        </div>

        {/* Localidad */}
        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
            Localidad
          </label>
          <input
            type="text"
            placeholder={form.provincia === "pba" ? "Ej: Quilmes, Avellaneda, La Plata" : "Ej: Palermo, Caballito"}
            value={form.localidad}
            onChange={(e) => setForm((f) => ({ ...f, localidad: e.target.value }))}
            style={inputStyle}
          />
        </div>

        {/* Dirección */}
        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
            Dirección
          </label>
          <input
            type="text"
            placeholder="Ej: Av. Corrientes 1234, Piso 2"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            style={inputStyle}
          />
        </div>

        {/* Zona principal (CABA o PBA) */}
        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
            Zona principal de trabajo
          </label>
          <select
            value={form.neighborhoodId}
            onChange={(e) => {
              const id = e.target.value;
              const nb = neighborhoods.find((n) => String(n.id) === id);
              setForm((f) => ({
                ...f,
                neighborhoodId: id,
                provincia: nb ? (nb.jurisdiction === "caba" ? "caba" : "pba") : f.provincia,
              }));
            }}
            style={{ ...inputStyle, cursor: "pointer" }}
          >
            <option value="">Seleccioná barrio (CABA) o zona (PBA)</option>
            <optgroup label="Ciudad Autónoma de Buenos Aires">
              {neighborhoods.filter((n) => n.jurisdiction === "caba").map((nb) => (
                <option key={nb.id} value={nb.id}>{nb.name}</option>
              ))}
            </optgroup>
            <optgroup label="Provincia de Buenos Aires">
              {neighborhoods.filter((n) => n.jurisdiction === "pba").map((nb) => (
                <option key={nb.id} value={nb.id}>{nb.name}</option>
              ))}
            </optgroup>
          </select>
        </div>

        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
            Rango de precio orientativo (para búsqueda)
          </label>
          <select
            value={form.priceBand}
            onChange={(e) => setForm((f) => ({ ...f, priceBand: e.target.value }))}
            style={{ ...inputStyle, cursor: "pointer" }}
          >
            <option value="">Sin indicar</option>
            <option value="low">Económico</option>
            <option value="mid">Medio</option>
            <option value="high">Premium</option>
            <option value="unspecified">Prefiero no indicar</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
            Idiomas (separados por coma, ej: es, en)
          </label>
          <input
            type="text"
            placeholder="es, en"
            value={form.languages}
            onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))}
            style={inputStyle}
          />
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", fontSize: "0.9375rem", color: "var(--gray-800)" }}>
          <input
            type="checkbox"
            checked={form.acceptsUrgent}
            onChange={(e) => setForm((f) => ({ ...f, acceptsUrgent: e.target.checked }))}
          />
          Acepto consultas de trabajos urgentes
        </label>

        {/* Campos de texto */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
          {fields.map(({ label, key, type, placeholder }) => (
            <div key={key}>
              <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
                {label}
              </label>
              <input
                type={type ?? "text"}
                placeholder={placeholder}
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                style={inputStyle}
              />
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", paddingTop: "0.25rem" }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              padding: "0.75rem 1.75rem",
              borderRadius: 10,
              border: "none",
              background: saving ? "var(--gray-300)" : "var(--blue-600)",
              color: "#fff",
              fontWeight: 700,
              fontSize: "0.9375rem",
              cursor: saving ? "not-allowed" : "pointer",
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            {saving ? "Guardando..." : "Guardar cambios"}
          </button>
          {saved && (
            <span style={{ fontSize: "0.875rem", color: "#15803d", fontWeight: 600 }}>
              ✓ Cambios guardados
            </span>
          )}
        </div>
        {saveError && (
          <p style={{ margin: 0, fontSize: "0.875rem", color: "#b91c1c", maxWidth: 520 }}>{saveError}</p>
        )}
      </form>
    </div>
  );
}
