import { defineConfig } from "vite";
import vinext from "vinext";
import { nitro } from "nitro/vite";

/**
 * Despliegue en **Vercel** vía Nitro (`preset` lo fija el script con `NITRO_PRESET=vercel`).
 */
export default defineConfig({
  /** Permite `import.meta.env.NEXT_PUBLIC_*` en el cliente (misma convención que Next). */
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
  plugins: [vinext(), nitro()],
});
