/**
 * Carga variables para scripts `tsx db/*.ts` desde la raíz del proyecto.
 * Prioridad: .env.local luego .env (igual que suele usarse en dev).
 */
import { config } from "dotenv";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

if (existsSync(resolve(root, ".env.local"))) {
  config({ path: resolve(root, ".env.local") });
}
config({ path: resolve(root, ".env") });
