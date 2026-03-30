"use client";

import { usePathname } from "next/navigation";

const TITLES: Record<string, string> = {
  "/dashboard": "Mi panel",
  "/dashboard/resenas": "Reseñas",
  "/dashboard/menciones": "Menciones",
  "/dashboard/calendario": "Calendario",
  "/dashboard/configuracion": "Configuración",
};

export default function NavDashboardTitle() {
  const pathname = usePathname();
  if (!pathname.startsWith("/dashboard")) return null;
  const title = TITLES[pathname] ?? "Mi panel";
  return (
    <>
      <span style={{ width: 1, height: 20, background: "var(--gray-200)", flexShrink: 0 }} />
      <span
        style={{
          fontFamily: "'Fraunces', Georgia, serif",
          fontWeight: 700,
          fontSize: "1rem",
          color: "var(--blue-950)",
          whiteSpace: "nowrap",
        }}
      >
        {title}
      </span>
    </>
  );
}
