"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const BAR_COLORS = {
  usuarios: "#3b82f6",
  resenas: "#f59e0b",
  postsForo: "#6366f1",
  comentariosForo: "#64748b",
  citas: "#059669",
} as const;

const LEGEND_BAR: Record<string, string> = {
  usuarios: "Usuarios nuevos",
  resenas: "Reseñas",
  postsForo: "Foro — posts",
  comentariosForo: "Foro — comentarios",
  citas: "Citas",
};

const PIE_META = [
  { key: "usuarios" as const, name: "Usuarios nuevos", color: BAR_COLORS.usuarios },
  { key: "resenas" as const, name: "Reseñas", color: BAR_COLORS.resenas },
  { key: "postsForo" as const, name: "Foro — posts", color: BAR_COLORS.postsForo },
  { key: "comentariosForo" as const, name: "Foro — comentarios", color: BAR_COLORS.comentariosForo },
  { key: "citas" as const, name: "Citas", color: BAR_COLORS.citas },
];

export type AdminActivityRechartsProps = {
  axisLabels: string[];
  usersSeries: number[];
  reviewsSeries: number[];
  postsSeries: number[];
  commentsSeries: number[];
  appointmentsSeries: number[];
};

function sum(arr: number[]) {
  return arr.reduce((a, b) => a + b, 0);
}

export default function AdminActivityRecharts({
  axisLabels,
  usersSeries,
  reviewsSeries,
  postsSeries,
  commentsSeries,
  appointmentsSeries,
}: AdminActivityRechartsProps) {
  const barData = axisLabels.map((periodo, i) => ({
    periodo,
    usuarios: usersSeries[i] ?? 0,
    resenas: reviewsSeries[i] ?? 0,
    postsForo: postsSeries[i] ?? 0,
    comentariosForo: commentsSeries[i] ?? 0,
    citas: appointmentsSeries[i] ?? 0,
  }));

  const totals = {
    usuarios: sum(usersSeries),
    resenas: sum(reviewsSeries),
    postsForo: sum(postsSeries),
    comentariosForo: sum(commentsSeries),
    citas: sum(appointmentsSeries),
  };

  const pieData = PIE_META.map((m) => ({
    name: m.name,
    value: totals[m.key],
    color: m.color,
  })).filter((d) => d.value > 0);

  const totalPie = pieData.reduce((a, d) => a + d.value, 0);

  return (
    <div className="admin-activity-recharts">
      <div className="admin-activity-recharts-bar">
        <h3
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1rem",
            color: "var(--blue-950)",
            margin: "0 0 0.75rem 0",
          }}
        >
          Actividad por período (barras agrupadas)
        </h3>
        <div style={{ width: "100%", height: 380 }} className="admin-recharts-responsive">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{ top: 8, right: 8, left: 4, bottom: axisLabels.length > 8 ? 48 : 24 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" vertical={false} />
              <XAxis
                dataKey="periodo"
                tick={{ fontSize: 11, fill: "var(--gray-600)" }}
                interval={0}
                angle={axisLabels.length > 6 ? -40 : 0}
                textAnchor={axisLabels.length > 6 ? "end" : "middle"}
                height={axisLabels.length > 6 ? 56 : 28}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--gray-600)" }}
                allowDecimals={false}
                width={40}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid var(--gray-200)",
                  fontSize: "0.8125rem",
                }}
                labelStyle={{ fontWeight: 600 }}
              />
              <Legend
                wrapperStyle={{ paddingTop: 12 }}
                formatter={(value) => LEGEND_BAR[value as string] ?? value}
              />
              <Bar dataKey="usuarios" fill={BAR_COLORS.usuarios} radius={[2, 2, 0, 0]} maxBarSize={28} />
              <Bar dataKey="resenas" fill={BAR_COLORS.resenas} radius={[2, 2, 0, 0]} maxBarSize={28} />
              <Bar dataKey="postsForo" fill={BAR_COLORS.postsForo} radius={[2, 2, 0, 0]} maxBarSize={28} />
              <Bar dataKey="comentariosForo" fill={BAR_COLORS.comentariosForo} radius={[2, 2, 0, 0]} maxBarSize={28} />
              <Bar dataKey="citas" fill={BAR_COLORS.citas} radius={[2, 2, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="admin-activity-recharts-pie">
        <h3
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1rem",
            color: "var(--blue-950)",
            margin: "0 0 0.75rem 0",
            textAlign: "center",
          }}
        >
          Distribución en el período (circular)
        </h3>
        {totalPie === 0 ? (
          <p style={{ textAlign: "center", color: "var(--gray-500)", fontSize: "0.9375rem", margin: "2rem 0" }}>
            Sin datos en el período seleccionado.
          </p>
        ) : (
          <div style={{ width: "100%", height: 300 }} className="admin-recharts-responsive">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={68}
                  outerRadius={112}
                  paddingAngle={2}
                  labelLine={false}
                  label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${entry.name}-${index}`} fill={entry.color} stroke="#fff" strokeWidth={1} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number | string) => [value, "Eventos"]}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid var(--gray-200)",
                    fontSize: "0.8125rem",
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
