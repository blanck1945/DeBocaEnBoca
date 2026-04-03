import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard-data";
import NotificationPreferencesForm from "@/app/components/NotificationPreferencesForm";

export const dynamic = "force-dynamic";

export default async function PreferenciasPage() {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");
  if (ctx.profile) redirect("/dashboard");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div>
        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.375rem",
            color: "var(--blue-950)",
            margin: "0 0 0.35rem 0",
          }}
        >
          Preferencias de notificación
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Elegí qué avisos querés recibir por email. Algunos envíos se activarán en próximas versiones.
        </p>
      </div>
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.5rem" }}>
        <NotificationPreferencesForm />
      </div>
    </div>
  );
}
