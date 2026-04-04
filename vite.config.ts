import { defineConfig } from "vite";
import vinext from "vinext";

import { cloudflare } from "@cloudflare/vite-plugin";

/**
 * Explícito para que `wrangler deploy` encuentre Vite (evita "Could not find Vite config file to modify").
 * `app/globals.css` usa `@import "tailwindcss/index.css"` para que PostCSS no resuelva mal el paquete.
 */
export default defineConfig({
  plugins: [vinext(), cloudflare()],
});