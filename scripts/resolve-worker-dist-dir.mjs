/**
 * Directorio de salida del Worker que despliega Wrangler (mismo que `index.js` + `wrangler.json`).
 * Prioriza `.wrangler/deploy/config.json` (lo escribe @cloudflare/vite-plugin tras el build);
 * si no, `dist/<name>` desde wrangler.jsonc.
 */
import fs from "node:fs";
import path from "node:path";

export function getWorkerNameFromWrangler(root) {
  const wranglerPath = path.join(root, "wrangler.jsonc");
  const raw = fs.readFileSync(wranglerPath, "utf8");
  const m = raw.match(/"name"\s*:\s*"([^"]+)"/);
  return m ? m[1] : null;
}

/**
 * @param {string} root - raíz del repo
 * @returns {string | null} - ruta absoluta al directorio del worker, o null
 */
export function resolveWorkerDistDir(root) {
  const deployConfigPath = path.join(root, ".wrangler", "deploy", "config.json");
  if (fs.existsSync(deployConfigPath)) {
    try {
      const deployConfig = JSON.parse(fs.readFileSync(deployConfigPath, "utf8"));
      const rel = deployConfig.configPath;
      if (typeof rel === "string") {
        const resolvedWrangler = path.resolve(path.dirname(deployConfigPath), rel);
        const dir = path.dirname(resolvedWrangler);
        if (fs.existsSync(path.join(dir, "index.js"))) {
          return dir;
        }
      }
    } catch {
      /* continuar con fallback */
    }
  }
  const workerName = getWorkerNameFromWrangler(root);
  if (!workerName) return null;
  const fallback = path.join(root, "dist", workerName);
  if (fs.existsSync(path.join(fallback, "index.js"))) {
    return fallback;
  }
  return null;
}
