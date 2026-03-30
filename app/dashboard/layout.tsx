import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { oficioProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import DashboardNav from "./DashboardNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const [profile] = await db
    .select({ id: oficioProfiles.id, status: oficioProfiles.status })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, session.user.id));

  const hasProfile = !!profile;

  return (
    <div style={{ minHeight: "80vh", background: "var(--gray-50)" }}>
      <DashboardNav hasProfile={hasProfile} />
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "2rem 1.5rem" }}>
        {children}
      </div>
    </div>
  );
}
