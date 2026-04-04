/**
 * vinext escribe `dist/server/__vite_rsc_assets_manifest.js` pero el Worker
 * desplegable vive en el directorio que indica `.wrangler/deploy/config.json`
 * (p. ej. `dist/server/`). Si el manifiesto ya está junto a `index.js` del Worker,
 * no hace falta copia.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveWorkerDistDir } from "./resolve-worker-dist-dir.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "dist", "server", "__vite_rsc_assets_manifest.js");

if (!fs.existsSync(src)) {
  console.error("[copy-rsc-manifest] falta el manifiesto (¿corrió vinext build?):", src);
  process.exit(1);
}

const workerDir = resolveWorkerDistDir(root);
if (!workerDir) {
  console.error(
    "[copy-rsc-manifest] no se encontró el directorio del Worker. ¿Corrió vinext build? Revisa .wrangler/deploy/config.json tras el build."
  );
  process.exit(1);
}

const dest = path.join(workerDir, "__vite_rsc_assets_manifest.js");
if (path.resolve(src) === path.resolve(dest)) {
  console.log("[copy-rsc-manifest] ok (manifiesto ya en el bundle del Worker):", path.relative(root, dest));
  process.exit(0);
}

fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
console.log("[copy-rsc-manifest]", path.relative(root, dest));
