"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type Row = {
  id: number;
  rating: number;
  comment: string | null;
  guestName: string | null;
  verificationEmail: string | null;
  authorName: string | null;
  authorEmail: string | null;
  professionalName: string | null;
  oficioProfileId: number;
  moderationAdminNote: string | null;
  createdAt: Date | null;
};

export default function AdminReviewModerationRow({ row }: { row: Row }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [notifyAuthor, setNotifyAuthor] = useState(false);

  const patch = (payload: Record<string, unknown>) => {
    setError(null);
    startTransition(async () => {
      const res = await fetch(`/api/admin/reviews/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setError(j.error ?? `Error ${res.status}`);
        return;
      }
      router.refresh();
      setShowNote(false);
      setNote("");
    });
  };

  const contact =
    row.authorEmail?.trim() ||
    row.verificationEmail?.trim() ||
    (row.guestName ? `(invitado: ${row.guestName})` : null);

  return (
    <tr style={{ borderBottom: "1px solid var(--gray-100)", verticalAlign: "top" }}>
      <td style={{ padding: "0.75rem 1rem" }}>
        <strong style={{ color: "var(--blue-950)", display: "block" }}>{row.professionalName ?? "—"}</strong>
        <span style={{ fontSize: "0.8125rem", color: "var(--gray-600)" }}>Perfil #{row.oficioProfileId}</span>
      </td>
      <td style={{ padding: "0.75rem 1rem" }}>
        <span style={{ color: "#f59e0b", letterSpacing: 1 }}>{"★".repeat(row.rating)}{"☆".repeat(5 - row.rating)}</span>
        {row.comment && (
          <p style={{ margin: "0.35rem 0 0 0", color: "var(--gray-700)", fontSize: "0.8125rem", lineHeight: 1.4, maxWidth: 400 }}>
            {row.comment.length > 280 ? `${row.comment.slice(0, 280)}…` : row.comment}
          </p>
        )}
      </td>
      <td style={{ padding: "0.75rem 1rem", fontSize: "0.8125rem", color: "var(--gray-600)", wordBreak: "break-all" }}>
        {row.authorName && <strong style={{ color: "var(--gray-800)", display: "block" }}>{row.authorName}</strong>}
        {contact ?? "—"}
      </td>
      <td style={{ padding: "0.75rem 1rem", color: "var(--gray-600)", whiteSpace: "nowrap", fontSize: "0.8125rem" }}>
        {row.createdAt
          ? new Date(row.createdAt).toLocaleString("es-AR", {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "—"}
      </td>
      <td style={{ padding: "0.75rem 1rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
          <button
            type="button"
            disabled={pending}
            onClick={() => patch({ action: "approve" })}
            style={{
              padding: "0.4rem 0.75rem",
              borderRadius: 8,
              border: "none",
              background: "#059669",
              color: "#fff",
              fontWeight: 600,
              fontSize: "0.8125rem",
              cursor: pending ? "wait" : "pointer",
            }}
          >
            Publicar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => patch({ action: "reject" })}
            style={{
              padding: "0.4rem 0.75rem",
              borderRadius: 8,
              border: "1.5px solid var(--gray-300)",
              background: "#fff",
              color: "var(--gray-700)",
              fontWeight: 600,
              fontSize: "0.8125rem",
              cursor: pending ? "wait" : "pointer",
            }}
          >
            Rechazar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setShowNote((s) => !s)}
            style={{
              padding: "0.4rem 0.75rem",
              borderRadius: 8,
              border: "1.5px solid var(--blue-300)",
              background: "#eff6ff",
              color: "var(--blue-800)",
              fontWeight: 600,
              fontSize: "0.8125rem",
              cursor: pending ? "wait" : "pointer",
            }}
          >
            Más info
          </button>
        </div>
        {showNote && (
          <div style={{ marginTop: "0.65rem", display: "flex", flexDirection: "column", gap: "0.5rem", maxWidth: 360 }}>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mensaje para el autor (obligatorio para guardar)"
              rows={3}
              style={{
                width: "100%",
                fontSize: "0.8125rem",
                padding: "0.5rem",
                borderRadius: 8,
                border: "1px solid var(--gray-300)",
                fontFamily: "inherit",
              }}
            />
            <label style={{ fontSize: "0.75rem", color: "var(--gray-600)", display: "flex", alignItems: "center", gap: 6 }}>
              <input
                type="checkbox"
                checked={notifyAuthor}
                onChange={(e) => setNotifyAuthor(e.target.checked)}
              />
              <span>Enviar email al autor</span>
            </label>
            <button
              type="button"
              disabled={pending || !note.trim()}
              onClick={() => {
                patch({
                  action: "request_more_info",
                  moderationAdminNote: note.trim(),
                  notifyAuthor,
                });
              }}
              style={{
                padding: "0.45rem 0.85rem",
                borderRadius: 8,
                border: "none",
                background: "#2563eb",
                color: "#fff",
                fontWeight: 600,
                fontSize: "0.8125rem",
                cursor: pending ? "wait" : "pointer",
                alignSelf: "flex-start",
              }}
            >
              Guardar nota
            </button>
          </div>
        )}
        {row.moderationAdminNote && (
          <p style={{ margin: "0.5rem 0 0 0", fontSize: "0.75rem", color: "var(--gray-500)", maxWidth: 360 }}>
            Nota: {row.moderationAdminNote}
          </p>
        )}
        {error && (
          <p style={{ margin: "0.35rem 0 0 0", fontSize: "0.75rem", color: "#b91c1c" }} role="alert">
            {error}
          </p>
        )}
      </td>
    </tr>
  );
}
