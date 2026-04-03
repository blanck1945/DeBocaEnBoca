import Link from "next/link";
import { Suspense } from "react";
import { buscarParamsRecord, type BuscarSearchParams } from "@/lib/buscar-query";
import { buildBuscarHref } from "@/lib/buscar-url";
import BuscarNearControls from "../BuscarNearControls";

interface SearchParams extends BuscarSearchParams {
  compare?: string;
  nearLat?: string;
  nearLng?: string;
  radiusKm?: string;
  page?: string;
  per?: string;
}

export default async function BuscarCercaPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const flat = buscarParamsRecord(params);

  return (
    <div style={{ minHeight: "80vh", paddingBottom: "4rem" }}>
      <div style={{ background: "var(--blue-950)", padding: "1.5rem" }}>
        <div style={{ maxWidth: 560, margin: "0 auto" }}>
          <h1
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "1.5rem",
              color: "#fff",
              margin: 0,
            }}
          >
            Buscar cerca de tu ubicación
          </h1>
          <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "0.9375rem", margin: "0.75rem 0 0 0" }}>
            Usamos la ubicación del navegador (GPS o red), no una dirección escrita. Filtramos por distancia y se
            mantienen tus filtros de búsqueda.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 560, margin: "0 auto", padding: "2rem 1.5rem" }}>
        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 14,
            padding: "1.25rem",
          }}
        >
          <Suspense fallback={<div style={{ color: "var(--gray-500)" }}>Cargando…</div>}>
            <BuscarNearControls flatParams={flat} />
          </Suspense>
        </div>

        <p style={{ marginTop: "1.5rem", fontSize: "0.875rem" }}>
          <Link
            href={buildBuscarHref(flat, {})}
            style={{ color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}
          >
            ← Volver a resultados
          </Link>
        </p>
      </div>
    </div>
  );
}
