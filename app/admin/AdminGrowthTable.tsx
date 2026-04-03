import type { GrowthTableData } from "@/lib/admin-growth-queries";

function cellClass(tone: GrowthTableData["rows"][0]["wow"]["tone"]) {
  if (tone === "up") return "admin-delta-pos";
  if (tone === "down") return "admin-delta-neg";
  if (tone === "flat") return "admin-delta-flat";
  return "admin-delta-neutral";
}

export default function AdminGrowthTable({ data }: { data: GrowthTableData }) {
  const { wow, mom, yoy, rows } = data;

  return (
    <div
      style={{
        background: "#fff",
        border: "1.5px solid var(--gray-200)",
        borderRadius: 16,
        padding: "1.25rem 1.5rem",
      }}
    >
      <h2
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 700,
          fontSize: "1.0625rem",
          color: "var(--blue-950)",
          margin: "0 0 0.35rem 0",
        }}
      >
        Variación vs período anterior
      </h2>
      <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", margin: "0 0 1rem 0", lineHeight: 1.45 }}>
        Comparación de <strong>registros nuevos</strong> en cada ventana: última semana lun–dom cerrada vs la anterior; último mes calendario completo vs el
        anterior; último año calendario completo vs el anterior. No depende del selector de vista de abajo.
      </p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem", minWidth: 420 }}>
          <thead>
            <tr style={{ borderBottom: "1.5px solid var(--gray-200)", textAlign: "left" }}>
              <th style={{ padding: "0.6rem 0.75rem", fontWeight: 600, color: "var(--gray-700)" }}>Métrica</th>
              <th style={{ padding: "0.6rem 0.75rem", fontWeight: 600, color: "var(--gray-700)" }} title={wow.rangeHint}>
                {wow.columnTitle}
              </th>
              <th style={{ padding: "0.6rem 0.75rem", fontWeight: 600, color: "var(--gray-700)" }} title={mom.rangeHint}>
                {mom.columnTitle}
              </th>
              <th style={{ padding: "0.6rem 0.75rem", fontWeight: 600, color: "var(--gray-700)" }} title={yoy.rangeHint}>
                {yoy.columnTitle}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} style={{ borderBottom: "1px solid var(--gray-100)" }}>
                <td style={{ padding: "0.55rem 0.75rem", color: "var(--gray-800)" }}>{r.label}</td>
                <td style={{ padding: "0.55rem 0.75rem" }} className={cellClass(r.wow.tone)}>
                  {r.wow.label}
                </td>
                <td style={{ padding: "0.55rem 0.75rem" }} className={cellClass(r.mom.tone)}>
                  {r.mom.label}
                </td>
                <td style={{ padding: "0.55rem 0.75rem" }} className={cellClass(r.yoy.tone)}>
                  {r.yoy.label}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: "0.7rem", color: "var(--gray-400)", margin: "0.75rem 0 0 0", lineHeight: 1.4 }}>
        Semana: {wow.rangeHint}. · Mes: {mom.rangeHint}. · Año: {yoy.rangeHint}.
      </p>
    </div>
  );
}
