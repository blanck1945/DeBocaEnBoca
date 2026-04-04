import { defineConfig } from "vite";
import vinext from "vinext";

import { cloudflare } from "@cloudflare/vite-plugin";

/**
 * Explícito para que `wrangler deploy` encuentre Vite (evita "Could not find Vite config file to modify").
 * `app/globals.css` usa `@import "tailwindcss/index.css"` para que PostCSS no resuelva mal el paquete.
 *
 * Tras el build, `scripts/fix-worker-react-chunk.mjs` puede regenerar un chunk `react-*.js` separado
 * con condición `react-server` (esbuild) si el bundle lo usa; si React va inlined, no hace nada.
 */
export default defineConfig({
  /** Permite `import.meta.env.NEXT_PUBLIC_*` en el cliente (misma convención que Next). */
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  plugins: [
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
