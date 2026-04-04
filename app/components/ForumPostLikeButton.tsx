"use client";

import { useState } from "react";
import LoginRequiredModal from "@/app/components/LoginRequiredModal";

/**
 * Me gusta en un post del foro (requiere sesión para votar).
 */
export default function ForumPostLikeButton({
  postId,
  initialCount,
  initialLiked,
  loggedIn,
  compact = false,
}: {
  postId: number;
  initialCount: number;
  initialLiked: boolean;
  loggedIn: boolean;
  /** Listado: menos texto auxiliar */
  compact?: boolean;
}) {
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(initialLiked);
  const [pending, setPending] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  async function toggle() {
    if (!loggedIn) {
      setShowLoginModal(true);
      return;
    }
    if (pending) return;
    setPending(true);
    const nextLiked = !liked;
    setLiked(nextLiked);
    setCount((c) => (nextLiked ? c + 1 : Math.max(0, c - 1)));
    try {
      const res = await fetch(`/api/forum/${postId}/like`, {
        method: nextLiked ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      const data = (await res.json()) as { liked?: boolean; likeCount?: number; error?: string };
      if (!res.ok) throw new Error(data.error || "Error");
      if (typeof data.likeCount === "number") setCount(data.likeCount);
      if (typeof data.liked === "boolean") setLiked(data.liked);
    } catch {
      setLiked(!nextLiked);
      setCount((c) => (nextLiked ? Math.max(0, c - 1) : c + 1));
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
        flexWrap: "wrap",
        justifyContent: "flex-end",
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
        aria-pressed={liked}
        aria-label={liked ? "Quitar me gusta" : "Dar me gusta"}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.35rem",
          padding: "0.35rem 0.65rem",
          background: liked ? "rgba(239,68,68,0.08)" : "var(--gray-100)",
          border: `1.5px solid ${liked ? "rgba(239,68,68,0.35)" : "var(--gray-200)"}`,
          borderRadius: 10,
          fontSize: "0.8125rem",
          color: "var(--gray-700)",
          fontWeight: 600,
          cursor: pending ? "wait" : "pointer",
          opacity: pending ? 0.7 : 1,
        }}
      >
        <span aria-hidden>{liked ? "❤️" : "🤍"}</span>
        <span>{count}</span>
      </button>
      <LoginRequiredModal
        open={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        message="Para dar me gusta a un post tenés que iniciar sesión."
      />
    </div>
  );
}
