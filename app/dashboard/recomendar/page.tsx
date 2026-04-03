import { redirect } from "next/navigation";
import { asc } from "drizzle-orm";
import { getDashboardContext } from "@/lib/dashboard-data";
import { db } from "@/db";
import { oficioCategories, neighborhoods } from "@/db/schema";
import CommunityRecommendForm from "@/app/components/CommunityRecommendForm";

export const dynamic = "force-dynamic";

export default async function RecomendarPage() {
  const ctx = await getDashboardContext();
  if (!ctx) redirect("/login");
  if (ctx.profile) redirect("/dashboard");

  const [categories, neighborhoodRows] = await Promise.all([
    db
      .select({ id: oficioCategories.id, name: oficioCategories.name, icon: oficioCategories.icon })
      .from(oficioCategories)
      .orderBy(asc(oficioCategories.name)),
    db
      .select({ id: neighborhoods.id, name: neighborhoods.name, slug: neighborhoods.slug })
      .from(neighborhoods)
      .orderBy(asc(neighborhoods.name)),
  ]);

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
          Recomendar un profesional
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)", margin: 0 }}>
          Ayudá a que más vecinos conozcan oficios de confianza. Máximo 5 recomendaciones por día.
        </p>
      </div>
      <div style={{ background: "#fff", border: "1.5px solid var(--gray-200)", borderRadius: 14, padding: "1.5rem" }}>
        <CommunityRecommendForm categories={categories} neighborhoods={neighborhoodRows} />
      </div>
    </div>
  );
}
