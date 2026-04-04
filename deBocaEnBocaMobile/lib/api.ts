/**
 * Llamadas a la API (app de boca a boca) con plugin Bearer (better-auth).
 * Configurá `EXPO_PUBLIC_API_BASE` (p. ej. https://tu-dominio.com) y un token de sesión Bearer.
 */

export function getApiBase(): string {
  const b = process.env.EXPO_PUBLIC_API_BASE;
  return typeof b === "string" && b.trim() ? b.replace(/\/$/, "") : "";
}

export async function apiFetch(
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<Response> {
  const base = getApiBase();
  if (!base) throw new Error("Falta EXPO_PUBLIC_API_BASE");
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body != null) {
    headers.set("Content-Type", "application/json");
  }
  if (token.trim()) {
    headers.set("Authorization", `Bearer ${token.trim()}`);
  }
  return fetch(url, { ...init, headers });
}
