import { redirect } from "next/navigation";
import { getDashboardContext } from "@/lib/dashboard-data";
import { isProAdvertisingPaymentsEnabled } from "@/lib/feature-flags";
import DashboardNav from "./DashboardNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");

  const hasProfile = !!ctx.profile;
  const showVisibilidad = hasProfile && isProAdvertisingPaymentsEnabled();

  return (
    <div style={{ minHeight: "80vh", background: "var(--gray-50)" }}>
      <DashboardNav hasProfile={hasProfile} showVisibilidad={showVisibilidad} />
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "2rem 1.5rem" }}>
        {children}
      </div>
    </div>
  );
}
