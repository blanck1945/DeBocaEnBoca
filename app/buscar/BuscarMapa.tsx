"use client";

import { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Tooltip } from "react-leaflet";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DefaultIcon = L.icon({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

function Stars({ value }: { value: number | null }) {
  const n = Math.round(value ?? 0);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: "0.75rem" }}>
      {"★".repeat(n)}
      {"☆".repeat(5 - n)}
    </span>
  );
}

function truncateBio(text: string | null | undefined, max = 150): string | null {
  if (!text?.trim()) return null;
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1)}…`;
}

export type MarkerPoint = {
  id: number;
  lat: number;
  lng: number;
  title: string;
  bio?: string | null;
  categoryName?: string | null;
  categoryIcon?: string | null;
  neighborhoodName?: string | null;
  avgRating?: number | null;
  reviewCount?: number | null;
};

export default function BuscarMapa({ markers }: { markers: MarkerPoint[] }) {
  const center = useMemo((): [number, number] => {
    if (markers.length === 0) return [-34.6037, -58.3816];
    const lat = markers.reduce((s, m) => s + m.lat, 0) / markers.length;
    const lng = markers.reduce((s, m) => s + m.lng, 0) / markers.length;
    return [lat, lng];
  }, [markers]);

  if (markers.length === 0) return null;

  return (
    <div
      style={{
        borderRadius: 14,
        overflow: "hidden",
        border: "1.5px solid var(--gray-200)",
        marginBottom: "1rem",
      }}
    >
      <MapContainer
        center={center}
        zoom={markers.length === 1 ? 13 : 11}
        style={{ height: 420, width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {markers.map((m) => {
          const bioLine = truncateBio(m.bio);
          const catLine =
            m.categoryIcon || m.categoryName
              ? `${m.categoryIcon ?? ""} ${m.categoryName ?? ""}`.trim()
              : null;
          const ratingLine =
            m.avgRating != null || (m.reviewCount != null && m.reviewCount > 0) ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Stars value={m.avgRating ?? null} />
                {m.avgRating != null && (
                  <span style={{ fontWeight: 600, color: "var(--gray-800)" }}>
                    {Number(m.avgRating).toFixed(1)}
                  </span>
                )}
                {m.reviewCount != null && m.reviewCount > 0 && (
                  <span style={{ color: "var(--gray-500)", fontSize: "0.7rem" }}>
                    ({m.reviewCount} reseña{m.reviewCount === 1 ? "" : "s"})
                  </span>
                )}
              </span>
            ) : null;

          return (
            <Marker key={m.id} position={[m.lat, m.lng]}>
              <Tooltip
                direction="top"
                offset={[0, -36]}
                opacity={1}
                interactive
                className="buscar-map-pin-tooltip"
              >
                <div
                  style={{
                    minWidth: 0,
                    maxWidth: 360,
                    fontFamily: "'DM Sans', sans-serif",
                    fontSize: "0.8125rem",
                    lineHeight: 1.35,
                  }}
                >
                  <Link
                    href={`/oficio/${m.id}`}
                    style={{
                      fontWeight: 700,
                      color: "var(--blue-700)",
                      textDecoration: "none",
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    {m.title}
                  </Link>
                  {catLine && (
                    <div style={{ color: "var(--gray-700)", marginBottom: 2 }}>{catLine}</div>
                  )}
                  {m.neighborhoodName && (
                    <div style={{ color: "var(--gray-500)", fontSize: "0.75rem", marginBottom: 2 }}>
                      {m.neighborhoodName}
                    </div>
                  )}
                  {ratingLine && <div style={{ marginBottom: bioLine ? 4 : 0 }}>{ratingLine}</div>}
                  {bioLine && (
                    <div style={{ color: "var(--gray-600)", fontSize: "0.75rem" }}>{bioLine}</div>
                  )}
                </div>
              </Tooltip>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
