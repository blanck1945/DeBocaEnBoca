/**
 * Geocodificación vía Nominatim (OSM). Respetar políticas de uso: máx. 1 req/s, User-Agent identificable.
 * @see https://operations.osmfoundation.org/policies/nominatim/
 */

type Parts = {
  address?: string | null;
  localidad?: string | null;
  provincia?: string | null;
  neighborhoodName?: string | null;
};

function buildQuery(p: Parts): string | null {
  const chunks: string[] = [];
  if (p.neighborhoodName?.trim()) chunks.push(p.neighborhoodName.trim());
  if (p.address?.trim()) chunks.push(p.address.trim());
  if (p.localidad?.trim()) chunks.push(p.localidad.trim());
  if (p.provincia === "caba") chunks.push("Ciudad Autónoma de Buenos Aires, Argentina");
  else if (p.provincia === "pba") chunks.push("Provincia de Buenos Aires, Argentina");
  else chunks.push("Argentina");
  const q = chunks.join(", ");
  return q.length > 12 ? q : null;
}

export async function geocodeWorkAddress(p: Parts): Promise<{ latitude: number; longitude: number } | null> {
  const q = buildQuery(p);
  if (!q) return null;

  const ua = process.env.GEOCODING_USER_AGENT ?? "Jojolan/1.0 (contact: dev@localhost)";
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", q);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": ua,
        Accept: "application/json",
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { lat?: string; lon?: string }[];
    const first = data[0];
    if (!first?.lat || !first?.lon) return null;
    const latitude = parseFloat(first.lat);
    const longitude = parseFloat(first.lon);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;
    return { latitude, longitude };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}
