import { useSyncExternalStore } from "react";

const STORAGE_KEY = "jojolan_local_favorite_profile_ids";
const CHANGE_EVENT = "jojolan-local-favorites-changed";

/** Referencia estable para SSR y lista vacía (requisito de useSyncExternalStore). */
const EMPTY_FAVORITE_IDS = new Set<number>();

let snapshotCacheKey = "";
let snapshotCacheSet: Set<number> = EMPTY_FAVORITE_IDS;

function parseIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    return arr.filter((n): n is number => typeof n === "number" && n > 0 && Number.isFinite(n));
  } catch {
    return [];
  }
}

function stableKeyFromIds(ids: number[]): string {
  if (ids.length === 0) return "";
  return [...ids].sort((a, b) => a - b).join(",");
}

function getClientSnapshot(): Set<number> {
  const ids = parseIds();
  const key = stableKeyFromIds(ids);
  if (key === snapshotCacheKey) return snapshotCacheSet;
  snapshotCacheKey = key;
  snapshotCacheSet = key === "" ? EMPTY_FAVORITE_IDS : new Set(ids);
  return snapshotCacheSet;
}

function getServerSnapshot(): Set<number> {
  return EMPTY_FAVORITE_IDS;
}

function writeIds(ids: number[]) {
  if (typeof window === "undefined") return;
  const unique = [...new Set(ids)];
  if (unique.length === 0) localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, JSON.stringify(unique));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function getLocalFavoriteIdsSnapshot(): Set<number> {
  return getClientSnapshot();
}

function subscribeLocalFavorites(onStoreChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

/** IDs guardados solo en el navegador (usuario sin sesión o vista local). */
export function useLocalFavoriteIds(): Set<number> {
  return useSyncExternalStore(subscribeLocalFavorites, getClientSnapshot, getServerSnapshot);
}

/** Alterna favorito local; devuelve si quedó marcado. */
export function toggleLocalFavorite(profileId: number): boolean {
  const ids = parseIds();
  const set = new Set(ids);
  if (set.has(profileId)) {
    set.delete(profileId);
  } else {
    set.add(profileId);
  }
  writeIds([...set]);
  return set.has(profileId);
}
