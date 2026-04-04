"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { DashboardViewerRole } from "@/lib/dashboard-roles";

const PRO_TABS = [
  { href: "/dashboard", label: "Inicio", icon: "🏠", exact: true },
  { href: "/dashboard/favoritos", label: "Favoritos", icon: "❤️" },
  { href: "/dashboard/foro-favoritos", label: "Posts guardados", icon: "🔖" },
  { href: "/dashboard/estadisticas", label: "Estadísticas", icon: "📊" },
  { href: "/dashboard/resenas", label: "Reseñas", icon: "⭐" },
  { href: "/dashboard/menciones", label: "Menciones", icon: "💬" },
  { href: "/dashboard/calendario", label: "Calendario", icon: "📅" },
  { href: "/dashboard/configuracion", label: "Configuración", icon: "⚙️" },
];

const NEIGHBOR_TABS = [
  { href: "/dashboard", label: "Inicio", icon: "🏠", exact: true },
  { href: "/dashboard/favoritos", label: "Favoritos", icon: "❤️" },
  { href: "/dashboard/foro-favoritos", label: "Posts guardados", icon: "🔖" },
  { href: "/dashboard/mis-resenas", label: "Mis reseñas", icon: "⭐" },
  { href: "/dashboard/recomendar", label: "Recomendar", icon: "➕" },
  { href: "/dashboard/preferencias", label: "Preferencias", icon: "🔔" },
  { href: "/dashboard/configuracion", label: "Configuración", icon: "⚙️" },
];

export default function DashboardNav({
  hasProfile,
  viewerRole,
  showVisibilidad,
  showJobDocuments,
}: {
  hasProfile: boolean;
  viewerRole: DashboardViewerRole;
  showVisibilidad?: boolean;
  showJobDocuments?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  let proTabs = [...PRO_TABS];
  if (showVisibilidad && hasProfile) {
    proTabs = [
      ...proTabs.slice(0, -1),
      { href: "/dashboard/visibilidad", label: "Visibilidad", icon: "📣" },
      proTabs[proTabs.length - 1]!,
    ];
  }
  if (showJobDocuments && hasProfile) {
    const calIdx = proTabs.findIndex((t) => t.href === "/dashboard/calendario");
    if (calIdx >= 0) {
      proTabs = [
        ...proTabs.slice(0, calIdx + 1),
        { href: "/dashboard/presupuestos-trabajos", label: "Presupuestos", icon: "🧾" },
        ...proTabs.slice(calIdx + 1),
      ];
    }
  }
  const neighborNav =
    viewerRole === "user" || (viewerRole === "oficio" && !hasProfile);
  const tabs = neighborNav ? NEIGHBOR_TABS : proTabs;

  return (
    <div
      style={{
        position: "sticky",
        top: 64,
        zIndex: 40,
        background: "#fff",
        borderBottom: "1.5px solid var(--gray-200)",
      }}
    >
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "0 1.5rem" }}>
        <nav
          style={{
            display: "flex",
            flexWrap: "nowrap",
            alignItems: "stretch",
            width: "100%",
            gap: 0,
          }}
        >
          {tabs.map((tab) => {
            const isActive = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
            const tabFlex: CSSProperties = {
              flex: "1 1 0",
              minWidth: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.25rem",
              padding: "0.75rem 0.2rem",
              fontSize: "clamp(0.7rem, 1.65vw, 0.9375rem)",
              borderBottom: "2px solid transparent",
              whiteSpace: "nowrap",
            };

            return (
              <Link
                key={tab.href}
                href={tab.href}
                prefetch
                onMouseEnter={() => router.prefetch(tab.href)}
                style={{
                  ...tabFlex,
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? "var(--blue-600)" : "var(--gray-600)",
                  textDecoration: "none",
                  borderBottom: isActive ? "2px solid var(--blue-600)" : "2px solid transparent",
                  transition: "color 0.15s, border-color 0.15s",
                }}
              >
                {tab.icon} {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
