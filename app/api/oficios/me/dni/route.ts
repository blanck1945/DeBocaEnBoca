import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { db } from "@/db";
import { oficioProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { extensionForMime, isR2DniConfigured, uploadDniToR2 } from "@/lib/r2-dni";
import {
  checkRateLimit,
  DNI_UPLOAD_LIMIT,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

const MAX_BYTES = 8 * 1024 * 1024;

/** Sube frente y dorso del DNI a R2 y guarda referencias en `oficio_profiles.dni` (JSON). */
export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(`dni-upload:${ip}:${userId}`, DNI_UPLOAD_LIMIT.max, DNI_UPLOAD_LIMIT.windowMs);
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  if (!isR2DniConfigured()) {
    return NextResponse.json(
      { error: "Almacenamiento de DNI no configurado en el servidor (R2)." },
      { status: 503 },
    );
  }

  const [profile] = await db
    .select({ id: oficioProfiles.id })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, userId))
    .limit(1);

  if (!profile) {
    return NextResponse.json({ error: "No tenés un perfil de oficio. Registrá el oficio primero." }, { status: 400 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Cuerpo inválido (se espera multipart/form-data)" }, { status: 400 });
  }

  const frente = form.get("frente");
  const dorso = form.get("dorso");
  if (!(frente instanceof File) || !(dorso instanceof File)) {
    return NextResponse.json({ error: "Enviá los campos «frente» y «dorso» como archivos." }, { status: 400 });
  }

  async function readSide(file: File, label: string) {
    if (file.size > MAX_BYTES) {
      throw new Error(`${label}: el archivo supera ${MAX_BYTES / 1024 / 1024} MB`);
    }
    const type = file.type || "application/octet-stream";
    const ext = extensionForMime(type);
    if (!ext) {
      throw new Error(`${label}: tipo ${type} no permitido (usá JPEG, PNG o WebP)`);
    }
    const buf = new Uint8Array(await file.arrayBuffer());
    return { buf, ext, type };
  }

  let frenteData: { buf: Uint8Array; ext: string; type: string };
  let dorsoData: { buf: Uint8Array; ext: string; type: string };
  try {
    frenteData = await readSide(frente, "Frente");
    dorsoData = await readSide(dorso, "Dorso");
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Archivo inválido";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const uidShort = randomUUID();
  const base = `dni/${userId}/${profile.id}`;
  const keyFrente = `${base}/frente-${uidShort}.${frenteData.ext}`;
  const keyDorso = `${base}/dorso-${uidShort}.${dorsoData.ext}`;

  try {
    await uploadDniToR2(keyFrente, frenteData.buf, frenteData.type);
    await uploadDniToR2(keyDorso, dorsoData.buf, dorsoData.type);
  } catch (e) {
    console.error("[dni-upload]", e);
    return NextResponse.json({ error: "No se pudo guardar en almacenamiento. Probá más tarde." }, { status: 502 });
  }

  const payload = {
    v: 1 as const,
    r2: { frente: keyFrente, dorso: keyDorso },
    uploadedAt: new Date().toISOString(),
  };

  await db
    .update(oficioProfiles)
    .set({ dni: JSON.stringify(payload), updatedAt: new Date() })
    .where(eq(oficioProfiles.id, profile.id));

  return NextResponse.json({ ok: true, profileId: profile.id });
}
