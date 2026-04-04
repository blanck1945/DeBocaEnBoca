# Despliegue en Cloudflare (vinext)

## Error: `Could not find Vite config file to modify`

Eso aparece si el comando de deploy es solo **`npx wrangler deploy`**. Wrangler intenta integrarse con Vite y no encuentra (o no puede generar) la config esperada en el flujo correcto para **vinext**.

**Solución:** el repo incluye `vite.config.ts` (vinext + `@cloudflare/vite-plugin`) para que Wrangler tenga qué modificar. Asegurate de **desplegar el commit que lo trae** y de que el directorio de build sea la raíz del proyecto.

En **Cloudflare Pages** (o el pipeline que uses):

| Campo | Valor recomendado |
|-------|-------------------|
| Build command | `npm ci && npm run build` (o `npm run build`) |
| Deploy command | `npx wrangler deploy` o `npm run deploy:wrangler` (si el build ya corrió). Alternativa todo-en-uno: `npm run deploy` (`vinext deploy`). |

Si el build y el deploy son dos pasos, el segundo solo debe subir artefactos: **no** hace falta volver a buildear si ya generaste `dist/` con `vinext build`. Hace falta que el repo tenga `vite.config.ts` y `wrangler.jsonc` en la raíz (commiteados).

**Nota:** `app/globals.css` importa `tailwindcss/index.css` (no el bare `tailwindcss`) para que PostCSS no falle cuando Wrangler/Vite procesa los CSS.

## Error: `HTTP ERROR 404` en `*.workers.dev`

Suele pasar si **`wrangler.jsonc` no define `main`** (entrada del Worker) o falta **`worker/index.ts`**. Sin el handler de vinext, Wrangler solo publica assets estáticos y **no hay `index.html`** en `dist/client`: la raíz del sitio responde 404.

**Solución:** el repo incluye `main: "./worker/index.ts"` y el worker que delega en `vinext/server/app-router-entry`, más `assets.directory: "dist/client"` y el binding `ASSETS`, como genera `vinext deploy`. Tras un deploy correcto, la URL del worker debe servir la app (no una página en blanco 404 de “sitio no encontrado”).

El campo **`name`** en `wrangler.jsonc` debe coincidir con el nombre del Worker en Cloudflare (por ejemplo `debocaaboca` para `debocaaboca.<subdomain>.workers.dev`).

## Variables de entorno

Definí en el dashboard las mismas variables que en [`.env.example`](../.env.example) (Turso, Better Auth, `NEXT_PUBLIC_APP_URL`, etc.).

## Autenticación Cloudflare / Wrangler

`vinext deploy` necesita estar logueado en Cloudflare (`npx wrangler login` o `CLOUDFLARE_API_TOKEN` en CI, según documentación actual de Wrangler).
