/**
 * URL pública del sitio (SEO, Open Graph, sitemap, JSON-LD).
 * En producción definí `NEXT_PUBLIC_APP_URL` (ej. https://tu-dominio.com) en Vercel.
 * En local, si no hay env, el default es el puerto que suele usar `vinext dev` cuando 3000/3001 están ocupados.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, "");
  }
  return "http://localhost:3002";
}
