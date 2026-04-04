import { defineConfig } from "vite";
import vinext from "vinext";

import { cloudflare } from "@cloudflare/vite-plugin";
import { nitro } from "nitro/vite";

/**
 * Cloudflare: `vinext` + `@cloudflare/vite-plugin` (bindings, Worker, RSC).
 * Vercel / Nitro: `vinext` + `nitro/vite` — sin plugin de Cloudflare en el mismo build.
 *
 * `DEPLOY_TARGET` tiene prioridad: evita que un `VERCEL=1` colado en CI de Cloudflare
 * active Nitro y rompa `wrangler deploy` (salida dist / Worker incorrectos).
 * - `npm run build` fuerza `DEPLOY_TARGET=cloudflare`.
 * - `npm run build:vercel` usa `DEPLOY_TARGET=vercel` (+ `NITRO_PRESET` en el script).
 * - En Vercel CI suele venir `VERCEL=1` sin `DEPLOY_TARGET=cloudflare` → Nitro.
 */
function useNitro(): boolean {
  if (process.env.DEPLOY_TARGET === "cloudflare") return false;
  if (process.env.DEPLOY_TARGET === "vercel") return true;
  return process.env.VERCEL === "1";
}

export default defineConfig({
  /** Permite `import.meta.env.NEXT_PUBLIC_*` en el cliente (misma convención que Next). */
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  plugins: useNitro()
    ? [vinext(), nitro()]
    : [
        vinext(),
        cloudflare({
          viteEnvironment: {
            name: "rsc",
            childEnvironments: ["ssr"],
          },
        }),
      ],
});
