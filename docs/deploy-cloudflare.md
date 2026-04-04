# Despliegue en Cloudflare (vinext)

## Error: `Could not find Vite config file to modify`

Eso aparece si el comando de deploy es solo **`npx wrangler deploy`**. Wrangler intenta integrarse con Vite y no encuentra (o no puede generar) la config esperada en el flujo correcto para **vinext**.

**Solución:** el repo incluye `vite.config.ts` (vinext + `@cloudflare/vite-plugin`) para que Wrangler tenga qué modificar. Asegurate de **desplegar el commit que lo trae** y de que el directorio de build sea la raíz del proyecto.

En **Cloudflare Pages** (o el pipeline que uses):

| Campo | Valor recomendado |
|-------|-------------------|
| Build command | `npm ci && npm run build` (o `npm run build`) |
| Deploy command | `npm run deploy` (`npm run build && wrangler deploy`) o, si el build ya corrió, `npm run deploy:wrangler` (copia el manifiesto RSC y ejecuta Wrangler). |

Antes de `vinext build`, `scripts/clean-dist.mjs` borra `dist/` y `.wrangler/` para no mezclar salida con la **caché de build** de Cloudflare (puede dejar carpetas incoherentes y fallar la copia del manifiesto).

Tras el build, el Worker real está en el directorio que escribe `@cloudflare/vite-plugin` (véase `.wrangler/deploy/config.json`; suele ser **`dist/server/`**, no necesariamente `dist/<name>` del `wrangler.jsonc`). El script `scripts/copy-rsc-manifest.mjs` asegura el archivo `__vite_rsc_assets_manifest.js` junto a `index.js` del Worker (copia desde `dist/server/` solo si hace falta). Sin ese paso, Wrangler puede responder **No such module "__vite_rsc_assets_manifest.js"**.

El script `scripts/fix-worker-react-chunk.mjs` solo actúa si el `index.js` del Worker importa un chunk `./assets/react-*.js` separado; vuelve a empaquetarlo con esbuild y condición **`react-server`** para evitar el error **10021** de RSC. Si React va inlined en `index.js`, el script no modifica nada.

Si el build y el deploy son dos pasos, el primero debe ser **`npm run build`** (no solo `vinext build`), para que corra la copia del manifiesto RSC. El segundo puede ser **`npx wrangler deploy`** o **`npm run deploy:wrangler`** (este último vuelve a copiar el manifiesto por si el build fue solo `vinext build`).

**Nota:** `app/globals.css` importa `tailwindcss/index.css` (no el bare `tailwindcss`) para que PostCSS no falle cuando Wrangler/Vite procesa los CSS.

## Error: `HTTP ERROR 404` en `*.workers.dev`

Suele pasar si **`wrangler.jsonc` no define `main`** (entrada del Worker) o falta **`worker/index.ts`**. Sin el handler de vinext, Wrangler solo publica assets estáticos y **no hay `index.html`** en `dist/client`: la raíz del sitio responde 404.

**Solución:** el repo incluye `main: "./worker/index.ts"` y el worker que delega en `vinext/server/app-router-entry`, más `assets.directory: "dist/client"` y el binding `ASSETS`, como genera `vinext deploy`. Tras un deploy correcto, la URL del worker debe servir la app (no una página en blanco 404 de “sitio no encontrado”).

El campo **`name`** en `wrangler.jsonc` debe coincidir con el nombre del Worker en Cloudflare (por ejemplo `debocaaboca` para `debocaaboca.<subdomain>.workers.dev`).

## Variables de entorno

Definí en el dashboard las mismas variables que en [`.env.example`](../.env.example) (Turso, Better Auth, `NEXT_PUBLIC_APP_URL`, etc.).

**Turso / base de datos:** en el Worker, `TURSO_DATABASE_URL` debe ser la URL **remota** (`https://…` de Turso), no un `file:`. En local el default puede ser SQLite en disco; en Workers el cliente LibSQL solo admite URLs remotas. Si falta la variable en la validación de deploy, la app usa un placeholder interno solo para que el script pase la comprobación de Cloudflare; en **runtime** tenés que tener `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` configurados como secretos o variables del proyecto.

**Auth (Better Auth):** definí `BETTER_AUTH_URL` y `NEXT_PUBLIC_APP_URL` con la URL pública del sitio (por ejemplo `https://tu-proyecto.workers.dev` o tu dominio). El cliente de auth usa `window.location.origin` en el navegador para no apuntar a `http://localhost:3000` (eso provoca CORS / bloqueo de loopback desde HTTPS). En Cloudflare Pages/Workers, cargá esas variables en el entorno de **build** y de **runtime** según corresponda.

## Autenticación Cloudflare / Wrangler

`vinext deploy` necesita estar logueado en Cloudflare (`npx wrangler login` o `CLOUDFLARE_API_TOKEN` en CI, según documentación actual de Wrangler).
