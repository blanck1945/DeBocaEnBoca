/**
 * Cloudflare Worker entry point — alineado con `vinext deploy`.
 * Sin `main` en wrangler, el deploy solo sube assets y la app devuelve 404.
 *
 * Los secretos y variables del dashboard llegan en `env`; muchas dependencias
 * (better-auth, drizzle/libsql) solo leen `process.env` al **importar** módulos.
 * Copiamos strings de `env` a `process.env` y cargamos el handler de Vinext **después**
 * para que `lib/auth` y `db/index` vean `BETTER_AUTH_*`, `TURSO_*`, etc.
 */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";

interface Env {
  ASSETS: Fetcher;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

/** Solo strings: bindings (ASSETS, D1, etc.) son objetos y no van a process.env. */
function applyCloudflareEnvToProcess(env: Record<string, unknown>) {
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === "string") {
      process.env[key] = value;
    }
  }
}

type VinextHandler = typeof import("vinext/server/app-router-entry").default;

let vinextHandler: VinextHandler | null = null;

export default {
  async fetch(request: Request, env: Env & Record<string, unknown>, ctx: ExecutionContext): Promise<Response> {
    applyCloudflareEnvToProcess(env);

    const url = new URL(request.url);

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    if (!vinextHandler) {
      const mod = await import("vinext/server/app-router-entry");
      vinextHandler = mod.default;
    }
    return vinextHandler.fetch(request, env, ctx);
  },
};
