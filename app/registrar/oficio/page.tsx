"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";

const CATEGORIES = [
  { label: "Plomería", slug: "plomeria", id: 1 },
  { label: "Gasista", slug: "gasista", id: 2 },
  { label: "Electricidad", slug: "electricidad", id: 3 },
  { label: "Pintura", slug: "pintura", id: 4 },
  { label: "Personal doméstico", slug: "personal-domestico", id: 5 },
  { label: "Carpintería", slug: "carpinteria", id: 6 },
  { label: "Cerrajería", slug: "cerrajeria", id: 7 },
  { label: "Jardinería", slug: "jardineria", id: 8 },
  { label: "Mudanzas", slug: "mudanzas", id: 9 },
  { label: "Albañilería", slug: "albanileria", id: 10 },
];

const STEPS = ["Oficio", "Datos", "Contacto", "Revisar"];

function StepIndicator({ current }: { current: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: "2.5rem" }}>
      {STEPS.map((step, i) => (
        <div key={step} style={{ display: "flex", alignItems: "center", flex: i < STEPS.length - 1 ? 1 : "none" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.375rem" }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: i < current ? "var(--blue-600)" : i === current ? "var(--blue-600)" : "var(--gray-200)",
                color: i <= current ? "#fff" : "var(--gray-500)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.875rem",
                transition: "background 0.2s",
              }}
            >
              {i < current ? "✓" : i + 1}
            </div>
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: i === current ? 700 : 400,
                color: i === current ? "var(--blue-600)" : "var(--gray-400)",
                whiteSpace: "nowrap",
              }}
            >
              {step}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div
              style={{
                flex: 1,
                height: 2,
                background: i < current ? "var(--blue-600)" : "var(--gray-200)",
                margin: "0 0.5rem",
                marginBottom: "1.5rem",
                transition: "background 0.2s",
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "0.75rem 1rem",
  borderRadius: 10,
  border: "1.5px solid var(--gray-200)",
  fontSize: "0.9375rem",
  outline: "none",
  fontFamily: "'DM Sans', sans-serif",
  color: "var(--gray-900)",
  transition: "border-color 0.15s",
};

export default function RegistrarOficioPage() {
  const router = useRouter();
  const { data: sessionData, isPending } = useSession();
  const user = sessionData?.user ?? null;
  const isLoaded = !isPending;

  useEffect(() => {
    if (isLoaded && !user) router.replace("/login?redirect=/registrar/oficio");
  }, [isLoaded, user, router]);

  const [step, setStep] = useState(0);
  const [categoryIds, setCategoryIds] = useState<number[]>([1, 3]);
  const [otroOficio, setOtroOficio] = useState("");
  const [form, setForm] = useState({
    bio: "Plomero y electricista con más de 10 años de experiencia en CABA. Especializado en instalaciones sanitarias, destapes y reparaciones eléctricas domiciliarias. Trabajo con garantía escrita.",
    yearsExperience: "10",
    whatsapp: "+54 9 11 2345-6789",
    phone: "",
    provincia: "",
    localidad: "",
    address: "",
  });

  function toggleCategory(id: number) {
    setCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }
  const [dniFrente, setDniFrente] = useState<File | null>(null);
  const [dniDorso, setDniDorso] = useState<File | null>(null);
  const [showPhone, setShowPhone] = useState(false);
  const [socials, setSocials] = useState<{ network: string; handle: string }[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const SOCIAL_NETWORKS = [
    { value: "instagram", label: "Instagram", icon: "📸", placeholder: "@tu_usuario" },
    { value: "tiktok", label: "TikTok", icon: "🎵", placeholder: "@tu_usuario" },
    { value: "facebook", label: "Facebook", icon: "📘", placeholder: "facebook.com/tu_perfil" },
    { value: "x", label: "X / Twitter", icon: "🐦", placeholder: "@tu_usuario" },
    { value: "linkedin", label: "LinkedIn", icon: "💼", placeholder: "linkedin.com/in/tu_perfil" },
  ];

  function addSocial() {
    const used = socials.map((s) => s.network);
    const next = SOCIAL_NETWORKS.find((n) => !used.includes(n.value));
    if (next) setSocials((s) => [...s, { network: next.value, handle: "" }]);
  }

  function updateSocial(i: number, field: "network" | "handle", value: string) {
    setSocials((s) => s.map((item, idx) => idx === i ? { ...item, [field]: value } : item));
  }

  function removeSocial(i: number) {
    setSocials((s) => s.filter((_, idx) => idx !== i));
  }

  function update(field: string, value: string | number) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function next() {
    if (step === 0 && categoryIds.length === 0 && !otroOficio.trim()) {
      setErrorMsg("Seleccioná al menos un oficio");
      return;
    }
    if (step === 1 && !dniFrente) {
      setErrorMsg("Subí la foto del frente del DNI");
      return;
    }
    if (step === 1 && !dniDorso) {
      setErrorMsg("Subí la foto del dorso del DNI");
      return;
    }
    setErrorMsg("");
    setStep((s) => s + 1);
  }

  async function submit() {
    setStatus("loading");
    setErrorMsg("");

    const res = await fetch("/api/oficios", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryIds,
        otroOficio: otroOficio.trim() || null,
        bio: form.bio || null,
        yearsExperience: form.yearsExperience ? parseInt(form.yearsExperience) : null,
        phone: showPhone ? form.phone || null : null,
        whatsapp: form.whatsapp || null,
        instagram: socials.find((s) => s.network === "instagram")?.handle || null,
        provincia: form.provincia || null,
        localidad: form.localidad || null,
        address: form.address || null,
      }),
    });

    if (res.ok) {
      if (dniFrente && dniDorso) {
        try {
          const fd = new FormData();
          fd.append("frente", dniFrente);
          fd.append("dorso", dniDorso);
          const dniRes = await fetch("/api/oficios/me/dni", {
            method: "POST",
            body: fd,
            credentials: "include",
          });
          if (!dniRes.ok) {
            const d = (await dniRes.json().catch(() => ({}))) as { error?: string };
            console.warn("Subida DNI:", d.error ?? dniRes.status);
          }
        } catch (e) {
          console.warn("Subida DNI falló", e);
        }
      }
      router.push("/registrar/oficio/exito");
    } else {
      const data = await res.json();
      setErrorMsg(data.error ?? "Error al registrar el oficio");
      setStatus("error");
    }
  }

  if (!isLoaded || !user) return null;

  return (
    <div
      style={{
        minHeight: "80vh",
        background: "var(--gray-50)",
        padding: "3rem 1.5rem",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: 560 }}>
        <div style={{ marginBottom: "2rem", textAlign: "center" }}>
          <h1
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "2rem",
              color: "var(--blue-950)",
              marginBottom: "0.5rem",
            }}
          >
            Publicá tu oficio
          </h1>
          <p style={{ color: "var(--gray-500)" }}>
            Conectate con clientes de tu barrio en CABA
          </p>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 16,
            padding: "2rem",
            boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
          }}
        >
          <StepIndicator current={step} />

          {/* Step 0: Oficio */}
          {step === 0 && (
            <div>
              <p style={{ fontWeight: 700, color: "var(--gray-800)", marginBottom: "0.375rem" }}>
                ¿Cuál es tu oficio?
              </p>
              <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", marginBottom: "1rem" }}>
                Podés seleccionar más de uno.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.625rem" }}>
                {CATEGORIES.map((cat) => {
                  const selected = categoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => { toggleCategory(cat.id); setErrorMsg(""); }}
                      style={{
                        padding: "0.75rem 1rem",
                        borderRadius: 10,
                        border: selected ? "2px solid var(--blue-600)" : "1.5px solid var(--gray-200)",
                        background: selected ? "var(--blue-50)" : "#fff",
                        color: selected ? "var(--blue-700)" : "var(--gray-700)",
                        fontWeight: selected ? 700 : 400,
                        fontSize: "0.9375rem",
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "border-color 0.15s, background 0.15s, color 0.15s",
                      }}
                    >
                      {cat.label}
                    </button>
                  );
                })}

                {/* Otro */}
                <button
                  type="button"
                  onClick={() => {
                    if (otroOficio === "" && !categoryIds.includes(-1)) {
                      setCategoryIds((prev) => [...prev, -1]);
                    }
                  }}
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: 10,
                    border: categoryIds.includes(-1) ? "2px solid var(--blue-600)" : "1.5px solid var(--gray-200)",
                    background: categoryIds.includes(-1) ? "var(--blue-50)" : "#fff",
                    color: categoryIds.includes(-1) ? "var(--blue-700)" : "var(--gray-700)",
                    fontWeight: categoryIds.includes(-1) ? 700 : 400,
                    fontSize: "0.9375rem",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "border-color 0.15s, background 0.15s, color 0.15s",
                  }}
                >
                  Otro
                </button>
              </div>

              {/* Campo libre para "Otro" */}
              {categoryIds.includes(-1) && (
                <div style={{ marginTop: "0.75rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <input
                    type="text"
                    autoFocus
                    placeholder="Ej: Técnico en aires acondicionados"
                    value={otroOficio}
                    onChange={(e) => setOtroOficio(e.target.value)}
                    style={{ ...inputStyle, flex: 1 }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                  />
                  <button
                    type="button"
                    onClick={() => { setCategoryIds((prev) => prev.filter((c) => c !== -1)); setOtroOficio(""); }}
                    style={{ fontSize: "0.8125rem", color: "var(--gray-400)", background: "none", border: "none", cursor: "pointer", padding: 0, whiteSpace: "nowrap" }}
                  >
                    Quitar
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Step 1: Datos personales */}
          {step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <p style={{ fontWeight: 700, color: "var(--gray-800)" }}>Datos personales</p>

              {/* Fotos del DNI */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.375rem" }}>
                  <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)" }}>
                    Foto del DNI <span style={{ color: "var(--blue-600)" }}>*</span>
                  </label>
                  <Link
                    href="/registrar/oficio/privacidad-dni"
                    target="_blank"
                    style={{ fontSize: "0.8125rem", color: "var(--blue-600)", textDecoration: "none" }}
                  >
                    ¿Por qué lo pedimos?
                  </Link>
                </div>
                <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginBottom: "0.875rem" }}>
                  Solo para verificar que sos una persona real. Nadie más lo ve.
                </p>

                {(!dniFrente || !dniDorso) && (
                  <button
                    type="button"
                    onClick={() => {
                      function makeMockFile(label: string): File {
                        const canvas = document.createElement("canvas");
                        canvas.width = 320;
                        canvas.height = 200;
                        const ctx = canvas.getContext("2d")!;
                        ctx.fillStyle = "#e0e7ff";
                        ctx.fillRect(0, 0, 320, 200);
                        ctx.fillStyle = "#3730a3";
                        ctx.font = "bold 22px sans-serif";
                        ctx.textAlign = "center";
                        ctx.fillText("DNI " + label, 160, 110);
                        const dataUrl = canvas.toDataURL("image/png");
                        const byteStr = atob(dataUrl.split(",")[1]);
                        const arr = new Uint8Array(byteStr.length);
                        for (let i = 0; i < byteStr.length; i++) arr[i] = byteStr.charCodeAt(i);
                        return new File([arr], `dni-${label.toLowerCase()}-prueba.png`, { type: "image/png" });
                      }
                      if (!dniFrente) setDniFrente(makeMockFile("Frente"));
                      if (!dniDorso) setDniDorso(makeMockFile("Dorso"));
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.375rem",
                      marginBottom: "0.75rem",
                      padding: "0.375rem 0.875rem",
                      borderRadius: 6,
                      border: "1.5px dashed #a5b4fc",
                      background: "#eef2ff",
                      color: "#4338ca",
                      fontSize: "0.8125rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    ⚡ Usar fotos de prueba
                  </button>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  {(["frente", "dorso"] as const).map((lado) => {
                    const file = lado === "frente" ? dniFrente : dniDorso;
                    const setFile = lado === "frente" ? setDniFrente : setDniDorso;
                    const preview = file ? URL.createObjectURL(file) : null;
                    return (
                      <label
                        key={lado}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem",
                          padding: "1rem",
                          borderRadius: 10,
                          border: file ? "2px solid var(--blue-400)" : "1.5px dashed var(--gray-300)",
                          background: file ? "var(--blue-50)" : "var(--gray-50)",
                          cursor: "pointer",
                          minHeight: 100,
                          transition: "border-color 0.15s, background 0.15s",
                          overflow: "hidden",
                          position: "relative",
                        }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const f = e.target.files?.[0] ?? null;
                            setFile(f);
                            setErrorMsg("");
                          }}
                        />
                        {preview ? (
                          <img
                            src={preview}
                            alt={`DNI ${lado}`}
                            style={{ width: "100%", height: 80, objectFit: "cover", borderRadius: 6 }}
                          />
                        ) : (
                          <span style={{ fontSize: "1.75rem" }}>🪪</span>
                        )}
                        <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: file ? "var(--blue-700)" : "var(--gray-500)", textAlign: "center" }}>
                          {file ? file.name.length > 20 ? file.name.slice(0, 18) + "…" : file.name : `DNI ${lado === "frente" ? "Frente" : "Dorso"}`}
                        </span>
                        {file && (
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); setFile(null); }}
                            style={{ position: "absolute", top: 6, right: 8, fontSize: "0.75rem", color: "var(--gray-400)", background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 1 }}
                          >
                            ✕
                          </button>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
                  Años de experiencia
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  placeholder="ej: 5"
                  value={form.yearsExperience}
                  onChange={(e) => update("yearsExperience", e.target.value)}
                  style={{ ...inputStyle, width: 120 }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                />
              </div>

              <div>
                <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
                  Descripción de tu trabajo
                </label>
                <textarea
                  rows={4}
                  placeholder="Contá tu experiencia, en qué te especializás, tipo de trabajos que hacés..."
                  value={form.bio}
                  onChange={(e) => update("bio", e.target.value)}
                  style={{ ...inputStyle, resize: "vertical" }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                />
              </div>
            </div>
          )}

          {/* Step 2: Contacto */}
          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div>
                <p style={{ fontWeight: 700, color: "var(--gray-800)" }}>Información de contacto</p>
                <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", marginTop: "0.25rem" }}>
                  Visible para los usuarios que busquen tu perfil.
                </p>
              </div>

              {/* Ubicación */}
              <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem", padding: "1rem", background: "var(--gray-50)", borderRadius: 10, border: "1.5px solid var(--gray-200)" }}>
                <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", margin: 0 }}>📍 Ubicación</p>
                <div>
                  <label style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>Provincia</label>
                  <select
                    value={form.provincia}
                    onChange={(e) => update("provincia", e.target.value)}
                    style={{ ...inputStyle, cursor: "pointer" }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                  >
                    <option value="">Seleccioná una provincia</option>
                    <option value="caba">Ciudad Autónoma de Buenos Aires</option>
                    <option value="pba">Provincia de Buenos Aires</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>Localidad</label>
                  <input
                    type="text"
                    placeholder={form.provincia === "pba" ? "Ej: Quilmes, La Plata" : "Ej: Palermo, Caballito"}
                    value={form.localidad}
                    onChange={(e) => update("localidad", e.target.value)}
                    style={inputStyle}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>Dirección <span style={{ fontWeight: 400, color: "var(--gray-400)" }}>(opcional)</span></label>
                  <input
                    type="text"
                    placeholder="Ej: Av. Corrientes 1234"
                    value={form.address}
                    onChange={(e) => update("address", e.target.value)}
                    style={inputStyle}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                  />
                </div>
              </div>

              {/* WhatsApp — siempre visible */}
              <div>
                <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
                  💬 WhatsApp
                </label>
                <input
                  type="text"
                  placeholder="+54 9 11 1234-5678"
                  value={form.whatsapp}
                  onChange={(e) => update("whatsapp", e.target.value)}
                  style={inputStyle}
                  onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                  onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                />
              </div>

              {/* Teléfono — opcional */}
              {showPhone ? (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.375rem" }}>
                    <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)" }}>
                      📞 Teléfono
                    </label>
                    <button
                      type="button"
                      onClick={() => { setShowPhone(false); update("phone", ""); }}
                      style={{ fontSize: "0.8125rem", color: "var(--gray-400)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                    >
                      Quitar
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="011 1234-5678"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                    style={inputStyle}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPhone(true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.625rem 1rem",
                    borderRadius: 8,
                    border: "1.5px dashed var(--gray-200)",
                    background: "transparent",
                    color: "var(--gray-500)",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    cursor: "pointer",
                    alignSelf: "flex-start",
                  }}
                >
                  <span style={{ fontSize: "1rem" }}>＋</span> Agregar teléfono
                </button>
              )}

              {/* Redes sociales — dinámicas */}
              {socials.map((social, i) => {
                const net = SOCIAL_NETWORKS.find((n) => n.value === social.network)!;
                const usedNetworks = socials.map((s, idx) => idx !== i ? s.network : null);
                return (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.375rem" }}>
                      <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)" }}>
                        Red social
                      </label>
                      <button
                        type="button"
                        onClick={() => removeSocial(i)}
                        style={{ fontSize: "0.8125rem", color: "var(--gray-400)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                      >
                        Quitar
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: "0.625rem" }}>
                      <select
                        value={social.network}
                        onChange={(e) => updateSocial(i, "network", e.target.value)}
                        style={{ ...inputStyle, width: 160, flexShrink: 0, cursor: "pointer" }}
                        onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                        onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                      >
                        {SOCIAL_NETWORKS.map((n) => (
                          <option key={n.value} value={n.value} disabled={usedNetworks.includes(n.value)}>
                            {n.icon} {n.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder={net.placeholder}
                        value={social.handle}
                        onChange={(e) => updateSocial(i, "handle", e.target.value)}
                        style={inputStyle}
                        onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
                        onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
                      />
                    </div>
                  </div>
                );
              })}

              {socials.length < SOCIAL_NETWORKS.length && (
                <button
                  type="button"
                  onClick={addSocial}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.625rem 1rem",
                    borderRadius: 8,
                    border: "1.5px dashed var(--gray-200)",
                    background: "transparent",
                    color: "var(--gray-500)",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    cursor: "pointer",
                    alignSelf: "flex-start",
                  }}
                >
                  <span style={{ fontSize: "1rem" }}>＋</span> Agregar red social
                </button>
              )}
            </div>
          )}

          {/* Step 3: Revisar */}
          {step === 3 && (
            <div>
              <p style={{ fontWeight: 700, color: "var(--gray-800)", marginBottom: "1.25rem" }}>
                Revisá tu información
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {[
                  {
                    label: "Oficios",
                    value: [
                      ...categoryIds.filter((id) => id !== -1).map((id) => CATEGORIES.find((c) => c.id === id)?.label),
                      ...(categoryIds.includes(-1) && otroOficio.trim() ? [otroOficio.trim()] : []),
                    ].join(", ") || "—",
                  },
                  { label: "DNI frente", value: dniFrente ? "✓ Subido" : "—" },
                  { label: "DNI dorso", value: dniDorso ? "✓ Subido" : "—" },
                  { label: "Años de experiencia", value: form.yearsExperience || "—" },
                  { label: "📍 Provincia", value: form.provincia === "caba" ? "CABA" : form.provincia === "pba" ? "Provincia de Buenos Aires" : "—" },
                  { label: "Localidad", value: form.localidad || "—" },
                  { label: "Dirección", value: form.address || "—" },
                  { label: "💬 WhatsApp", value: form.whatsapp || "—" },
                  ...(showPhone ? [{ label: "📞 Teléfono", value: form.phone || "—" }] : []),
                  ...socials.map((s) => {
                    const net = SOCIAL_NETWORKS.find((n) => n.value === s.network)!;
                    return { label: `${net.icon} ${net.label}`, value: s.handle || "—" };
                  }),
                ].map((row) => (
                  <div key={row.label} style={{ display: "flex", justifyContent: "space-between", padding: "0.625rem 0", borderBottom: "1px solid var(--gray-100)" }}>
                    <span style={{ fontSize: "0.875rem", color: "var(--gray-500)" }}>{row.label}</span>
                    <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-800)" }}>{row.value}</span>
                  </div>
                ))}
              </div>
              <div
                style={{
                  marginTop: "1.25rem",
                  padding: "1rem",
                  background: "var(--amber-100)",
                  borderRadius: 10,
                  border: "1px solid #fcd34d",
                  fontSize: "0.875rem",
                  color: "#92400e",
                }}
              >
                ⚠️ Tu perfil quedará en revisión y será aprobado en las próximas 24–48 horas.
              </div>
            </div>
          )}

          {errorMsg && (
            <p
              style={{
                marginTop: "1rem",
                fontSize: "0.875rem",
                color: "#dc2626",
                background: "#fef2f2",
                padding: "0.625rem 0.875rem",
                borderRadius: 8,
                border: "1px solid #fecaca",
              }}
            >
              {errorMsg}
            </p>
          )}

          {/* Navigation */}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "2rem", gap: "0.75rem" }}>
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                style={{
                  padding: "0.75rem 1.5rem",
                  borderRadius: 10,
                  border: "1.5px solid var(--gray-200)",
                  background: "#fff",
                  color: "var(--gray-700)",
                  fontWeight: 600,
                  fontSize: "0.9375rem",
                  cursor: "pointer",
                }}
              >
                ← Atrás
              </button>
            )}
            <div style={{ flex: 1 }} />
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={next}
                style={{
                  padding: "0.75rem 1.75rem",
                  borderRadius: 10,
                  border: "none",
                  background: "var(--blue-600)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  cursor: "pointer",
                }}
              >
                Continuar →
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={status === "loading"}
                style={{
                  padding: "0.75rem 2rem",
                  borderRadius: 10,
                  border: "none",
                  background: status === "loading" ? "var(--gray-300)" : "var(--blue-600)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  cursor: status === "loading" ? "not-allowed" : "pointer",
                }}
              >
                {status === "loading" ? "Enviando..." : "Publicar mi oficio"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
