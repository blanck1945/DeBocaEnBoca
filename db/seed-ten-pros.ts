/**
 * Crea 10 profesionales (1 perfil c/u), entre 2 y 5 reseñas y 2 y 5 menciones en foro por perfil,
 * y un usuario admin para pruebas.
 * Correr: npm run db:seed-ten
 *
 * Requiere categorías y barrios (npm run db:seed).
 * Contraseña común: bocaaboca123 (igual que seed-demo).
 */
import "./load-env";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { user, account, oficioProfiles, reviews, forumPosts, oficioCategories, neighborhoods } from "./schema";

async function getCatId(slug: string): Promise<number> {
  const [row] = await db.select({ id: oficioCategories.id }).from(oficioCategories).where(eq(oficioCategories.slug, slug));
  if (!row) throw new Error(`Categoría no encontrada: ${slug}. Corré npm run db:seed primero.`);
  return row.id;
}

async function getNbId(slug: string): Promise<number> {
  const [row] = await db.select({ id: neighborhoods.id }).from(neighborhoods).where(eq(neighborhoods.slug, slug));
  if (!row) throw new Error(`Barrio no encontrado: ${slug}. Corré npm run db:seed primero.`);
  return row.id;
}

const PASSWORD = "bocaaboca123";

const GUEST_VECINO_NAMES = Array.from({ length: 16 }, (_, i) => `Vecino Test ${i + 1}`);

function demoWorkAddress(localidad: string, provincia: "caba" | "pba", salt: number): string {
  const n = 1200 + (Math.abs(salt) % 8900);
  if (provincia === "pba") {
    return `Calle ${salt % 220} ${n}, ${localidad}, Provincia de Buenos Aires`;
  }
  return `Av. Corrientes ${n}, ${localidad}, CABA`;
}

/** Entre 2 y 5 reseñas por profesional (10 valores). */
const REVIEW_COUNTS = [2, 4, 3, 5, 2, 3, 5, 4, 3, 2] as const;

/** Entre 2 y 5 posts del foro que mencionan cada perfil (10 valores). */
const MENTION_COUNTS = [3, 2, 5, 4, 2, 4, 3, 5, 2, 3] as const;

type ProfRow = {
  id: string;
  name: string;
  email: string;
  catSlug: string;
  nbSlug: string;
  bio: string;
  phone: string;
  whatsapp: string;
  yearsExperience: number;
  localidad: string;
};

const PROFESSIONALS: ProfRow[] = [
  {
    id: "test-ten-p01",
    name: "Carlos Testini",
    email: "carlos.testini@bocaaboca.test",
    catSlug: "plomeria",
    nbSlug: "palermo",
    bio: "Plomero de prueba — destapes, instalaciones y pérdidas. Zona norte CABA.",
    phone: "011 4000-1001",
    whatsapp: "+5491100010001",
    yearsExperience: 12,
    localidad: "Palermo",
  },
  {
    id: "test-ten-p02",
    name: "Marina Voltio",
    email: "marina.voltio@bocaaboca.test",
    catSlug: "electricidad",
    nbSlug: "belgrano",
    bio: "Electricista matriculada — tableros, iluminación y urgencias.",
    phone: "011 4000-1002",
    whatsapp: "+5491100010002",
    yearsExperience: 9,
    localidad: "Belgrano",
  },
  {
    id: "test-ten-p03",
    name: "Gustavo Gaspar",
    email: "gustavo.gaspar@bocaaboca.test",
    catSlug: "gasista",
    nbSlug: "recoleta",
    bio: "Gasista matriculado — instalaciones, calefones y detección de pérdidas.",
    phone: "011 4000-1003",
    whatsapp: "+5491100010003",
    yearsExperience: 14,
    localidad: "Recoleta",
  },
  {
    id: "test-ten-p04",
    name: "Paula Pincel",
    email: "paula.pincel@bocaaboca.test",
    catSlug: "pintura",
    nbSlug: "almagro",
    bio: "Pintura interior y exterior, enduído fino y trabajos en altura.",
    phone: "011 4000-1004",
    whatsapp: "+5491100010004",
    yearsExperience: 7,
    localidad: "Almagro",
  },
  {
    id: "test-ten-p05",
    name: "Roberto Madera",
    email: "roberto.madera@bocaaboca.test",
    catSlug: "carpinteria",
    nbSlug: "boedo",
    bio: "Carpintero — muebles a medida, placares y reparaciones.",
    phone: "011 4000-1005",
    whatsapp: "+5491100010005",
    yearsExperience: 11,
    localidad: "Boedo",
  },
  {
    id: "test-ten-p06",
    name: "Silvia Limpio",
    email: "silvia.limpio@bocaaboca.test",
    catSlug: "personal-domestico",
    nbSlug: "caballito",
    bio: "Limpieza profunda y mantenimiento semanal. Referencias disponibles.",
    phone: "011 4000-1006",
    whatsapp: "+5491100010006",
    yearsExperience: 5,
    localidad: "Caballito",
  },
  {
    id: "test-ten-p07",
    name: "Nelson Alba",
    email: "nelson.alba@bocaaboca.test",
    catSlug: "albanileria",
    nbSlug: "villa-crespo",
    bio: "Albañilería general — revoques, contrapisos y refacciones.",
    phone: "011 4000-1007",
    whatsapp: "+5491100010007",
    yearsExperience: 18,
    localidad: "Villa Crespo",
  },
  {
    id: "test-ten-p08",
    name: "Verde Jimena",
    email: "verde.jimena@bocaaboca.test",
    catSlug: "jardineria",
    nbSlug: "nunez",
    bio: "Diseño y mantenimiento de balcones, terrazas y jardines.",
    phone: "011 4000-1008",
    whatsapp: "+5491100010008",
    yearsExperience: 4,
    localidad: "Núñez",
  },
  {
    id: "test-ten-p09",
    name: "Fabián Llave",
    email: "fabian.llave@bocaaboca.test",
    catSlug: "cerrajeria",
    nbSlug: "san-telmo",
    bio: "Cerrajería — aperturas, cambio de cerraduras y seguridad.",
    phone: "011 4000-1009",
    whatsapp: "+5491100010009",
    yearsExperience: 16,
    localidad: "San Telmo",
  },
  {
    id: "test-ten-p10",
    name: "Mudanzas Test SRL",
    email: "mudanzas.test@bocaaboca.test",
    catSlug: "mudanzas",
    nbSlug: "flores",
    bio: "Mudanzas locales en CABA — embalaje y traslado cuidado.",
    phone: "011 4000-1010",
    whatsapp: "+5491100010010",
    yearsExperience: 6,
    localidad: "Flores",
  },
];

const ADMIN = {
  id: "test-ten-admin",
  name: "Admin Pruebas",
  email: "admin.test@bocaaboca.test",
};

function reviewCommentTemplate(profName: string, k: number): string {
  const lines = [
    `Muy conforme con el trabajo de ${profName}. Recomiendo.`,
    `Contraté a ${profName} por recomendación del edificio. Puntual y prolijo.`,
    `Buena experiencia con ${profName}. Volvería a llamar.`,
    `El trabajo quedó bien; ${profName} explicó todo antes de empezar.`,
    `Precio acorde y buena comunicación con ${profName}.`,
  ];
  return lines[k % lines.length];
}

function forumTitle(profName: string, k: number): string {
  return [`¿Alguien conoce a ${profName}?`, `Recomendación: ${profName}`, `Experiencia con ${profName}`, `Busco referencias de ${profName}`, `Opiniones sobre ${profName}`][k % 5];
}

function forumBody(profName: string, k: number): string {
  return `Post de prueba (${k + 1}) sobre ${profName}. ¿Alguien más lo contrató? Dejo mi experiencia positiva y el contacto por acá para quien busque en la zona.`;
}

async function run() {
  const { hashPassword } = await import("better-auth/crypto");
  const now = new Date();
  const hashedPassword = await hashPassword(PASSWORD);

  console.log("Creando usuario admin de prueba...");
  await db
    .insert(user)
    .values({
      id: ADMIN.id,
      name: ADMIN.name,
      email: ADMIN.email,
      emailVerified: true,
      image: null,
      role: "admin",
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
  await db
    .insert(account)
    .values({
      id: `account-${ADMIN.id}`,
      accountId: ADMIN.id,
      providerId: "credential",
      userId: ADMIN.id,
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
  console.log(`✓ Admin: ${ADMIN.email} (rol admin)`);

  let profileCount = 0;
  let reviewCount = 0;
  let mentionCount = 0;

  for (let i = 0; i < PROFESSIONALS.length; i++) {
    const prof = PROFESSIONALS[i];
    const nReviews = REVIEW_COUNTS[i];
    const nMentions = MENTION_COUNTS[i];

    await db
      .insert(user)
      .values({
        id: prof.id,
        name: prof.name,
        email: prof.email,
        emailVerified: true,
        image: null,
        role: "oficio",
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();

    await db
      .insert(account)
      .values({
        id: `account-${prof.id}`,
        accountId: prof.id,
        providerId: "credential",
        userId: prof.id,
        password: hashedPassword,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();

    const [existingProfile] = await db.select({ id: oficioProfiles.id }).from(oficioProfiles).where(eq(oficioProfiles.userId, prof.id)).limit(1);
    if (existingProfile) {
      process.stdout.write(`  (omitido, ya existe perfil) ${prof.name}\n`);
      continue;
    }

    const catId = await getCatId(prof.catSlug);
    const nbId = await getNbId(prof.nbSlug);

    const ratings = Array.from({ length: nReviews }, (_, k) => 4 + (k % 2));
    const totalRating = ratings.reduce((a, b) => a + b, 0);
    const avgRating = totalRating / nReviews;

    const [profile] = await db
      .insert(oficioProfiles)
      .values({
        userId: prof.id,
        categoryId: catId,
        neighborhoodId: nbId,
        address: demoWorkAddress(prof.localidad, "caba", profileCount * 100 + i),
        bio: prof.bio,
        phone: prof.phone,
        whatsapp: prof.whatsapp,
        instagram: null,
        yearsExperience: prof.yearsExperience,
        localidad: prof.localidad,
        provincia: "caba",
        status: "approved",
        avgRating: Math.round(avgRating * 10) / 10,
        reviewCount: nReviews,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!profile) continue;
    profileCount++;

    for (let k = 0; k < nReviews; k++) {
      const guestName = GUEST_VECINO_NAMES[(i * 3 + k) % GUEST_VECINO_NAMES.length]!;
      const rating = ratings[k];
      await db.insert(reviews).values({
        oficioProfileId: profile.id,
        authorId: null,
        guestName,
        rating,
        comment: reviewCommentTemplate(prof.name, k),
        jobDescription: `Trabajo de prueba ${k + 1} — ${prof.localidad}`,
        timeTaken: "1-2 horas",
        photos: null,
        scorePuntualidad: rating,
        scoreCalidad: rating,
        scoreLimpieza: rating,
        createdAt: new Date(now.getTime() - (k + 1) * 86400000),
      });
      reviewCount++;
    }

    for (let m = 0; m < nMentions; m++) {
      const guestAuthorName = GUEST_VECINO_NAMES[(i + m * 2) % GUEST_VECINO_NAMES.length]!;
      const daysAgo = 1 + i + m * 2;
      const postDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      await db.insert(forumPosts).values({
        authorId: null,
        guestAuthorName,
        title: forumTitle(prof.name, m),
        body: forumBody(prof.name, m),
        mentionedProfileId: profile.id,
        commentCount: 0,
        createdAt: postDate,
        updatedAt: postDate,
      });
      mentionCount++;
    }

    process.stdout.write(`  ✓ ${prof.name} (${nReviews} reseñas, ${nMentions} menciones)\n`);
  }

  console.log("\n✅ Seed test-ten listo:");
  console.log(`   ${profileCount} perfiles de oficio`);
  console.log(`   ${reviewCount} reseñas`);
  console.log(`   ${mentionCount} posts del foro con mención`);
  console.log(`   Admin: ${ADMIN.email} / ${PASSWORD}`);
  console.log(`   Profesionales: misma contraseña ${PASSWORD}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
