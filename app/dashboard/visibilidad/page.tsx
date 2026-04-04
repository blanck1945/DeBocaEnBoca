import { notFound } from "next/navigation";
import { assertProfessionalDashboardOrRedirect } from "@/lib/dashboard-roles";
import { isProAdvertisingPaymentsEnabled } from "@/lib/feature-flags";
import VisibilidadForm from "./VisibilidadForm";

export default async function VisibilidadPage() {
  await assertProfessionalDashboardOrRedirect();
  if (!isProAdvertisingPaymentsEnabled()) notFound();
  return <VisibilidadForm />;
}
