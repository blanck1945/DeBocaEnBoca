import sanitizeHtml from "sanitize-html";

/** Etiquetas que coincide con TipTap StarterKit + Link (sin código). */
const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
];

const SANITIZE_OPTIONS: Parameters<typeof sanitizeHtml>[1] = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    a: ["href", "target", "rel"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesAppliedToAttributes: ["href"],
};

/**
 * HTML seguro para guardar o mostrar. Elimina scripts, estilos y etiquetas fuera de lista.
 * Usa `sanitize-html` (htmlparser2) en lugar de DOMPurify/jsdom para compatibilidad con Cloudflare Workers.
 */
export function sanitizeForumHtml(html: string): string {
  const trimmed = String(html ?? "").trim();
  if (!trimmed) return "";
  return sanitizeHtml(trimmed, SANITIZE_OPTIONS);
}

/**
 * Texto plano para moderación y menciones (tras sanitizar).
 */
export function htmlToPlainTextForModeration(html: string): string {
  const safe = sanitizeForumHtml(html);
  if (!safe) return "";
  const withoutTags = safe.replace(/<[^>]*>/g, " ");
  return withoutTags
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Heurística: contenido guardado como HTML enriquecido (posts/comentarios nuevos) vs texto plano antiguo.
 */
export function isProbablyForumHtml(body: string): boolean {
  const t = String(body ?? "").trim();
  if (t.length < 3) return false;
  if (!t.includes("<") || !t.includes(">")) return false;
  return /<\/?(p|br|strong|b|em|i|u|h[1-3]|ul|ol|li|blockquote|a)\b/i.test(t);
}

function escapeHtmlText(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Convierte texto plano legado a un fragmento HTML mínimo (`<p>` + `<br>`), apto para sanitizar y mostrar como el resto del foro.
 */
export function plainTextToForumHtml(plain: string): string {
  const escaped = escapeHtmlText(plain);
  const withBr = escaped.replace(/\n/g, "<br>");
  return `<p>${withBr}</p>`;
}

/** Vacío efectivo tras sanitizar (p. ej. solo &lt;p&gt;&lt;br&gt;&lt;/p&gt;). */
export function isForumHtmlEmptyForPublish(html: string): boolean {
  const plain = htmlToPlainTextForModeration(html);
  return plain.length === 0;
}

/**
 * Extracto para listados (sin etiquetas HTML visibles).
 * Si `bodyFormat` es `"html"`, se asume HTML; si es `"plain"`, texto plano; si no se indica, se usa la heurística (contenido previo a la columna).
 */
export function forumBodyToPlainExcerpt(
  body: string,
  maxLen = 180,
  bodyFormat?: "plain" | "html",
): string {
  const raw = String(body ?? "");
  const treatAsHtml =
    bodyFormat === "html" || (bodyFormat === undefined && isProbablyForumHtml(raw));
  const plain = treatAsHtml
    ? htmlToPlainTextForModeration(raw)
    : raw.replace(/\s+/g, " ").trim();
  if (plain.length <= maxLen) return plain;
  return `${plain.slice(0, maxLen).trim()}…`;
}

/**
 * HTML sanitizado listo para `dangerouslySetInnerHTML` (doble pasada).
 */
export function forumBodyHtmlForView(body: string): string {
  return sanitizeForumHtml(body);
}
