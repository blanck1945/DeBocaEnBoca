import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard-data";

export type DashboardViewerRole = "user" | "oficio" | "admin";

export function viewerRoleFromSession(user: { role?: string | null }): DashboardViewerRole {
  const r = user.role;
  if (r === "user" || r === "oficio" || r === "admin") return r;
  return "oficio";
}

/** Solo páginas del panel de profesional (oficio con perfil o sin él); vecinos van al inicio del dashboard. */
export async function assertProfessionalDashboardOrRedirect() {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");
  if (viewerRoleFromSession(ctx.session.user) === "user") redirect("/dashboard");
  return ctx;
}
