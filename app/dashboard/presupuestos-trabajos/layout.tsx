import { redirect } from "next/navigation";
import { assertProfessionalDashboardOrRedirect } from "@/lib/dashboard-roles";
import { isJobDocumentsEnabled } from "@/lib/feature-flags";

export default async function PresupuestosTrabajosLayout({ children }: { children: React.ReactNode }) {
  await assertProfessionalDashboardOrRedirect();
  if (!isJobDocumentsEnabled()) redirect("/dashboard");
  return <>{children}</>;
}
