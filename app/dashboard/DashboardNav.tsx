"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard", label: "Inicio", icon: "🏠", exact: true },
  { href: "/dashboard/resenas", label: "Reseñas", icon: "⭐" },
  { href: "/dashboard/menciones", label: "Menciones", icon: "💬" },
  { href: "/dashboard/calendario", label: "Calendario", icon: "📅" },
  { href: "/dashboard/configuracion", label: "Configuración", icon: "⚙️" },
];

export default function DashboardNav({ hasProfile }: { hasProfile: boolean }) {
  const pathname = usePathname();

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
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 1.5rem" }}>
        <nav style={{ display: "flex", gap: "0.25rem", overflowX: "auto" }}>
          {TABS.map((tab) => {
            const isActive = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
            const isDisabled = !hasProfile && tab.href !== "/dashboard" && tab.href !== "/dashboard/configuracion";

            if (isDisabled) {
              return (
                <span
                  key={tab.href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.375rem",
                    padding: "0.75rem 1.125rem",
                    fontSize: "0.9375rem",
                    fontWeight: 500,
                    color: "var(--gray-300)",
                    cursor: "not-allowed",
                    borderBottom: "2px solid transparent",
                    whiteSpace: "nowrap",
                  }}
                >
                  {tab.icon} {tab.label}
                </span>
              );
            }

            return (
              <Link
                key={tab.href}
                href={tab.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.375rem",
                  padding: "0.75rem 1.125rem",
                  fontSize: "0.9375rem",
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? "var(--blue-600)" : "var(--gray-600)",
                  textDecoration: "none",
                  borderBottom: isActive ? "2px solid var(--blue-600)" : "2px solid transparent",
                  transition: "color 0.15s, border-color 0.15s",
                  whiteSpace: "nowrap",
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
