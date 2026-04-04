/**
 * Regenera el chunk `react-*.js` del Worker con la condición `react-server` (esbuild),
 * solo cuando el bundle del Worker lo importa como `./assets/react-*.js` (layout antiguo
 * o carpeta dist/<name>). Si React va inlined en `index.js`, no hay nada que parchear.
 * Ver vite.config.ts (validación Cloudflare 10021 / RSC).
 */
import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveWorkerDistDir } from "./resolve-worker-dist-dir.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const workerDir = resolveWorkerDistDir(root);

if (!workerDir) {
  console.error("[fix-worker-react-chunk] no se encontró el directorio del Worker tras el build.");
  process.exit(1);
}

const indexPath = path.join(workerDir, "index.js");

function findReactChunkFile() {
  if (!fs.existsSync(indexPath)) {
    console.error("[fix-worker-react-chunk] falta", indexPath);
    process.exit(1);
  }
  const idx = fs.readFileSync(indexPath, "utf8");
  const m = idx.match(/\.\/assets\/(react-[^"]+\.js)/);
  if (!m) {
    console.log("[fix-worker-react-chunk] omitido (sin chunk ./assets/react-*.js en index.js; React suele ir inlined)");
    return null;
  }
  return path.join(workerDir, "assets", m[1]);
}

const outFile = findReactChunkFile();
if (!outFile) {
  process.exit(0);
}

const entryPath = path.join(root, "scripts", ".fix-worker-react-entry.mjs");

const entrySource = `import * as ReactNs from "react";
export function t() {
  return ReactNs.default ?? ReactNs;
}
`;

fs.writeFileSync(entryPath, entrySource, "utf8");

try {
  await esbuild.build({
    absWorkingDir: root,
    entryPoints: [entryPath],
    outfile: outFile,
    bundle: true,
    format: "esm",
    platform: "neutral",
    conditions: ["react-server", "workerd", "import"],
  });
} finally {
  try {
    fs.unlinkSync(entryPath);
  } catch {}
}

console.log("[fix-worker-react-chunk] regenerado", path.relative(root, outFile));
