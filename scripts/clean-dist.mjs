/**
 * Evita artefactos mezclados con la caché de build de Cloudflare Pages (dist antigua
 * + .wrangler viejo) que podían dejar una carpeta dist/<name> fantasma y romper el pipeline.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const rel of ["dist", ".wrangler"]) {
  const p = path.join(root, rel);
  if (fs.existsSync(p)) {
    fs.rmSync(p, { recursive: true, force: true });
    console.log("[clean-dist] eliminado", rel);
  }
}
