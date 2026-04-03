"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import type { ProfileResult } from "@/app/api/chat/route";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  profiles?: ProfileResult[];
  /** Enlace a /buscar con los mismos criterios que la última búsqueda por herramienta */
  buscarHref?: string | null;
  /** Parámetros de búsqueda ya resueltos (misma forma que /buscar), para transparencia */
  resolvedSearch?: Record<string, string> | null;
};

const SUGGESTIONS = [
  "Plomero en Palermo",
  "Electricista 5 estrellas",
  "Gasista en Caballito",
];

function StarRating({ rating }: { rating: number | null }) {
  if (!rating) return null;
  const full = Math.round(rating);
  return (
    <span style={{ color: "#f59e0b", fontSize: "0.75rem" }}>
      {"★".repeat(full)}{"☆".repeat(5 - full)}
      <span style={{ color: "var(--gray-400)", marginLeft: "0.2rem" }}>{rating.toFixed(1)}</span>
    </span>
  );
}

export default function FloatingChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [apiMessages, setApiMessages] = useState<MessageParam[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [messages, loading, open]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, messages: apiMessages }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [...prev, { role: "assistant", content: data.error ?? "Error al conectar." }]);
        return;
      }

      setApiMessages(data.messages);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.response,
          profiles: data.profiles ?? undefined,
          buscarHref: data.buscarHref ?? undefined,
          resolvedSearch: data.resolvedSearch ?? undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "No pude conectarme. Intentá de nuevo." }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div
      style={{
        position: "fixed",
        bottom: "1.5rem",
        right: "1.5rem",
        /* Por encima de capas Leaflet (paneles ~400–800) y otros fixed de la UI */
        zIndex: 10000,
      }}
    >
      {/* Chat panel */}
      {open && (
        <div
          style={{
            position: "absolute",
            bottom: "calc(100% + 0.75rem)",
            right: 0,
            width: "min(380px, calc(100vw - 2rem))",
            height: 500,
            background: "#fff",
            borderRadius: 16,
            boxShadow: "0 8px 40px rgba(10,22,40,0.18), 0 2px 8px rgba(10,22,40,0.08)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            border: "1.5px solid var(--blue-100, #dbeafe)",
          }}
        >
          {/* Header */}
          <div
            style={{
              background: "var(--blue-950)",
              padding: "0.875rem 1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.9375rem", fontFamily: "'DM Sans', sans-serif" }}>
                Asistente de búsqueda
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--blue-300, #93c5fd)" }}>
                Encontrá el profesional ideal en CABA
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              style={{
                background: "none",
                border: "none",
                color: "var(--blue-300, #93c5fd)",
                cursor: "pointer",
                fontSize: "1.125rem",
                lineHeight: 1,
                padding: "0.25rem",
              }}
              aria-label="Cerrar chat"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: "auto", padding: "0.875rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {messages.length === 0 && (
              <div>
                <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", marginBottom: "0.75rem", textAlign: "center" }}>
                  ¿Qué necesitás hoy?
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem", justifyContent: "center" }}>
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => sendMessage(s)}
                      style={{
                        padding: "0.375rem 0.75rem",
                        background: "var(--blue-50, #eff6ff)",
                        border: "1.5px solid var(--blue-200, #bfdbfe)",
                        borderRadius: 999,
                        fontSize: "0.8125rem",
                        color: "var(--blue-700, #1d4ed8)",
                        cursor: "pointer",
                        fontFamily: "'DM Sans', sans-serif",
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                  gap: "0.375rem",
                }}
              >
                <div
                  style={{
                    maxWidth: "85%",
                    padding: "0.625rem 0.875rem",
                    borderRadius: msg.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                    background: msg.role === "user" ? "var(--blue-600)" : "var(--gray-100, #f3f4f6)",
                    color: msg.role === "user" ? "#fff" : "var(--gray-900)",
                    fontSize: "0.875rem",
                    lineHeight: 1.5,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {msg.content}
                </div>
                {msg.role === "assistant" && msg.resolvedSearch && Object.keys(msg.resolvedSearch).length > 0 && (
                  <div
                    style={{
                      maxWidth: "85%",
                      fontSize: "0.65rem",
                      color: "var(--gray-500)",
                      lineHeight: 1.35,
                      paddingLeft: "0.125rem",
                    }}
                  >
                    Búsqueda:{" "}
                    {Object.entries(msg.resolvedSearch)
                      .map(([k, v]) => `${k}=${v}`)
                      .join(" · ")}
                  </div>
                )}

                {msg.profiles && msg.profiles.length > 0 && (
                  <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "0.375rem" }}>
                    {msg.profiles.map((p) => (
                      <Link
                        key={p.id}
                        href={`/oficio/${p.id}`}
                        onClick={() => setOpen(false)}
                        style={{
                          display: "block",
                          background: "#fff",
                          border: "1.5px solid var(--blue-100, #dbeafe)",
                          borderRadius: 8,
                          padding: "0.5rem 0.75rem",
                          textDecoration: "none",
                          color: "inherit",
                        }}
                        className="result-hover"
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "0.375rem", marginBottom: "0.125rem" }}>
                          <span style={{ fontSize: "1rem" }}>{p.categoryIcon ?? "🔧"}</span>
                          <span style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--blue-950)" }}>
                            {p.userName ?? "Profesional"}
                          </span>
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--gray-500)" }}>
                          {p.categoryName} · {p.neighborhoodName ?? "CABA"}
                        </div>
                        <StarRating rating={p.avgRating} />
                      </Link>
                    ))}
                    {msg.buscarHref && (
                      <Link
                        href={msg.buscarHref}
                        onClick={() => setOpen(false)}
                        style={{
                          display: "block",
                          textAlign: "center",
                          padding: "0.45rem 0.65rem",
                          fontSize: "0.8125rem",
                          fontWeight: 600,
                          color: "var(--blue-700)",
                          textDecoration: "none",
                          borderRadius: 8,
                          border: "1.5px dashed var(--blue-200)",
                          background: "var(--blue-50)",
                        }}
                      >
                        Ver todos en /buscar
                      </Link>
                    )}
                  </div>
                )}
                {(!msg.profiles || msg.profiles.length === 0) && msg.buscarHref && (
                  <Link
                    href={msg.buscarHref}
                    onClick={() => setOpen(false)}
                    style={{
                      display: "block",
                      maxWidth: "85%",
                      textAlign: "center",
                      padding: "0.45rem 0.65rem",
                      fontSize: "0.8125rem",
                      fontWeight: 600,
                      color: "var(--blue-700)",
                      textDecoration: "none",
                      borderRadius: 8,
                      border: "1.5px dashed var(--blue-200)",
                      background: "var(--blue-50)",
                    }}
                  >
                    Abrir búsqueda con estos filtros
                  </Link>
                )}
              </div>
            ))}

            {loading && (
              <div>
                <div
                  style={{
                    display: "inline-block",
                    padding: "0.625rem 0.875rem",
                    borderRadius: "14px 14px 14px 4px",
                    background: "var(--gray-100, #f3f4f6)",
                    color: "var(--gray-400)",
                    fontSize: "1rem",
                    letterSpacing: 3,
                  }}
                >
                  ···
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            style={{
              display: "flex",
              gap: "0.5rem",
              padding: "0.75rem",
              borderTop: "1px solid var(--gray-200, #e5e7eb)",
              flexShrink: 0,
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ej: Plomero en Belgrano..."
              disabled={loading}
              style={{
                flex: 1,
                padding: "0.5rem 0.75rem",
                borderRadius: 8,
                border: "1.5px solid var(--gray-200, #e5e7eb)",
                fontSize: "0.875rem",
                fontFamily: "'DM Sans', sans-serif",
                outline: "none",
                color: "var(--gray-900)",
              }}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              style={{
                padding: "0.5rem 0.875rem",
                background: loading || !input.trim() ? "var(--gray-200)" : "var(--blue-600)",
                color: loading || !input.trim() ? "var(--gray-400)" : "#fff",
                border: "none",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: "0.875rem",
                cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                fontFamily: "'DM Sans', sans-serif",
                transition: "background 0.15s",
              }}
            >
              →
            </button>
          </form>
        </div>
      )}

      {/* FAB button */}
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: open ? "var(--blue-800)" : "var(--blue-600)",
          border: "none",
          boxShadow: "0 4px 16px rgba(37,99,235,0.35)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "1.375rem",
          transition: "background 0.15s, transform 0.15s",
          transform: open ? "scale(0.95)" : "scale(1)",
        }}
        aria-label={open ? "Cerrar asistente" : "Abrir asistente de búsqueda"}
      >
        {open ? (
          <span style={{ color: "#fff", fontSize: "1rem", fontWeight: 700 }}>✕</span>
        ) : (
          <span>✨</span>
        )}
      </button>
    </div>
  );
}
