import type { CSSProperties } from "react";
import type { HeroStatTriple, LandingHeroStatsBundle } from "@/lib/landing-hero-stats";

const LABELS: { key: keyof HeroStatTriple; label: string }[] = [
  { key: "professionals", label: "profesionales" },
  { key: "trades", label: "oficios" },
  { key: "zones", label: "zonas CABA y GBA" },
];

function StatsRow({ triple }: { triple: HeroStatTriple }) {
  return (
    <div
      style={{
        display: "flex",
        gap: "2rem",
        alignItems: "center",
        flexWrap: "wrap",
        justifyContent: "center",
      }}
    >
      {LABELS.map(({ key, label }) => (
        <div key={key} style={{ textAlign: "center" }}>
          <div
            className="font-display"
            style={{
              fontSize: "1.5rem",
              fontWeight: 700,
              color: "var(--amber-400)",
              lineHeight: 1,
            }}
          >
            {triple[key]}
          </div>
          <div
            style={{
              fontSize: "0.8125rem",
              color: "rgba(255,255,255,0.4)",
              marginTop: "0.2rem",
            }}
          >
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HomeHeroStats({ data }: { data: LandingHeroStatsBundle }) {
  const wrapStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "1rem",
    paddingTop: "0.5rem",
    width: "100%",
  };

  const captionStyle: CSSProperties = {
    fontSize: "0.6875rem",
    fontWeight: 600,
    letterSpacing: "0.12em",
    textTransform: "uppercase",
    color: "rgba(255,255,255,0.38)",
    margin: 0,
  };

  if (data.mode === "both") {
    return (
      <div style={wrapStyle}>
        <p style={captionStyle}>Referencia</p>
        <StatsRow triple={data.marketing} />
        <p style={{ ...captionStyle, marginTop: "0.25rem" }}>En la plataforma</p>
        <StatsRow triple={data.live} />
      </div>
    );
  }

  return (
    <div style={wrapStyle}>
      <StatsRow triple={data.stats} />
    </div>
  );
}
