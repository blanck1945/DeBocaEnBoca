import { defineConfig } from "vite";
import vinext from "vinext";
import { nitro } from "nitro/vite";

import { cloudflare } from "@cloudflare/vite-plugin";

/**
 * Despliegue en **Vercel** vía Nitro (`NITRO_PRESET=vercel` en `npm run build`).
 *
 * Nitro solo en `build`: en `vinext dev`, si Nitro está cargado, el entorno RSC no tiene
 * `runner` y `@vitejs/plugin-rsc` rompe con "Cannot read properties of undefined (reading 'import')".
 */
export default defineConfig(({ command }) => ({
  /** Permite `import.meta.env.NEXT_PUBLIC_*` en el cliente (misma convención que Next). */
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  plugins: [vinext(), ...(command === "build" ? [nitro()] : []), cloudflare()],
}));