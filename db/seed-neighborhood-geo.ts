/**
 * Rellena latitude/longitude en neighborhoods con centroides aproximados.
 * Ejecutar: npx tsx db/seed-neighborhood-geo.ts
 */
import "./load-env";
import { db } from "./index";
import { neighborhoods } from "./schema";
import { approximateNeighborhoodCentroid } from "../lib/neighborhood-geo";
import { eq } from "drizzle-orm";

async function main() {
  const rows = await db.select().from(neighborhoods);
  for (const n of rows) {
    const { latitude, longitude } = approximateNeighborhoodCentroid(n.slug, n.jurisdiction);
    await db.update(neighborhoods).set({ latitude, longitude }).where(eq(neighborhoods.id, n.id));
  }
  console.log(`✓ Actualizados ${rows.length} barrios/zonas con coordenadas aproximadas.`);
}

main().catch(console.error);
