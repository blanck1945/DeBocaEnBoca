/**
 * Centro aproximado por barrio/zona para mapa (WGS84).
 * Determinístico por slug + jurisdicción para no mantener 90 coordenadas manuales.
 */
export function approximateNeighborhoodCentroid(
  slug: string,
  jurisdiction: "caba" | "pba",
): { latitude: number; longitude: number } {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const baseLat = jurisdiction === "caba" ? -34.6037 : -34.72;
  const baseLng = jurisdiction === "caba" ? -58.3816 : -58.53;
  const dLat = (((h % 2001) / 2001) - 0.5) * 0.14;
  const dLng = ((((h >> 8) % 2001) / 2001) - 0.5) * 0.18;
  return { latitude: baseLat + dLat, longitude: baseLng + dLng };
}
