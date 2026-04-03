"use client";

import dynamic from "next/dynamic";
import type { MarkerPoint } from "./BuscarMapa";

const BuscarMapa = dynamic(() => import("./BuscarMapa"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: 420,
        background: "var(--gray-100)",
        borderRadius: 14,
        marginBottom: "1rem",
        border: "1.5px solid var(--gray-200)",
      }}
    />
  ),
});

export default function BuscarMapaClient({ markers }: { markers: MarkerPoint[] }) {
  return <BuscarMapa markers={markers} />;
}
