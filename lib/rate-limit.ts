import { NextResponse } from "next/server";
import { Ratelimit, type Duration } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Sin UPSTASH_*: límite en memoria por proceso (serverless multi-instancia no comparte).
 * Con UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN: ventana deslizante global (Upstash).
 */

const buckets = new Map<string, { count: number; resetAt: number }>();

let redisClient: Redis | null | undefined;
const ratelimitByConfig = new Map<string, Ratelimit>();

function getRedis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    redisClient = null;
    return null;
  }
  redisClient = new Redis({ url, token });
  return redisClient;
}

/** Convierte ms a literal aceptado por @upstash/ratelimit (p. ej. "15 m"). */
function windowMsToRatelimitDuration(windowMs: number): Duration {
  const sec = Math.floor(windowMs / 1000);
  if (sec <= 0) return "1 s" as Duration;
  if (sec < 60) return `${sec} s` as Duration;
  if (sec % 60 === 0) {
    const m = sec / 60;
    if (m < 60) return `${m} m` as Duration;
    if (m % 60 === 0) return `${m / 60} h` as Duration;
  }
  return `${sec} s` as Duration;
}

function getRatelimit(max: number, windowMs: number): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  const cfgKey = `${max}:${windowMs}`;
  let rl = ratelimitByConfig.get(cfgKey);
  if (!rl) {
    const duration = windowMsToRatelimitDuration(windowMs);
    rl = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(max, duration),
      prefix: `rl:${max}:${windowMs}`,
    });
    ratelimitByConfig.set(cfgKey, rl);
  }
  return rl;
}

function checkRateLimitMemory(
  key: string,
  max: number,
  windowMs: number,
): { ok: true } | { ok: false; retryAfterSec: number } {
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

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const fromForwarded = forwarded?.split(",")[0]?.trim();
  return fromForwarded || req.headers.get("x-real-ip") || "unknown";
}

export async function checkRateLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<{ ok: true } | { ok: false; retryAfterSec: number }> {
  const limiter = getRatelimit(max, windowMs);
  if (limiter) {
    const result = await limiter.limit(key);
    if (!result.success) {
      const retryAfterSec = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
      return { ok: false, retryAfterSec };
    }
    return { ok: true };
  }
  return checkRateLimitMemory(key, max, windowMs);
}

export function rateLimitResponse(retryAfterSec: number) {
  return NextResponse.json(
    { error: "Demasiadas solicitudes. Probá de nuevo más tarde." },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } },
  );
}

/** Reseñas: anti-abuso por IP (ventana 15 min). */
export const REVIEW_POST_LIMIT = { max: 20, windowMs: 15 * 60 * 1000 };

/** Foro: hilos nuevos. */
export const FORUM_POST_LIMIT = { max: 15, windowMs: 15 * 60 * 1000 };

/** Foro: comentarios en un hilo. */
export const FORUM_COMMENT_LIMIT = { max: 40, windowMs: 15 * 60 * 1000 };

/** Foro: me gusta en un post. */
export const FORUM_LIKE_LIMIT = { max: 120, windowMs: 15 * 60 * 1000 };

/** Asistente /api/chat (costoso: LLM). */
export const CHAT_POST_LIMIT = { max: 35, windowMs: 15 * 60 * 1000 };

/** Alta de perfil de oficio. */
export const OFICIO_POST_LIMIT = { max: 8, windowMs: 60 * 60 * 1000 };

/** Subida de fotos DNI a R2. */
export const DNI_UPLOAD_LIMIT = { max: 10, windowMs: 60 * 60 * 1000 };

/** Recomendar profesional (además del tope diario en BD). */
export const COMMUNITY_SUGGEST_POST_LIMIT = { max: 25, windowMs: 24 * 60 * 60 * 1000 };

/** Citas / calendario. */
export const CITAS_MUTATION_LIMIT = { max: 80, windowMs: 15 * 60 * 1000 };

/** Boost / visibilidad destacada. */
export const BOOST_POST_LIMIT = { max: 15, windowMs: 60 * 60 * 1000 };

/** Favoritos / listas. */
export const FAVORITES_MUTATION_LIMIT = { max: 120, windowMs: 15 * 60 * 1000 };

/** Clics en contacto desde ficha pública (anti abuso por IP). */
export const CONTACT_LINK_CLICK_LIMIT = { max: 90, windowMs: 15 * 60 * 1000 };

/** GET verificación de reseña por token (anti enumeración). */
export const REVIEW_VERIFY_GET_LIMIT = { max: 60, windowMs: 15 * 60 * 1000 };

/** Respuesta del profesional a una reseña. */
export const REVIEW_RESPOND_POST_LIMIT = { max: 30, windowMs: 15 * 60 * 1000 };

/** Impugnación / mediación de reseña. */
export const REVIEW_MEDIATION_POST_LIMIT = { max: 15, windowMs: 60 * 60 * 1000 };

/** Presupuestos / fin de obra: lecturas. */
export const JOB_DOCUMENTS_GET_LIMIT = { max: 120, windowMs: 15 * 60 * 1000 };

/** Presupuestos / fin de obra: crear, editar, borrar. */
export const JOB_DOCUMENTS_MUTATION_LIMIT = { max: 60, windowMs: 15 * 60 * 1000 };

/** Presupuestos / fin de obra: envío por WhatsApp (texto). */
export const JOB_DOCUMENTS_WHATSAPP_LIMIT = { max: 20, windowMs: 15 * 60 * 1000 };
