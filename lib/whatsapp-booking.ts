import { db } from "@/db";
import { appointments, oficioProfiles } from "@/db/schema";
import { and, eq, gte } from "drizzle-orm";
import { phonesMatch } from "@/lib/phone-match";

export async function findApprovedProfileByIncomingPhone(fromDigits: string) {
  const profiles = await db
    .select({
      id: oficioProfiles.id,
      userId: oficioProfiles.userId,
      whatsapp: oficioProfiles.whatsapp,
    })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.status, "approved"));

  for (const p of profiles) {
    if (p.whatsapp && phonesMatch(fromDigits, p.whatsapp)) {
      return p;
    }
  }
  return null;
}

export async function createAppointmentFromWhatsApp(params: {
  professionalProfileId: number;
  clientPhone: string;
  clientName: string;
  date: string;
  time: string;
  title?: string;
  notes?: string | null;
}) {
  const [prof] = await db
    .select({ userId: oficioProfiles.userId })
    .from(oficioProfiles)
    .where(and(eq(oficioProfiles.id, params.professionalProfileId), eq(oficioProfiles.status, "approved")));

  if (!prof) return { ok: false as const, error: "Profesional no encontrado o no aprobado." };

  await db.insert(appointments).values({
    userId: prof.userId,
    title: params.title ?? `Turno — ${params.clientName}`,
    clientName: params.clientName,
    clientPhone: params.clientPhone,
    date: params.date,
    time: params.time,
    notes: params.notes ?? null,
    status: "scheduled",
    source: "whatsapp",
    createdAt: new Date(),
  });

  return { ok: true as const };
}

export async function listAppointmentsForProfessionalUser(userId: string) {
  const todayStr = new Date().toISOString().slice(0, 10);
  return db
    .select()
    .from(appointments)
    .where(and(eq(appointments.userId, userId), gte(appointments.date, todayStr)))
    .orderBy(appointments.date, appointments.time);
}
