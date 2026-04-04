/**
 * Limpia salidas de build para evitar artefactos mezclados entre builds.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const rel of ["dist", ".wrangler", ".vercel/output"]) {
  const p = path.join(root, rel);
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true });
    console.log("[clean-dist] eliminado", rel);
  }
}
