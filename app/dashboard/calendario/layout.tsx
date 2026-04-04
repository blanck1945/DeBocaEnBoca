import { assertProfessionalDashboardOrRedirect } from "@/lib/dashboard-roles";

export default async function CalendarioLayout({ children }: { children: React.ReactNode }) {
  await assertProfessionalDashboardOrRedirect();
  return <>{children}</>;
}
