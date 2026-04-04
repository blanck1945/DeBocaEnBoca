"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import ForumRichTextEditor from "@/app/components/ForumRichTextEditor";
import { isForumHtmlEmptyForPublish, sanitizeForumHtml } from "@/lib/forum-html";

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

type OfficioProfile = {
  id: number;
  userName: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  neighborhoodName: string | null;
  avgRating: number | null;
};

async function fetchProfiles(url: string): Promise<OfficioProfile[]> {
  const r = await fetch(url);
  if (!r.ok) throw new Error("fetch failed");
  const data = (await r.json()) as unknown;
  return Array.isArray(data) ? data : [];
}

export default function NuevoPostPage() {
  const router = useRouter();
  const { data: sessionData, isPending: sessionPending } = useSession();
  const user = sessionData?.user ?? null;
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [guestAuthorName, setGuestAuthorName] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const [suggestions, setSuggestions] = useState<OfficioProfile[]>([]);
  const [searchResults, setSearchResults] = useState<OfficioProfile[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);
  const [suggestionsError, setSuggestionsError] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const [pickerQuery, setPickerQuery] = useState("");
  const [selectedProfile, setSelectedProfile] = useState<OfficioProfile | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const searchSeq = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setSuggestionsLoading(true);
    setSuggestionsError(false);
    fetchProfiles("/api/oficio-profiles?limit=8")
      .then((rows) => {
        if (!cancelled) setSuggestions(rows);
      })
      .catch(() => {
        if (!cancelled) {
          setSuggestionsError(true);
          setSuggestions([]);
        }
      })
      .finally(() => {
        if (!cancelled) setSuggestionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const q = pickerQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const myId = ++searchSeq.current;
    const t = setTimeout(() => {
      const url = `/api/oficio-profiles?q=${encodeURIComponent(q)}`;
      fetchProfiles(url)
        .then((rows) => {
          if (myId !== searchSeq.current) return;
          setSearchResults(rows);
        })
        .catch(() => {
          if (myId !== searchSeq.current) return;
          setSearchResults([]);
        })
        .finally(() => {
          if (myId !== searchSeq.current) return;
          setSearchLoading(false);
        });
    }, 320);

    return () => clearTimeout(t);
  }, [pickerQuery]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const pickerHasQuery = pickerQuery.trim().length > 0;
  const displayedProfiles = pickerHasQuery ? searchResults : suggestions;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || isForumHtmlEmptyForPublish(sanitizeForumHtml(content))) {
      setErrorMsg("Completá el título y el contenido");
      return;
    }
    setStatus("loading");
    setErrorMsg("");

    const res = await fetch("/api/forum", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        content,
        mentionedProfileId: selectedProfile?.id ?? null,
        guestAuthorName: guestAuthorName || null,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { id?: number };
      router.push(`/foro/${data.id}`);
    } else {
      const data = (await res.json()) as { error?: string };
      setErrorMsg(data.error ?? "Error al publicar");
      setStatus("error");
    }
  }

  if (sessionPending) {
    return (
      <>
        <style>{`@keyframes foroNuevoSpin { to { transform: rotate(360deg); } }`}</style>
        <div
          style={{
            minHeight: "70vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            padding: "2rem",
            color: "var(--gray-600)",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              border: "3px solid var(--gray-200)",
              borderTopColor: "var(--blue-600)",
              borderRadius: "50%",
              animation: "foroNuevoSpin 0.75s linear infinite",
            }}
          />
          <p style={{ margin: 0, fontSize: "0.9375rem", fontWeight: 500 }}>Cargando…</p>
        </div>
      </>
    );
  }

  const submitting = status === "loading";

  return (
    <div style={{ maxWidth: 660, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
      <style>{`@keyframes foroNuevoSpin { to { transform: rotate(360deg); } }`}</style>
      <Link
        href="/foro"
        style={{
          fontSize: "0.875rem",
          color: "var(--blue-600)",
          textDecoration: "none",
          display: "inline-flex",
          alignItems: "center",
          gap: "0.25rem",
          marginBottom: "1.5rem",
        }}
      >
        ← Volver al foro
      </Link>

      <h1
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 700,
          fontSize: "2rem",
          color: "var(--blue-950)",
          marginBottom: "0.5rem",
        }}
      >
        Nuevo post
      </h1>
      <p style={{ color: "var(--gray-500)", marginBottom: "2rem" }}>
        Hacé una consulta, compartí una experiencia o pedí recomendaciones a la comunidad de CABA.
      </p>

      <form
        onSubmit={handleSubmit}
        style={{
          background: "#fff",
          border: "1.5px solid var(--gray-200)",
          borderRadius: 14,
          padding: "2rem",
          boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
        }}
      >
        {!user && (
          <div
            style={{
              padding: "0.875rem 1rem",
              background: "var(--blue-50, #eff6ff)",
              border: "1px solid var(--blue-100, #dbeafe)",
              borderRadius: 10,
            }}
          >
            <label
              style={{
                fontSize: "0.875rem",
                fontWeight: 700,
                color: "var(--blue-800)",
                display: "block",
                marginBottom: "0.5rem",
              }}
            >
              Tu nombre <span style={{ fontWeight: 400, color: "var(--blue-500)" }}>(opcional)</span>
            </label>
            <input
              type="text"
              placeholder="Ej: María G."
              value={guestAuthorName}
              onChange={(e) => setGuestAuthorName(e.target.value)}
              maxLength={60}
              style={{ ...inputStyle, background: "#fff" }}
              onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
              onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
            />
            <p style={{ fontSize: "0.75rem", color: "var(--blue-500)", marginTop: "0.375rem" }}>
              Si preferís, podés publicar de forma anónima.{" "}
              <Link href="/login" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
                Iniciar sesión
              </Link>{" "}
              para publicar con tu cuenta.
            </p>
          </div>
        )}

        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--gray-700)", display: "block", marginBottom: "0.5rem" }}>
            Título *
          </label>
          <input
            type="text"
            placeholder="ej: ¿Alguien recomienda un gasista en Palermo?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            style={inputStyle}
            onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
            onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
          />
          <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginTop: "0.25rem", textAlign: "right" }}>
            {title.length}/200
          </p>
        </div>

        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--gray-700)", display: "block", marginBottom: "0.5rem" }}>
            Contenido *
          </label>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginBottom: "0.5rem" }}>
            Usá negrita, listas o enlaces si querés. Podés mencionar a un profesional con @nombre o seleccionarlo abajo.
          </p>
          <ForumRichTextEditor
            defaultValue=""
            onChange={setContent}
            placeholder="Escribí tu consulta o experiencia con más detalle…"
          />
        </div>

        <div>
          <label style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--gray-700)", display: "block", marginBottom: "0.25rem" }}>
            ¿Mencionás a un profesional?
          </label>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)", marginBottom: "0.5rem" }}>
            Opcional. Si tu post hace referencia a alguien de la plataforma, seleccionalo aquí.
          </p>

          {selectedProfile ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.625rem 0.875rem",
                background: "var(--blue-50, #eff6ff)",
                border: "1.5px solid var(--blue-200, #bfdbfe)",
                borderRadius: 10,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: "var(--blue-600)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "0.9375rem",
                  flexShrink: 0,
                }}
              >
                {selectedProfile.userName?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--blue-950)", margin: 0 }}>
                  {selectedProfile.userName}
                </p>
                <p style={{ fontSize: "0.8125rem", color: "var(--blue-600)", margin: 0 }}>
                  {selectedProfile.categoryIcon} {selectedProfile.categoryName}
                  {selectedProfile.neighborhoodName && (
                    <span style={{ color: "var(--gray-400)" }}> · {selectedProfile.neighborhoodName}</span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "1.125rem",
                  color: "var(--gray-400)",
                  cursor: "pointer",
                  lineHeight: 1,
                  padding: "0.25rem",
                }}
                aria-label="Quitar selección"
              >
                ×
              </button>
            </div>
          ) : (
            <div ref={pickerRef} style={{ position: "relative" }}>
              <input
                type="text"
                placeholder="Buscar profesional por nombre, oficio o barrio..."
                value={pickerQuery}
                onChange={(e) => {
                  setPickerQuery(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
                style={inputStyle}
                aria-autocomplete="list"
                aria-expanded={showDropdown}
                aria-controls="forum-pro-picker-listbox"
              />
              {suggestionsError && !pickerHasQuery && (
                <p style={{ fontSize: "0.8125rem", color: "#b45309", margin: "0.35rem 0 0 0" }}>
                  No se pudieron cargar las sugerencias. Probá buscar por nombre.
                </p>
              )}
              {showDropdown && (
                <div
                  id="forum-pro-picker-listbox"
                  role="listbox"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 4px)",
                    left: 0,
                    right: 0,
                    background: "#fff",
                    border: "1.5px solid var(--gray-200)",
                    borderRadius: 10,
                    boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                    zIndex: 50,
                    maxHeight: 280,
                    overflowY: "auto",
                  }}
                >
                  {suggestionsLoading && !pickerHasQuery ? (
                    <div style={{ padding: "1rem", textAlign: "center", color: "var(--gray-500)", fontSize: "0.875rem" }}>
                      Cargando sugerencias…
                    </div>
                  ) : pickerHasQuery && searchLoading ? (
                    <div style={{ padding: "1rem", textAlign: "center", color: "var(--gray-500)", fontSize: "0.875rem" }}>
                      Buscando…
                    </div>
                  ) : pickerHasQuery && !searchLoading && displayedProfiles.length === 0 ? (
                    <div style={{ padding: "1rem", textAlign: "center", color: "var(--gray-500)", fontSize: "0.875rem" }}>
                      Sin resultados para &ldquo;{pickerQuery.trim()}&rdquo;
                    </div>
                  ) : !pickerHasQuery && !suggestionsLoading && displayedProfiles.length === 0 && !suggestionsError ? (
                    <div style={{ padding: "1rem", textAlign: "center", color: "var(--gray-500)", fontSize: "0.875rem" }}>
                      No hay profesionales disponibles aún.
                    </div>
                  ) : (
                    displayedProfiles.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="option"
                        onClick={() => {
                          setSelectedProfile(p);
                          setPickerQuery("");
                          setShowDropdown(false);
                        }}
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          padding: "0.625rem 0.875rem",
                          background: "none",
                          border: "none",
                          borderBottom: "1px solid var(--gray-100)",
                          textAlign: "left",
                          cursor: "pointer",
                          fontFamily: "'DM Sans', sans-serif",
                        }}
                      >
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: "50%",
                            background: "var(--blue-100, #dbeafe)",
                            color: "var(--blue-700, #1d4ed8)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            fontSize: "0.875rem",
                            flexShrink: 0,
                          }}
                        >
                          {p.userName?.[0]?.toUpperCase() ?? "?"}
                        </div>
                        <div>
                          <p style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--gray-900)", margin: 0 }}>{p.userName}</p>
                          <p style={{ fontSize: "0.75rem", color: "var(--gray-500)", margin: 0 }}>
                            {p.categoryIcon} {p.categoryName}
                            {p.neighborhoodName && ` · ${p.neighborhoodName}`}
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {errorMsg && (
          <p
            style={{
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

        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            style={{
              padding: "0.75rem 2rem",
              background: submitting ? "var(--gray-300)" : "var(--blue-600)",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              fontWeight: 700,
              fontSize: "0.9375rem",
              cursor: submitting ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            {submitting && (
              <span
                aria-hidden
                style={{
                  display: "inline-block",
                  width: "0.9rem",
                  height: "0.9rem",
                  border: "2px solid rgba(255,255,255,0.35)",
                  borderTopColor: "#fff",
                  borderRadius: "50%",
                  animation: "foroNuevoSpin 0.75s linear infinite",
                }}
              />
            )}
            {submitting ? "Publicando…" : "Publicar post"}
          </button>
          <Link
            href="/foro"
            style={{
              padding: "0.75rem 1.5rem",
              background: "#fff",
              color: "var(--gray-700)",
              border: "1.5px solid var(--gray-200)",
              borderRadius: 10,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "0.9375rem",
            }}
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}
