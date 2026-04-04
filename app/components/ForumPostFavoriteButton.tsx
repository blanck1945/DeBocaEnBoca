"use client";

import { useState } from "react";
import LoginRequiredModal from "@/app/components/LoginRequiredModal";

/** Guardar post en favoritos (requiere sesión). */
export default function ForumPostFavoriteButton({
  postId,
  initialFavorited,
  loggedIn,
  compact = false,
}: {
  postId: number;
  initialFavorited: boolean;
  loggedIn: boolean;
  compact?: boolean;
}) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [pending, setPending] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  async function toggle() {
    if (!loggedIn) {
      setShowLoginModal(true);
      return;
    }
    if (pending) return;
    setPending(true);
    const next = !favorited;
    setFavorited(next);
    try {
      if (next) {
        const res = await fetch("/api/me/forum-favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ postId }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok) throw new Error(data.error || "Error");
      } else {
        const res = await fetch(`/api/me/forum-favorites?postId=${postId}`, { method: "DELETE" });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok) throw new Error(data.error || "Error");
      }
    } catch {
      setFavorited(!next);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: compact ? "row" : "column",
        alignItems: compact ? "center" : "flex-end",
        gap: compact ? "0.35rem" : "0.25rem",
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void toggle();
        }}
        disabled={pending}
        aria-pressed={favorited}
        aria-label={favorited ? "Quitar de guardados" : "Guardar post"}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.35rem",
          padding: "0.35rem 0.65rem",
          background: favorited ? "rgba(234,179,8,0.12)" : "var(--gray-100)",
          border: `1.5px solid ${favorited ? "rgba(234,179,8,0.45)" : "var(--gray-200)"}`,
          borderRadius: 10,
          fontSize: "0.8125rem",
          color: "var(--gray-700)",
          fontWeight: 600,
          cursor: pending ? "wait" : "pointer",
          opacity: pending ? 0.7 : 1,
        }}
      >
        <span aria-hidden>{favorited ? "★" : "☆"}</span>
        <span>{favorited ? "Guardado" : "Guardar"}</span>
      </button>
      <LoginRequiredModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        message="Para guardar posts en favoritos tenés que iniciar sesión."
      />
    </div>
  );
}
