import { NextResponse } from "next/server";

/**
 * Límite en memoria por proceso. En serverless multi-instancia o varias réplicas,
 * sustituir por Redis / Upstash para un contador global.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const fromForwarded = forwarded?.split(",")[0]?.trim();
  return fromForwarded || req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(key: string, max: number, windowMs: number): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  if (b.count > max) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) };
  }
  return { ok: true };
}

export function rateLimitResponse(retryAfterSec: number) {
  return NextResponse.json(
    { error: "Demasiadas solicitudes. Probá de nuevo más tarde." },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
  );
}

/** Reseñas: anti-abuso por IP (ventana 15 min). */
export const REVIEW_POST_LIMIT = { max: 20, windowMs: 15 * 60 * 1000 };

/** Foro: hilos nuevos. */
export const FORUM_POST_LIMIT = { max: 15, windowMs: 15 * 60 * 1000 };

/** Foro: comentarios en un hilo. */
export const FORUM_COMMENT_LIMIT = { max: 40, windowMs: 15 * 60 * 1000 };
