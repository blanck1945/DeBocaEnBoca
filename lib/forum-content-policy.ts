import { FORUM_BLOCKED_PHRASES, FORUM_BLOCKED_WORDS } from "@/lib/forum-blocklist";

const POLICY_MESSAGE = "El contenido no cumple las normas de la comunidad.";

/** Código JSON en respuestas 400 (reseñas, foro, etc.). */
export type ContentPolicyErrorCode = "CONTENT_POLICY";

/** Minúsculas, sin marcas diacríticas (comparación estable entre variantes). */
export function normalizeForForumMatch(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim();
}

function tokenizeNormalized(normalized: string): string[] {
  return normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function buildBlockedWordSet(): Set<string> {
  return new Set(FORUM_BLOCKED_WORDS.map((w) => normalizeForForumMatch(w)));
}

const blockedWordSet = buildBlockedWordSet();

function textViolatesPolicy(normalizedFull: string): boolean {
  for (const t of tokenizeNormalized(normalizedFull)) {
    if (blockedWordSet.has(t)) return true;
  }

  const collapsed = normalizedFull.replace(/\s+/g, " ");
  const padded = ` ${collapsed} `;
  for (const phrase of FORUM_BLOCKED_PHRASES) {
    const p = normalizeForForumMatch(phrase).replace(/\s+/g, " ");
    if (p.includes(" ") && padded.includes(` ${p} `)) return true;
  }

  return false;
}

export function assertContentPolicyAllowed(fields: {
  title?: string;
  body: string;
  guestName?: string | null;
}):
  | { ok: true }
  | { ok: false; code: ContentPolicyErrorCode; message: string } {
  const chunks: string[] = [fields.body];
  if (fields.title != null && fields.title.trim() !== "") chunks.push(fields.title);
  if (fields.guestName != null && String(fields.guestName).trim() !== "") {
    chunks.push(String(fields.guestName));
  }

  for (const raw of chunks) {
    const n = normalizeForForumMatch(raw);
    if (n.length === 0) continue;
    if (textViolatesPolicy(n)) {
      return { ok: false, code: "CONTENT_POLICY", message: POLICY_MESSAGE };
    }
  }

  return { ok: true };
}

/** Alias histórico (foro); preferir `assertContentPolicyAllowed`. */
export const assertForumContentAllowed = assertContentPolicyAllowed;
