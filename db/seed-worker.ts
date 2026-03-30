/**
 * seed-worker.ts
 * Crea un profesional de prueba listo para usar.
 * Correr: npm run db:seed-worker
 */
import "dotenv/config";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { user, account, oficioProfiles, reviews } from "./schema";

const sqlite = new Database(process.env.DB_PATH ?? "jojolan.db");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite);

const USER_ID = "worker-test-001";
const EMAIL = "carlos@bocaaboca.com";
const PASSWORD = "12345678";

async function run() {
  // hash de la contraseña con better-auth
  const { hashPassword } = await import("better-auth/crypto");
  const hashedPassword = await hashPassword(PASSWORD);

  const now = new Date();

  // 1. Usuario
  await db.insert(user).values({
    id: USER_ID,
    name: "Carlos Méndez",
    email: EMAIL,
    emailVerified: true,
    image: null,
    role: "oficio",
    createdAt: now,
    updatedAt: now,
  }).onConflictDoNothing();

  // 2. Cuenta con contraseña hasheada
  await db.insert(account).values({
    id: "account-test-001",
    accountId: USER_ID,
    providerId: "credential",
    userId: USER_ID,
    password: hashedPassword,
    createdAt: now,
    updatedAt: now,
  }).onConflictDoNothing();

  console.log("✓ Usuario creado");

  // 3. Perfil de oficio aprobado (categoryId 1 = Plomería, neighborhoodId 22 = Palermo)
  const [profile] = await db.insert(oficioProfiles).values({
    userId: USER_ID,
    categoryId: 1,
    neighborhoodId: 22,
    bio: "Plomero matriculado con más de 12 años de experiencia en CABA. Especializado en destapes, instalaciones sanitarias completas y reparaciones urgentes. Garantía escrita en todos los trabajos.",
    phone: "011 4567-8901",
    whatsapp: "+54 9 11 2345-6789",
    instagram: "@carlos.plomero",
    yearsExperience: 12,
    status: "approved",
    avgRating: 4.7,
    reviewCount: 3,
    createdAt: now,
    updatedAt: now,
  }).onConflictDoNothing().returning();

  if (!profile) {
    console.log("⚠️  El perfil ya existía, saltando reseñas.");
    console.log("\n✅ Credenciales:");
    console.log(`   Email:      ${EMAIL}`);
    console.log(`   Contraseña: ${PASSWORD}`);
    return;
  }

  console.log(`✓ Perfil aprobado (id: ${profile.id})`);

  // 4. Revisores y reseñas
  const reviewsData = [
    { id: "rev-001", name: "Ana Rodríguez",  email: "ana@prueba.com",    rating: 5, comment: "Excelente trabajo, llegó puntual y resolvió el problema en menos de una hora. Muy recomendable." },
    { id: "rev-002", name: "Martín Suárez",  email: "martin@prueba.com", rating: 4, comment: "Buen trabajo, prolijo y rápido. El precio fue razonable para la urgencia." },
    { id: "rev-003", name: "Laura Gómez",    email: "laura@prueba.com",  rating: 5, comment: "Destapó una cañería muy complicada. Muy profesional y dejó todo limpio." },
  ];

  for (const r of reviewsData) {
    await db.insert(user).values({
      id: r.id, name: r.name, email: r.email,
      emailVerified: true, image: null, role: "user",
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();

    await db.insert(reviews).values({
      oficioProfileId: profile.id,
      authorId: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: now,
    });
  }

  console.log("✓ 3 reseñas agregadas");
  console.log("\n✅ Credenciales:");
  console.log(`   Email:      ${EMAIL}`);
  console.log(`   Contraseña: ${PASSWORD}`);
}

run().catch(console.error);
