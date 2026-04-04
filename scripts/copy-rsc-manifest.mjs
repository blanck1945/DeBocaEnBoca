/**
 * vinext escribe `dist/server/__vite_rsc_assets_manifest.js` pero el Worker
 * desplegable vive en `dist/<wrangler.name>/index.js` e importa el manifiesto
 * como módulo relativo en ese mismo directorio. Sin esta copia, el API de
 * Cloudflare falla con: No such module "__vite_rsc_assets_manifest.js".
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const wranglerPath = path.join(root, "wrangler.jsonc");
const raw = fs.readFileSync(wranglerPath, "utf8");
const m = raw.match(/"name"\s*:\s*"([^"]+)"/);
if (!m) {
  console.error("[copy-rsc-manifest] no se pudo leer name en wrangler.jsonc");
  process.exit(1);
}
const workerName = m[1];
const src = path.join(root, "dist", "server", "__vite_rsc_assets_manifest.js");
const dest = path.join(root, "dist", workerName, "__vite_rsc_assets_manifest.js");

if (!fs.existsSync(src)) {
  console.error("[copy-rsc-manifest] falta el manifiesto (¿corrió vinext build?):", src);
  process.exit(1);
}
if (!fs.existsSync(path.dirname(dest))) {
  console.error(
    "[copy-rsc-manifest] falta el directorio del worker (¿corrió vinext build?):",
    path.dirname(dest)
  );
  process.exit(1);
}
fs.copyFileSync(src, dest);
console.log("[copy-rsc-manifest]", path.relative(root, dest));
