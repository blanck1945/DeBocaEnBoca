import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods } from "@/db/schema";
import { count, eq } from "drizzle-orm";

/** Cifras de referencia en el hero (landing pública). */
export const LANDING_HERO_MARKETING = {
  professionals: "1.200+",
  trades: "10",
  zones: "48+",
} as const;

export type HeroStatTriple = {
  professionals: string;
  trades: string;
  zones: string;
};

export type LandingHeroStatsBundle =
  | { mode: "marketing"; stats: HeroStatTriple }
  | { mode: "live"; stats: HeroStatTriple }
  | { mode: "both"; marketing: HeroStatTriple; live: HeroStatTriple };

function formatEsAR(n: number): string {
  return Math.max(0, Math.floor(n)).toLocaleString("es-AR", { maximumFractionDigits: 0 });
}

async function fetchLiveTriple(): Promise<HeroStatTriple> {
  const [[proRow], [catRow], [zoneRow]] = await Promise.all([
    db
      .select({ c: count() })
      .from(oficioProfiles)
      .where(eq(oficioProfiles.status, "approved")),
    db.select({ c: count() }).from(oficioCategories),
    db.select({ c: count() }).from(neighborhoods),
  ]);

  return {
    professionals: formatEsAR(Number(proRow?.c ?? 0)),
    trades: formatEsAR(Number(catRow?.c ?? 0)),
    zones: formatEsAR(Number(zoneRow?.c ?? 0)),
  };
}

/**
 * Hero stats en la home.
 *
 * `LANDING_HERO_STATS` (opcional):
 * - `live` (default): perfiles aprobados, categorías en catálogo, filas en `neighborhoods` (zonas CABA y GBA)
 * - `marketing`: 1.200+ / 10 / 48+ (referencia)
 * - `both`: las dos filas (referencia + datos reales)
 */
export async function getLandingHeroStats(): Promise<LandingHeroStatsBundle> {
  const raw = (process.env.LANDING_HERO_STATS ?? "live").trim().toLowerCase();

  if (raw === "live") {
    const stats = await fetchLiveTriple();
    return { mode: "live", stats };
  }

  if (raw === "both") {
    const live = await fetchLiveTriple();
    return {
      mode: "both",
      marketing: { ...LANDING_HERO_MARKETING },
      live,
    };
  }

  return {
    mode: "marketing",
    stats: { ...LANDING_HERO_MARKETING },
  };
}
