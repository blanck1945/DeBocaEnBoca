import { notFound } from "next/navigation";
import { isProAdvertisingPaymentsEnabled } from "@/lib/feature-flags";
import VisibilidadForm from "./VisibilidadForm";

export default function VisibilidadPage() {
  if (!isProAdvertisingPaymentsEnabled()) notFound();
  return <VisibilidadForm />;
}
