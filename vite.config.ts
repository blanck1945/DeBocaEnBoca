import { defineConfig } from "vite";
import vinext from "vinext";

import { cloudflare } from "@cloudflare/vite-plugin";

/**
 * Explícito para que `wrangler deploy` encuentre Vite (evita "Could not find Vite config file to modify").
 * `app/globals.css` usa `@import "tailwindcss/index.css"` para que PostCSS no resuelva mal el paquete.
 *
 * Tras el build, `scripts/fix-worker-react-chunk.mjs` regenera el chunk `react-*.js` del Worker con
 * la condición `react-server` (esbuild), porque @cloudflare/vite-plugin no la aplica y Cloudflare
 * falla la validación del Worker (error 10021 sobre RSC).
 */
export default defineConfig({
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
