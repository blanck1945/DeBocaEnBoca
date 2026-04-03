import { db } from "@/db";
import { neighborhoods } from "@/db/schema";
import { eq } from "drizzle-orm";
import { geocodeWorkAddress } from "@/lib/geocode";
import { approximateNeighborhoodCentroid } from "@/lib/neighborhood-geo";

export type WorkCoordsResolved = {
  workLatitude: number;
  workLongitude: number;
  geocodeSource: string;
  geocodedAt: Date;
};

/**
 * Resuelve coordenadas de trabajo: primero Nominatim; si falla y hay barrio, centro del barrio (BD o hash estable).
 * Devuelve null si no hay datos suficientes para ningún punto.
 */
export async function resolveWorkCoordinates(params: {
  neighborhoodId: number | null;
  address: string | null;
  localidad: string | null;
  provincia: "caba" | "pba" | null;
}): Promise<WorkCoordsResolved | null> {
  const { neighborhoodId, address, localidad, provincia } = params;

  let neighborhoodName: string | null = null;
  if (neighborhoodId != null && !Number.isNaN(neighborhoodId)) {
    const [nb] = await db
      .select({ name: neighborhoods.name })
      .from(neighborhoods)
      .where(eq(neighborhoods.id, neighborhoodId))
      .limit(1);
    neighborhoodName = nb?.name ?? null;
  }

  const hasHint = !!(
    (typeof address === "string" && address.trim()) ||
    (typeof localidad === "string" && localidad.trim()) ||
    provincia === "caba" ||
    provincia === "pba" ||
    neighborhoodId != null
  );

  if (!hasHint) return null;

  const coords = await geocodeWorkAddress({
    address,
    localidad,
    provincia,
    neighborhoodName,
  });
  if (coords) {
    return {
      workLatitude: coords.latitude,
      workLongitude: coords.longitude,
      geocodeSource: "nominatim",
      geocodedAt: new Date(),
    };
  }

  if (neighborhoodId != null && !Number.isNaN(neighborhoodId)) {
    const [nbRow] = await db
      .select({
        slug: neighborhoods.slug,
        jurisdiction: neighborhoods.jurisdiction,
        latitude: neighborhoods.latitude,
        longitude: neighborhoods.longitude,
      })
      .from(neighborhoods)
      .where(eq(neighborhoods.id, neighborhoodId))
      .limit(1);
    if (nbRow) {
      if (nbRow.latitude != null && nbRow.longitude != null) {
        return {
          workLatitude: nbRow.latitude,
          workLongitude: nbRow.longitude,
          geocodeSource: "neighborhood_db",
          geocodedAt: new Date(),
        };
      }
      const c = approximateNeighborhoodCentroid(nbRow.slug, nbRow.jurisdiction);
      return {
        workLatitude: c.latitude,
        workLongitude: c.longitude,
        geocodeSource: "neighborhood_centroid",
        geocodedAt: new Date(),
      };
    }
  }

  return null;
}
