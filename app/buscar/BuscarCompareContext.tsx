"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "buscar_compare_ids";

export function parseCompareIdsFromParam(raw: string | undefined): number[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => !isNaN(n) && n > 0);
}

function readStoredIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((n): n is number => typeof n === "number" && n > 0);
  } catch {
    return [];
  }
}

function replaceCompareInUrl(ids: number[]) {
  if (typeof window === "undefined") return;
  const p = new URLSearchParams(window.location.search);
  if (ids.length) p.set("compare", ids.join(","));
  else p.delete("compare");
  const q = p.toString();
  const next = `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`;
  window.history.replaceState(window.history.state, "", next);
}

type CompareCtx = {
  ids: number[];
  toggleId: (profileId: number) => void;
};

const BuscarCompareContext = createContext<CompareCtx | null>(null);

export function BuscarCompareProvider({
  initialCompare,
  children,
}: {
  initialCompare?: string;
  children: ReactNode;
}) {
  const [ids, setIds] = useState<number[]>(() => parseCompareIdsFromParam(initialCompare));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const fromUrl = parseCompareIdsFromParam(initialCompare);
    if (fromUrl.length > 0) {
      setIds(fromUrl);
    } else {
      const stored = readStoredIds();
      if (stored.length) setIds(stored);
    }
    setHydrated(true);
  }, [initialCompare]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (ids.length) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    replaceCompareInUrl(ids);
  }, [ids, hydrated]);

  const toggleId = useCallback((profileId: number) => {
    setIds((prev) => {
      const has = prev.includes(profileId);
      if (has) return prev.filter((id) => id !== profileId);
      if (prev.length >= 3) return prev;
      return [...prev, profileId];
    });
  }, []);

  const value = useMemo(() => ({ ids, toggleId }), [ids, toggleId]);

  return <BuscarCompareContext.Provider value={value}>{children}</BuscarCompareContext.Provider>;
}

export function useBuscarCompare(): CompareCtx {
  const ctx = useContext(BuscarCompareContext);
  if (!ctx) throw new Error("useBuscarCompare debe usarse dentro de BuscarCompareProvider");
  return ctx;
}

/** Devuelve `null` fuera del provider (p. ej. SearchInput en otras rutas). */
export function useOptionalBuscarCompare(): CompareCtx | null {
  return useContext(BuscarCompareContext);
}

export function useMergedBuscarFlat(flat: Record<string, string | undefined>): Record<string, string | undefined> {
  const ctx = useContext(BuscarCompareContext);
  return useMemo(() => {
    const m = { ...flat };
    if (ctx && ctx.ids.length > 0) m.compare = ctx.ids.join(",");
    else delete m.compare;
    return m;
  }, [flat, ctx?.ids]);
}
