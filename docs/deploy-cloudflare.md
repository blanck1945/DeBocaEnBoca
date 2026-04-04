# Despliegue en Cloudflare (vinext)

## Error: `Could not find Vite config file to modify`

Eso aparece si el comando de deploy es solo **`npx wrangler deploy`**. Wrangler intenta integrarse con Vite y no encuentra (o no puede generar) la config esperada en el flujo correcto para **vinext**.

**Solución:** el repo incluye `vite.config.ts` (vinext + `@cloudflare/vite-plugin`) para que Wrangler tenga qué modificar. Asegurate de **desplegar el commit que lo trae** y de que el directorio de build sea la raíz del proyecto.

En **Cloudflare Pages** (o el pipeline que uses):

| Campo | Valor recomendado |
|-------|-------------------|
| Build command | `npm ci && npm run build` (o `npm run build`) |
| Deploy command | `npm run deploy` (`npm run build && wrangler deploy`) o, si el build ya corrió, `npm run deploy:wrangler` (copia el manifiesto RSC y ejecuta Wrangler). |

Tras el build, el script `scripts/copy-rsc-manifest.mjs` copia `dist/server/__vite_rsc_assets_manifest.js` a `dist/<nombre-worker>/`, porque el bundle del Worker importa ese archivo como módulo vecino de `index.js`. Sin ese paso, la API de Cloudflare responde error **10021** (`No such module "__vite_rsc_assets_manifest.js"`). **`npx vinext deploy` por sí solo no ejecuta ese paso** (usa el build interno de Vite, no `npm run build`); usá `npm run deploy` o `npm run build` antes de `wrangler deploy` / `deploy:wrangler`.

El script `scripts/fix-worker-react-chunk.mjs` vuelve a empaquetar el chunk `react-*.js` del Worker (carpeta `dist/<name>/` según `wrangler.jsonc`) con la condición **`react-server`**, porque `@cloudflare/vite-plugin` resuelve `react` al build de cliente y la validación del script puede fallar con el error **10021** sobre React Server Components (`react-server condition must be enabled`).

Si el build y el deploy son dos pasos, el primero debe ser **`npm run build`** (no solo `vinext build`), para que corra la copia del manifiesto RSC. El segundo puede ser **`npx wrangler deploy`** o **`npm run deploy:wrangler`** (este último vuelve a copiar el manifiesto por si el build fue solo `vinext build`).

**Nota:** `app/globals.css` importa `tailwindcss/index.css` (no el bare `tailwindcss`) para que PostCSS no falle cuando Wrangler/Vite procesa los CSS.

## Error: `HTTP ERROR 404` en `*.workers.dev`

Suele pasar si **`wrangler.jsonc` no define `main`** (entrada del Worker) o falta **`worker/index.ts`**. Sin el handler de vinext, Wrangler solo publica assets estáticos y **no hay `index.html`** en `dist/client`: la raíz del sitio responde 404.

**Solución:** el repo incluye `main: "./worker/index.ts"` y el worker que delega en `vinext/server/app-router-entry`, más `assets.directory: "dist/client"` y el binding `ASSETS`, como genera `vinext deploy`. Tras un deploy correcto, la URL del worker debe servir la app (no una página en blanco 404 de “sitio no encontrado”).

El campo **`name`** en `wrangler.jsonc` debe coincidir con el nombre del Worker en Cloudflare (por ejemplo `debocaaboca` para `debocaaboca.<subdomain>.workers.dev`).

## Variables de entorno

Definí en el dashboard las mismas variables que en [`.env.example`](../.env.example) (Turso, Better Auth, `NEXT_PUBLIC_APP_URL`, etc.).

## Autenticación Cloudflare / Wrangler

`vinext deploy` necesita estar logueado en Cloudflare (`npx wrangler login` o `CLOUDFLARE_API_TOKEN` en CI, según documentación actual de Wrangler).
