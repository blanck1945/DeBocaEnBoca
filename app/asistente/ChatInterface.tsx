"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import type { ProfileResult } from "@/app/api/chat/route";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  profiles?: ProfileResult[];
  buscarHref?: string | null;
  resolvedSearch?: Record<string, string> | null;
};

const SUGGESTIONS = [
  "Necesito un plomero en Palermo",
  "Electricista con 5 estrellas en Villa Urquiza",
  "Gasista matriculado cerca de Caballito",
  "Pintor ordenado por más reseñas",
];

function StarRating({ rating }: { rating: number | null }) {
  if (!rating) return <span style={{ color: "var(--gray-400)", fontSize: "0.75rem" }}>Sin reseñas</span>;
  const full = Math.round(rating);
  return (
    <span style={{ color: "#f59e0b", fontSize: "0.8125rem" }}>
      {"★".repeat(full)}{"☆".repeat(5 - full)}
      <span style={{ color: "var(--gray-500)", marginLeft: "0.25rem", fontSize: "0.75rem" }}>
        {rating.toFixed(1)}
      </span>
    </span>
  );
}

function ProfileCard({ profile }: { profile: ProfileResult }) {
  return (
    <Link
      href={`/oficio/${profile.id}`}
      style={{
        display: "block",
        background: "#fff",
        border: "1.5px solid var(--blue-100, #dbeafe)",
        borderRadius: 10,
        padding: "0.75rem 1rem",
        textDecoration: "none",
        color: "inherit",
        transition: "border-color 0.15s, box-shadow 0.15s",
      }}
      className="result-hover"
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
        <span style={{ fontSize: "1.125rem" }}>{profile.categoryIcon ?? "🔧"}</span>
        <span style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--blue-950)" }}>
          {profile.userName ?? "Profesional"}
        </span>
      </div>
      <div style={{ fontSize: "0.8125rem", color: "var(--gray-500)", marginBottom: "0.25rem" }}>
        {profile.categoryName} · {profile.neighborhoodName ?? "CABA"}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <StarRating rating={profile.avgRating} />
        {(profile.reviewCount ?? 0) > 0 && (
          <span style={{ fontSize: "0.75rem", color: "var(--gray-400)" }}>
            {profile.reviewCount} {profile.reviewCount === 1 ? "reseña" : "reseñas"}
          </span>
        )}
      </div>
      {profile.bio && (
        <p style={{
          fontSize: "0.8125rem",
          color: "var(--gray-600)",
          marginTop: "0.375rem",
          overflow: "hidden",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
        }}>
          {profile.bio}
        </p>
      )}
    </Link>
  );
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [apiMessages, setApiMessages] = useState<MessageParam[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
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
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.error ?? "Error al conectar con el asistente." },
        ]);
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
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "No pude conectarme. Revisá tu conexión e intentá de nuevo." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  const showSuggestions = messages.length === 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 180px)", minHeight: 480 }}>
      {/* Messages area */}
      <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem 0", display: "flex", flexDirection: "column", gap: "1rem" }}>
        {showSuggestions && (
          <div style={{ textAlign: "center", paddingTop: "1rem" }}>
            <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", marginBottom: "1rem" }}>
              Contame qué necesitás y te ayudo a encontrar al profesional ideal.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  style={{
                    padding: "0.5rem 1rem",
                    background: "var(--blue-50, #eff6ff)",
                    border: "1.5px solid var(--blue-200, #bfdbfe)",
                    borderRadius: 999,
                    fontSize: "0.875rem",
                    color: "var(--blue-700, #1d4ed8)",
                    cursor: "pointer",
                    fontFamily: "'DM Sans', sans-serif",
                    fontWeight: 500,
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
              gap: "0.5rem",
            }}
          >
            <div
              style={{
                maxWidth: "75%",
                padding: "0.75rem 1rem",
                borderRadius: msg.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                background: msg.role === "user" ? "var(--blue-600)" : "var(--gray-100, #f3f4f6)",
                color: msg.role === "user" ? "#fff" : "var(--gray-900)",
                fontSize: "0.9375rem",
                lineHeight: 1.55,
                whiteSpace: "pre-wrap",
              }}
            >
              {msg.content}
            </div>
            {msg.role === "assistant" && msg.resolvedSearch && Object.keys(msg.resolvedSearch).length > 0 && (
              <div
                style={{
                  maxWidth: "75%",
                  fontSize: "0.75rem",
                  color: "var(--gray-500)",
                  lineHeight: 1.4,
                  paddingLeft: "0.25rem",
                }}
              >
                Búsqueda:{" "}
                {Object.entries(msg.resolvedSearch)
                  .map(([k, v]) => `${k}=${v}`)
                  .join(" · ")}
              </div>
            )}

            {msg.profiles && msg.profiles.length > 0 && (
              <div
                style={{
                  width: "100%",
                  maxWidth: 560,
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                  gap: "0.625rem",
                }}
              >
                {msg.profiles.map((p) => (
                  <ProfileCard key={p.id} profile={p} />
                ))}
                {msg.buscarHref && (
                  <Link
                    href={msg.buscarHref}
                    style={{
                      gridColumn: "1 / -1",
                      display: "block",
                      textAlign: "center",
                      padding: "0.5rem 0.75rem",
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      color: "var(--blue-700)",
                      textDecoration: "none",
                      borderRadius: 10,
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
                style={{
                  maxWidth: "75%",
                  display: "block",
                  textAlign: "center",
                  padding: "0.5rem 0.75rem",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: "var(--blue-700)",
                  textDecoration: "none",
                  borderRadius: 10,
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
          <div style={{ display: "flex", alignItems: "flex-start" }}>
            <div
              style={{
                padding: "0.75rem 1rem",
                borderRadius: "18px 18px 18px 4px",
                background: "var(--gray-100, #f3f4f6)",
                color: "var(--gray-500)",
                fontSize: "0.9375rem",
              }}
            >
              <span style={{ letterSpacing: 2 }}>···</span>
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
          gap: "0.625rem",
          paddingTop: "0.875rem",
          borderTop: "1.5px solid var(--gray-200, #e5e7eb)",
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ej: Necesito un plomero en Belgrano..."
          disabled={loading}
          style={{
            flex: 1,
            padding: "0.75rem 1rem",
            borderRadius: 10,
            border: "1.5px solid var(--gray-200, #e5e7eb)",
            fontSize: "0.9375rem",
            fontFamily: "'DM Sans', sans-serif",
            outline: "none",
            color: "var(--gray-900)",
            background: loading ? "var(--gray-50)" : "#fff",
          }}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          style={{
            padding: "0.75rem 1.375rem",
            background: loading || !input.trim() ? "var(--gray-300)" : "var(--blue-600)",
            color: "#fff",
            border: "none",
            borderRadius: 10,
            fontWeight: 700,
            fontSize: "0.9375rem",
            cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            fontFamily: "'DM Sans', sans-serif",
            transition: "background 0.15s",
          }}
        >
          Enviar
        </button>
      </form>
    </div>
  );
}
