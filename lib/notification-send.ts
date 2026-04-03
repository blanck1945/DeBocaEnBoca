import { db } from "@/db";
import { userNotificationPreferences } from "@/db/schema";
import { eq } from "drizzle-orm";

/** Futuros envíos (digest, marketing) deben leer `emailOnDigest` / `emailMarketing` aquí o en jobs. */

/** Sin fila en DB = mismo default que el schema (true). */
export async function shouldSendEmailOnProfessionalReply(userId: string): Promise<boolean> {
  const [row] = await db
    .select({ emailOnProfessionalReply: userNotificationPreferences.emailOnProfessionalReply })
    .from(userNotificationPreferences)
    .where(eq(userNotificationPreferences.userId, userId))
    .limit(1);
  if (!row) return true;
  return row.emailOnProfessionalReply;
}
