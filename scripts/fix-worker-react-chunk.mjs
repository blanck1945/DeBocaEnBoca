/**
 * Regenera el chunk `react-*.js` del Worker con la condición `react-server` (esbuild).
 * Ver comentario en vite.config.ts (validación Cloudflare 10021 / RSC).
 */
import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const wranglerPath = path.join(root, "wrangler.jsonc");
const wranglerRaw = fs.readFileSync(wranglerPath, "utf8");
const nameMatch = wranglerRaw.match(/"name"\s*:\s*"([^"]+)"/);
if (!nameMatch) {
  console.error("[fix-worker-react-chunk] no se pudo leer name en wrangler.jsonc");
  process.exit(1);
}
const workerDir = path.join(root, "dist", nameMatch[1]);
const indexPath = path.join(workerDir, "index.js");

function findReactChunkFile() {
  if (!fs.existsSync(indexPath)) {
    console.error("[fix-worker-react-chunk] falta", indexPath);
    process.exit(1);
  }
  const idx = fs.readFileSync(indexPath, "utf8");
  const m = idx.match(/\.\/assets\/(react-[^"]+\.js)/);
  if (!m) {
    console.error("[fix-worker-react-chunk] no se encontró import ./assets/react-*.js en index.js");
    process.exit(1);
  }
  return path.join(workerDir, "assets", m[1]);
}

const outFile = findReactChunkFile();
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
