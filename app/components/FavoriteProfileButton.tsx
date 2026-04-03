"use client";

import { useState, useEffect, type MouseEvent } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { toggleLocalFavorite, useLocalFavoriteIds } from "@/lib/local-favorite-ids";

type ListRow = { id: number; name: string };

type Props = {
  profileId: number;
  initialFavorite: boolean;
  /** Si el servidor ya sabe que hay sesión (evita flash al hidratar) */
  serverLoggedIn?: boolean;
};

export default function FavoriteProfileButton({ profileId, initialFavorite, serverLoggedIn }: Props) {
  const { data: session, isPending } = useSession();
  const localFavoriteIds = useLocalFavoriteIds();
  const [fav, setFav] = useState(initialFavorite);
  const [loading, setLoading] = useState(false);
  const [lists, setLists] = useState<ListRow[]>([]);
  const [listId, setListId] = useState("");

  const loggedIn = serverLoggedIn ?? !!session?.user;

  useEffect(() => {
    if (!loggedIn || !session?.user) return;
    fetch("/api/me/favorite-lists", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { lists?: ListRow[] }) => {
        setLists(d.lists ?? []);
        const saved = localStorage.getItem("jojolanFavoriteListId");
        if (saved && d.lists?.some((l) => String(l.id) === saved)) {
          setListId(saved);
        }
      })
      .catch(() => {});
  }, [loggedIn, session?.user]);

  function persistListChoice(id: string) {
    setListId(id);
    if (id) localStorage.setItem("jojolanFavoriteListId", id);
    else localStorage.removeItem("jojolanFavoriteListId");
  }

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!session?.user || loading) return;
    setLoading(true);
    try {
      if (fav) {
        const r = await fetch(`/api/me/favorites?oficioProfileId=${profileId}`, { method: "DELETE" });
        if (r.ok) setFav(false);
      } else {
        const body: { oficioProfileId: number; listId?: number | null } = { oficioProfileId: profileId };
        if (listId) body.listId = parseInt(listId, 10);
        else body.listId = null;
        const r = await fetch("/api/me/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(body),
        });
        if (r.ok) setFav(true);
      }
    } finally {
      setLoading(false);
    }
  }

  /** Si el servidor ya indicó que no hay sesión, no esperar a useSession (evita mismatch SSR/hidración). */
  if (isPending && serverLoggedIn !== false) {
    return (
      <span style={{ width: 40, height: 40, flexShrink: 0 }} aria-hidden />
    );
  }

  if (!loggedIn) {
    const localFav = localFavoriteIds.has(profileId);

    function toggleLocal(e: MouseEvent) {
      e.preventDefault();
      e.stopPropagation();
      toggleLocalFavorite(profileId);
    }

    return (
      <button
        type="button"
        onClick={toggleLocal}
        title={
          localFav
            ? "Quitar de favoritos guardados en este navegador. Iniciá sesión para sincronizar con tu cuenta."
            : "Guardar en favoritos en este navegador. Iniciá sesión para guardarlos también en tu cuenta."
        }
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          fontSize: "1.35rem",
          lineHeight: 1,
          padding: "0.25rem",
          color: localFav ? "#e11d48" : "var(--gray-400)",
          flexShrink: 0,
        }}
        aria-pressed={localFav}
      >
        {localFav ? "♥" : "♡"}
      </button>
    );
  }

  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.25rem", flexShrink: 0 }}
      onClick={(e) => e.stopPropagation()}
    >
      {lists.length > 0 && !fav && (
        <label style={{ fontSize: "0.7rem", color: "var(--gray-500)", display: "flex", flexDirection: "column", gap: "0.15rem" }}>
          Carpeta
          <select
            value={listId}
            onChange={(e) => persistListChoice(e.target.value)}
            style={{
              fontSize: "0.75rem",
              padding: "0.2rem 0.35rem",
              borderRadius: 6,
              border: "1px solid var(--gray-200)",
              maxWidth: 140,
            }}
          >
            <option value="">Sin carpeta</option>
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        type="button"
        onClick={toggle}
        disabled={loading}
        title={fav ? "Quitar de favoritos" : "Guardar en favoritos"}
        style={{
          background: "none",
          border: "none",
          cursor: loading ? "wait" : "pointer",
          fontSize: "1.35rem",
          lineHeight: 1,
          padding: "0.25rem",
          color: fav ? "#e11d48" : "var(--gray-400)",
        }}
        aria-pressed={fav}
      >
        {fav ? "♥" : "♡"}
      </button>
    </div>
  );
}
