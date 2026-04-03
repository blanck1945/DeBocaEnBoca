"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export default function AdminProfileStatusButtons({ profileId }: { profileId: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const patch = (status: "approved" | "rejected") => {
    setError(null);
    startTransition(async () => {
      const res = await fetch(`/api/admin/oficio-profiles/${profileId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setError(j.error ?? `Error ${res.status}`);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
      <button
        type="button"
        disabled={pending}
        onClick={() => patch("approved")}
        style={{
          padding: "0.45rem 0.85rem",
          borderRadius: 8,
          border: "none",
          background: "#059669",
          color: "#fff",
          fontWeight: 600,
          fontSize: "0.8125rem",
          cursor: pending ? "wait" : "pointer",
          opacity: pending ? 0.7 : 1,
        }}
      >
        Aprobar
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => patch("rejected")}
        style={{
          padding: "0.45rem 0.85rem",
          borderRadius: 8,
          border: "1.5px solid var(--gray-300)",
          background: "#fff",
          color: "var(--gray-700)",
          fontWeight: 600,
          fontSize: "0.8125rem",
          cursor: pending ? "wait" : "pointer",
          opacity: pending ? 0.7 : 1,
        }}
      >
        Rechazar
      </button>
      {error && (
        <span style={{ fontSize: "0.75rem", color: "#b91c1c", width: "100%" }} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
