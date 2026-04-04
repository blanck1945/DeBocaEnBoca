import { defineConfig } from "vite";
import vinext from "vinext";

import { cloudflare } from "@cloudflare/vite-plugin";
import { nitro } from "nitro/vite";

/**
 * Cloudflare: `vinext` + `@cloudflare/vite-plugin` (bindings, Worker, RSC).
 * Vercel / Nitro: `vinext` + `nitro/vite` — sin plugin de Cloudflare en el mismo build.
 *
 * En Vercel CI, `VERCEL=1` viene definido. Para probar Nitro en local: `DEPLOY_TARGET=vercel`
 * o `NITRO_PRESET=vercel` (preset lo usa Nitro; el branch del plugin usa VERCEL / DEPLOY_TARGET).
 */
const useNitro =
  process.env.VERCEL === "1" || process.env.DEPLOY_TARGET === "vercel";

export default defineConfig({
  /** Permite `import.meta.env.NEXT_PUBLIC_*` en el cliente (misma convención que Next). */
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  plugins: useNitro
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
