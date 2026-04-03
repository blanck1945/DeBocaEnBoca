"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CommentForm({
  postId,
  loggedIn = false,
}: {
  postId: number;
  /** Si es false, se pide nombre para comentar como invitado (sin cuenta). */
  loggedIn?: boolean;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [guestAuthorName, setGuestAuthorName] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    if (!loggedIn && !guestAuthorName.trim()) return;
    setStatus("loading");
    setErrorMsg("");

    const res = await fetch(`/api/forum/${postId}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        ...(!loggedIn ? { guestAuthorName: guestAuthorName.trim() } : {}),
      }),
    });

    if (res.ok) {
      setContent("");
      setGuestAuthorName("");
      setStatus("idle");
      router.refresh();
    } else {
      const data = await res.json();
      setErrorMsg(data.error ?? "Error al publicar el comentario");
      setStatus("error");
    }
  }

  const canSubmit =
    content.trim() && (loggedIn || guestAuthorName.trim());

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
      {!loggedIn && (
        <input
          type="text"
          placeholder="Tu nombre (visible en el comentario)"
          value={guestAuthorName}
          onChange={(e) => setGuestAuthorName(e.target.value)}
          style={{
            width: "100%",
            padding: "0.65rem 1rem",
            borderRadius: 10,
            border: "1.5px solid var(--gray-200)",
            fontSize: "0.9375rem",
            outline: "none",
            fontFamily: "'DM Sans', sans-serif",
          }}
        />
      )}
      <textarea
        rows={4}
        placeholder="Escribí tu respuesta..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
        style={{
          width: "100%",
          padding: "0.75rem 1rem",
          borderRadius: 10,
          border: "1.5px solid var(--gray-200)",
          fontSize: "0.9375rem",
          resize: "vertical",
          outline: "none",
          fontFamily: "'DM Sans', sans-serif",
          transition: "border-color 0.15s",
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = "var(--blue-400)")}
        onBlur={(e) => (e.currentTarget.style.borderColor = "var(--gray-200)")}
      />

      {errorMsg && (
        <p style={{ fontSize: "0.875rem", color: "#dc2626", background: "#fef2f2", padding: "0.5rem 0.75rem", borderRadius: 8, border: "1px solid #fecaca" }}>
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "loading" || !canSubmit}
        style={{
          alignSelf: "flex-start",
          padding: "0.625rem 1.5rem",
          background: !canSubmit || status === "loading" ? "var(--gray-300)" : "var(--blue-600)",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          fontWeight: 700,
          fontSize: "0.9375rem",
          cursor: !canSubmit || status === "loading" ? "not-allowed" : "pointer",
          transition: "background 0.15s",
        }}
      >
        {status === "loading" ? "Publicando..." : "Comentar"}
      </button>
    </form>
  );
}
