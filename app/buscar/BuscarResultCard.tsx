"use client";

import Link from "next/link";
import FavoriteProfileButton from "@/app/components/FavoriteProfileButton";
import BuscarCompareCheckbox from "./BuscarCompareCheckbox";

function Stars({ value }: { value: number | null }) {
  const n = Math.round(value ?? 0);
  return (
    <span style={{ color: "var(--amber-500)", fontSize: "0.875rem", lineHeight: 1 }}>
      {"★".repeat(n)}
      {"☆".repeat(5 - n)}
    </span>
  );
}

export type BuscarResultRow = {
  id: number;
  bio: string | null;
  yearsExperience: number | null;
  avgRating: number | null;
  reviewCount: number | null;
  userName: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  neighborhoodName: string | null;
  /** Visibilidad destacada (v2) activa */
  featured?: boolean;
};

export default function BuscarResultCard({
  r,
  favoriteInitial,
  serverLoggedIn,
}: {
  r: BuscarResultRow;
  favoriteInitial: boolean;
  serverLoggedIn: boolean;
}) {
  return (
    <div
      className="result-hover"
      style={{
        display: "grid",
        gridTemplateColumns: "56px minmax(0, 1fr) auto",
        alignItems: "center",
        columnGap: "1.25rem",
        rowGap: 0,
        padding: "1.25rem 1.5rem",
        background: "#fff",
        border: "1.5px solid var(--gray-200)",
        borderRadius: 14,
        boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
      }}
    >
      <Link
        href={`/oficio/${r.id}`}
        style={{
          display: "contents",
          textDecoration: "none",
          color: "inherit",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "var(--blue-600)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.25rem",
            flexShrink: 0,
          }}
        >
          {r.userName?.[0]?.toUpperCase() ?? "?"}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
            minWidth: 0,
          }}
        >
          <p
            style={{
              fontWeight: 700,
              fontSize: "1rem",
              color: "var(--blue-950)",
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              flexWrap: "wrap",
            }}
          >
            {r.userName ?? "Profesional"}
            {r.featured && (
              <span
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  color: "var(--amber-800)",
                  background: "var(--amber-100)",
                  padding: "0.15rem 0.45rem",
                  borderRadius: 6,
                }}
              >
                Destacado
              </span>
            )}
          </p>

          <p
            style={{
              fontSize: "0.875rem",
              color: "var(--blue-600)",
              fontWeight: 500,
              margin: 0,
            }}
          >
            {r.categoryIcon} {r.categoryName}
            {r.neighborhoodName && (
              <span style={{ color: "var(--gray-400)" }}> · {r.neighborhoodName}</span>
            )}
          </p>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "0.35rem 0.5rem",
            }}
          >
            <Stars value={r.avgRating} />
            {r.avgRating != null && (
              <span style={{ fontWeight: 600, fontSize: "0.8125rem", color: "var(--gray-800)" }}>
                {Number(r.avgRating).toFixed(1)}
              </span>
            )}
            <span style={{ fontSize: "0.8125rem", color: "var(--gray-500)" }}>
              {r.reviewCount ?? 0} reseña{(r.reviewCount ?? 0) === 1 ? "" : "s"}
            </span>
          </div>

          {r.bio && (
            <p
              style={{
                margin: "0.15rem 0 0 0",
                fontSize: "0.9375rem",
                color: "var(--gray-600)",
                lineHeight: 1.5,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {r.bio}
            </p>
          )}

          {r.yearsExperience != null && (
            <p style={{ margin: 0, fontSize: "0.8125rem", color: "var(--gray-500)" }}>
              {r.yearsExperience} año{r.yearsExperience !== 1 ? "s" : ""} de experiencia
            </p>
          )}
        </div>
      </Link>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "0.25rem",
          alignSelf: "center",
        }}
      >
        <FavoriteProfileButton
          profileId={r.id}
          initialFavorite={favoriteInitial}
          serverLoggedIn={serverLoggedIn}
        />
        <BuscarCompareCheckbox profileId={r.id} />
      </div>
    </div>
  );
}
