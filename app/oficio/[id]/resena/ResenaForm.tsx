"use client";

import { useState, useRef } from "react";
import { useSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

type Props = {
  oficioProfileId: number;
  userName: string;
  categoryName: string;
  categoryIcon: string;
};

const TIME_OPTIONS = [
  "Menos de 1 hora",
  "1-2 horas",
  "Medio día",
  "1 día",
  "2-3 días",
  "1 semana",
  "Más de una semana",
];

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

function StarPicker({
  value,
  onChange,
  size = "1.75rem",
}: {
  value: number;
  onChange: (v: number) => void;
  size?: string;
}) {
  const [hover, setHover] = useState(0);
  return (
    <span style={{ display: "inline-flex", gap: "0.25rem", cursor: "pointer" }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          style={{
            fontSize: size,
            color: n <= (hover || value) ? "var(--amber-500)" : "var(--gray-300)",
            transition: "color 0.1s",
            userSelect: "none",
          }}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n === value ? 0 : n)}
        >
          ★
        </span>
      ))}
    </span>
  );
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 800;
        let { width, height } = img;
        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = reject;
      img.src = e.target!.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ResenaForm({ oficioProfileId, userName, categoryName, categoryIcon }: Props) {
  const { data: session } = useSession();
  const router = useRouter();

  const [rating, setRating] = useState(0);
  const [jobDescription, setJobDescription] = useState("");
  const [comment, setComment] = useState("");
  const [timeTaken, setTimeTaken] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [scorePuntualidad, setScorePuntualidad] = useState(0);
  const [scoreCalidad, setScoreCalidad] = useState(0);
  const [scoreLimpieza, setScoreLimpieza] = useState(0);
  const [guestName, setGuestName] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const remaining = 3 - photos.length;
    const toProcess = Array.from(files).slice(0, remaining);
    const compressed = await Promise.all(toProcess.map(compressImage));
    setPhotos((prev) => [...prev, ...compressed]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) { setError("Elegí una puntuación"); return; }
    if (!jobDescription.trim()) { setError("Describí el trabajo realizado"); return; }
    if (!session && !guestName.trim()) { setError("Ingresá tu nombre"); return; }
    if (!session && !verificationEmail.trim()) { setError("Ingresá tu email para confirmar la reseña"); return; }
    if (!session && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verificationEmail.trim())) {
      setError("El email no es válido");
      return;
    }
    setError("");
    setSubmitting(true);

    const res = await fetch("/api/reviews", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        oficioProfileId,
        rating,
        comment: comment || null,
        jobDescription,
        timeTaken: timeTaken || null,
        photos: photos.length ? photos : null,
        scorePuntualidad: scorePuntualidad || null,
        scoreCalidad: scoreCalidad || null,
        scoreLimpieza: scoreLimpieza || null,
        guestName: !session ? (guestName.trim() || null) : null,
        verificationEmail: !session ? verificationEmail.trim() : null,
      }),
    });

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data.pending) {
        setPendingEmail(verificationEmail.trim());
      } else {
        router.push(`/oficio/${oficioProfileId}`);
      }
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Error al publicar la reseña");
      setSubmitting(false);
    }
  }

  // Pending email confirmation screen
  if (pendingEmail) {
    return (
      <div style={{ maxWidth: 520, margin: "0 auto", padding: "2.5rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📧</div>
        <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.5rem", color: "var(--blue-950)", marginBottom: "0.75rem" }}>
          ¡Reseña enviada!
        </h2>
        <p style={{ color: "var(--gray-600)", lineHeight: 1.6, marginBottom: "0.5rem" }}>
          Te enviamos un email a <strong>{pendingEmail}</strong>.
        </p>
        <p style={{ color: "var(--gray-600)", lineHeight: 1.6, marginBottom: "1.75rem" }}>
          Hacé click en el link del email para confirmar y publicar tu reseña en el perfil de <strong>{userName}</strong>.
        </p>
        <a
          href={`/oficio/${oficioProfileId}`}
          style={{ color: "var(--blue-600)", fontWeight: 600, textDecoration: "none", fontSize: "0.9375rem" }}
        >
          ← Volver al perfil
        </a>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      {/* Back link */}
      <a
        href={`/oficio/${oficioProfileId}`}
        style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem", marginBottom: "1.5rem" }}
      >
        ← Volver al perfil
      </a>

      {/* Profile mini-header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "1rem",
          padding: "1.25rem 1.5rem",
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          marginBottom: "1.75rem",
          boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: "linear-gradient(135deg, var(--blue-600), var(--blue-800))",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.5rem",
            flexShrink: 0,
          }}
        >
          {userName[0]?.toUpperCase()}
        </div>
        <div>
          <p style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.1rem", color: "var(--blue-950)", marginBottom: "0.125rem" }}>
            {userName}
          </p>
          <p style={{ fontSize: "0.875rem", color: "var(--blue-600)", fontWeight: 600 }}>
            {categoryIcon} {categoryName}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

        {/* Nombre (solo para no logueados) */}
        {!session && (
          <div
            style={{
              background: "var(--blue-50, #eff6ff)",
              border: "1.5px solid var(--blue-200, #bfdbfe)",
              borderRadius: 14,
              padding: "1.25rem 1.5rem",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
          >
            <div>
              <label style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--blue-800)", display: "block", marginBottom: "0.375rem" }}>
                Tu email <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <input
                type="email"
                value={verificationEmail}
                onChange={(e) => setVerificationEmail(e.target.value)}
                placeholder="tu@email.com"
                required
                style={inputStyle}
              />
              <p style={{ fontSize: "0.8125rem", color: "var(--blue-600)", marginTop: "0.375rem" }}>
                Solo para confirmar tu reseña. No creamos una cuenta ni enviamos publicidad.
              </p>
            </div>
            <div>
              <label style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--blue-800)", display: "block", marginBottom: "0.375rem" }}>
                Tu nombre <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Ej: María García"
                required
                style={inputStyle}
              />
            </div>
          </div>
        )}

        {/* Rating general */}
        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 14,
            padding: "1.5rem",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <h2 style={{ fontFamily: "'Fraunces', Georgia, serif", fontWeight: 700, fontSize: "1.125rem", color: "var(--blue-950)", marginBottom: "1.25rem" }}>
            Tu reseña
          </h2>

          {/* Stars */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.5rem" }}>
              Puntuación general <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <StarPicker value={rating} onChange={setRating} size="2.25rem" />
            {rating > 0 && (
              <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginTop: "0.375rem" }}>
                {["", "Muy malo", "Malo", "Regular", "Bueno", "Excelente"][rating]}
              </p>
            )}
          </div>

          {/* Job description */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
              ¿Qué trabajo realizó? <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Ej: Instaló un aire acondicionado split de 3000 frigorías en el living"
              rows={3}
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </div>

          {/* Comment */}
          <div style={{ marginBottom: "1.25rem" }}>
            <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
              Comentario adicional <span style={{ fontWeight: 400, color: "var(--gray-400)" }}>(opcional)</span>
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Contá tu experiencia en detalle..."
              rows={3}
              style={{ ...inputStyle, resize: "vertical" }}
            />
          </div>

          {/* Time taken */}
          <div>
            <label style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", display: "block", marginBottom: "0.375rem" }}>
              ¿Cuánto tiempo tomó? <span style={{ fontWeight: 400, color: "var(--gray-400)" }}>(opcional)</span>
            </label>
            <select
              value={timeTaken}
              onChange={(e) => setTimeTaken(e.target.value)}
              style={{ ...inputStyle, cursor: "pointer" }}
            >
              <option value="">Seleccioná una opción</option>
              {TIME_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Photos */}
        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 14,
            padding: "1.5rem",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <h3 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)", marginBottom: "0.25rem" }}>
            Fotos <span style={{ fontWeight: 400, fontSize: "0.875rem", color: "var(--gray-400)" }}>(opcional, máx. 3)</span>
          </h3>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginBottom: "1rem" }}>
            Podés subir fotos del trabajo realizado.
          </p>

          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
            {photos.map((src, i) => (
              <div key={i} style={{ position: "relative", width: 80, height: 80 }}>
                <img
                  src={src}
                  alt={`Foto ${i + 1}`}
                  style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 8, border: "1.5px solid var(--gray-200)" }}
                />
                <button
                  type="button"
                  onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                  style={{
                    position: "absolute",
                    top: -6,
                    right: -6,
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    background: "#dc2626",
                    color: "#fff",
                    border: "none",
                    cursor: "pointer",
                    fontSize: "0.75rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </div>
            ))}

            {photos.length < 3 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: 8,
                  border: "2px dashed var(--gray-300)",
                  background: "var(--gray-50)",
                  color: "var(--gray-400)",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                  gap: "0.25rem",
                }}
              >
                <span style={{ fontSize: "1.5rem" }}>+</span>
                Foto
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: "none" }}
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {/* Sub-scores */}
        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 14,
            padding: "1.5rem",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <h3 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--blue-950)", marginBottom: "0.25rem" }}>
            ¿Querés ser más específico? <span style={{ fontWeight: 400, fontSize: "0.875rem", color: "var(--gray-400)" }}>(opcional)</span>
          </h3>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginBottom: "1.25rem" }}>
            Podés puntuar aspectos individuales del servicio.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {(
              [
                { label: "Puntualidad", value: scorePuntualidad, setter: setScorePuntualidad },
                { label: "Calidad del trabajo", value: scoreCalidad, setter: setScoreCalidad },
                { label: "Limpieza", value: scoreLimpieza, setter: setScoreLimpieza },
              ] as const
            ).map(({ label, value, setter }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
                <span style={{ fontSize: "0.9375rem", color: "var(--gray-700)", fontWeight: 500, minWidth: 160 }}>
                  {label}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <StarPicker value={value} onChange={setter} size="1.375rem" />
                  {value > 0 && (
                    <button
                      type="button"
                      onClick={() => setter(0)}
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--gray-400)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: "0.125rem 0.375rem",
                      }}
                    >
                      limpiar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <p style={{ color: "#dc2626", fontSize: "0.875rem", fontWeight: 600 }}>
            {error}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "0.875rem 2rem",
            borderRadius: 12,
            border: "none",
            background: submitting ? "var(--gray-300)" : "var(--blue-600)",
            color: "#fff",
            fontWeight: 700,
            fontSize: "1rem",
            cursor: submitting ? "not-allowed" : "pointer",
            fontFamily: "'DM Sans', sans-serif",
            alignSelf: "flex-start",
          }}
        >
          {submitting ? "Publicando..." : "Publicar reseña"}
        </button>
      </form>
    </div>
  );
}
