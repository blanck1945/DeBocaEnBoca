import { cache } from "react";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";

export type AdminUserRow = {
  id: string;
  role: "user" | "oficio" | "admin";
  email: string;
  name: string;
};

/**
 * Sesión + usuario solo si el rol en base de datos es `admin` (fuente de verdad).
 * Para dar acceso a una cuenta: en SQLite, `UPDATE user SET role = 'admin' WHERE email = '...';`
 */
export const getAdminContext = cache(async (): Promise<{ session: NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>; adminUser: AdminUserRow } | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const [row] = await db
    .select({
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    })
    .from(user)
    .where(eq(user.id, session.user.id));

  if (!row || row.role !== "admin") return null;

  return { session, adminUser: row };
});

/** Para route handlers: sesión válida y rol admin en DB. */
export async function requireAdminApi(): Promise<
  { ok: true; adminUser: AdminUserRow } | { ok: false; response: NextResponse }
> {
  const h = await headers();
  const session = await auth.api.getSession({ headers: h });
  if (!session) {
    return { ok: false, response: NextResponse.json({ error: "No autorizado" }, { status: 401 }) };
  }

  const [row] = await db
    .select({
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    })
    .from(user)
    .where(eq(user.id, session.user.id));

  if (!row || row.role !== "admin") {
    return { ok: false, response: NextResponse.json({ error: "Prohibido" }, { status: 403 }) };
  }

  return { ok: true, adminUser: row };
}
