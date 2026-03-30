import { notFound } from "next/navigation";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, user } from "@/db/schema";
import { eq } from "drizzle-orm";
import ResenaForm from "./ResenaForm";

export default async function ResenaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profileId = parseInt(id);

  const [profile] = await db
    .select({
      id: oficioProfiles.id,
      userName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      status: oficioProfiles.status,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .where(eq(oficioProfiles.id, profileId));

  if (!profile || profile.status !== "approved") notFound();

  return (
    <ResenaForm
      oficioProfileId={profile.id}
      userName={profile.userName ?? "Profesional"}
      categoryName={profile.categoryName ?? ""}
      categoryIcon={profile.categoryIcon ?? "🛠️"}
    />
  );
}
