import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { oficioProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { computeEstadisticasData } from "@/lib/dashboard-estadisticas";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const [profile] = await db
    .select({
      id: oficioProfiles.id,
      status: oficioProfiles.status,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
    })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, session.user.id));

  if (!profile || profile.status !== "approved") {
    return NextResponse.json({
      available: false,
      message: "Las estadísticas estarán disponibles cuando tu perfil esté aprobado.",
    });
  }

  const data = await computeEstadisticasData(profile, session.user.id);

  return NextResponse.json({
    available: true,
    profile: {
      avgRating: profile.avgRating,
      reviewCount: profile.reviewCount,
    },
    ...data,
  });
}
