import { createAuthClient } from "better-auth/react";

/**
 * En el navegador debe ser el origen real (p. ej. workers.dev); si no, las peticiones a
 * `/api/auth/*` irían a `localhost` y el navegador bloquea loopback desde HTTPS (CORS / PNA).
 * En SSR usa env o `import.meta.env` (ver `envPrefix` en vite.config.ts).
 */
function resolveAuthBaseUrl(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  const viteEnv =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env as { NEXT_PUBLIC_APP_URL?: string; VITE_PUBLIC_APP_URL?: string })
      : undefined;
  const fromEnv =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_APP_URL) ||
    viteEnv?.NEXT_PUBLIC_APP_URL ||
    viteEnv?.VITE_PUBLIC_APP_URL;
  if (fromEnv) return fromEnv;
  return "http://localhost:3000";
}

export const authClient = createAuthClient({
  baseURL: resolveAuthBaseUrl(),
});

export const { useSession, signIn, signOut, signUp } = authClient;
