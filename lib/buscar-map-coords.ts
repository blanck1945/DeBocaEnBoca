import { approximateNeighborhoodCentroid } from "@/lib/neighborhood-geo";

type Row = {
  workLatitude: number | null;
  workLongitude: number | null;
  nbLat: number | null;
  nbLng: number | null;
  neighborhoodSlug: string | null;
  neighborhoodJurisdiction: string | null;
};

/** Misma lógica que el mapa en `app/buscar/page.tsx` para JSON (mobile). */
export function addMapLatLng<T extends Row>(r: T): T & { mapLat: number | null; mapLng: number | null } {
  let lat = r.workLatitude ?? r.nbLat;
  let lng = r.workLongitude ?? r.nbLng;
  if (lat == null || lng == null) {
    if (r.neighborhoodSlug) {
      const j = r.neighborhoodJurisdiction === "pba" ? "pba" : "caba";
      const c = approximateNeighborhoodCentroid(r.neighborhoodSlug, j);
      lat = c.latitude;
      lng = c.longitude;
    } else {
      return { ...r, mapLat: null, mapLng: null };
    }
  }
  return { ...r, mapLat: lat, mapLng: lng };
}
