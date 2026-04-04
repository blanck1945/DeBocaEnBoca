# Despliegue en Cloudflare (vinext)

## Error: `Could not find Vite config file to modify`

Eso aparece si el comando de deploy es solo **`npx wrangler deploy`**. Wrangler intenta integrarse con Vite y no encuentra (o no puede generar) la config esperada en el flujo correcto para **vinext**.

**Solución:** no uses `wrangler deploy` solo. Este proyecto está pensado para **`vinext deploy`**, que:

1. Instala/usa `@cloudflare/vite-plugin` y `wrangler` si hace falta.
2. Genera lo necesario para Workers y ejecuta el build acoplado a vinext.

En **Cloudflare Pages** (o el pipeline que uses):

| Campo | Valor recomendado |
|-------|-------------------|
| Build command | `npm run build` (o `npx vinext build`) |
| Deploy command | `npm run deploy` o `npx vinext deploy` |

**No** pongas `npx wrangler deploy` como paso separado después del build, salvo que tengas un `vite.config.ts` mantenido a mano con `vinext()` + `cloudflare()` y hayas validado el build completo; un `vite.config` mínimo puede romper el pipeline de PostCSS/Tailwind de este repo.

## Variables de entorno

Definí en el dashboard las mismas variables que en [`.env.example`](../.env.example) (Turso, Better Auth, `NEXT_PUBLIC_APP_URL`, etc.).

## Autenticación Cloudflare / Wrangler

`vinext deploy` necesita estar logueado en Cloudflare (`npx wrangler login` o `CLOUDFLARE_API_TOKEN` en CI, según documentación actual de Wrangler).
