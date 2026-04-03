/**
 * Enriquece la cuenta de prueba de seed-worker (Carlos Méndez):
 * - hasta 5 reseñas en total
 * - 3 posts de foro con mención explícita (nombre en el cuerpo + mentionedProfileId)
 *
 * Orden sugerido: `npm run db:seed` → `npm run db:seed-worker` → `npm run db:seed-worker-rich`
 */
import "./load-env";
import { db } from "./index";
import { oficioProfiles, reviews, forumPosts } from "./schema";
import { and, count, eq, sql } from "drizzle-orm";

const WORKER_USER_ID = "worker-test-001";
const CARLOS_NAME = "Carlos Méndez";

const EXTRA_REVIEWS = [
  {
    name: "Patricia Vega",
    rating: 5,
    comment: "Muy serio y claro con el presupuesto. Carlos Méndez dejó todo impecable después del arreglo.",
    jobDescription: "Reparación de pérdida en caño de desagüe",
    timeTaken: "1-2 horas",
  },
  {
    name: "Ricardo Pérez",
    rating: 4,
    comment: "Buen trabajo en general. Carlos Méndez explicó el problema antes de arrancar. Recomendable.",
    jobDescription: "Cambio de canilla en cocina",
    timeTaken: "Menos de 1 hora",
  },
] as const;

const FORUM_POSTS = [
  {
    title: "[seed-rich] Recomendación: plomero Carlos Méndez",
    body: `Vecinos, si buscan alguien de confianza en Palermo, llamé a Carlos Méndez por una pérdida y respondió en el día. Muy recomendable.`,
    authorName: "Vecino Palermo",
  },
  {
    title: "[seed-rich] Urgencia: gracias Carlos Méndez",
    body: `Tenía el baño inundado un domingo. Carlos Méndez me atendió igual. El nombre es Carlos Méndez por si buscan en el buscador.`,
    authorName: "María López",
  },
  {
    title: "[seed-rich] Consulta sobre instalación — Carlos Méndez",
    body: `¿Alguien contrató a Carlos Méndez para instalar termotanque? Quería saber si dejó bien las conexiones. Gracias.`,
    authorName: "Javier Núñez",
  },
] as const;

async function run() {
  const [profile] = await db
    .select({ id: oficioProfiles.id })
    .from(oficioProfiles)
    .where(eq(oficioProfiles.userId, WORKER_USER_ID));

  if (!profile) {
    console.error("No existe perfil de oficio para worker-test-001. Corré primero: npm run db:seed-worker");
    process.exit(1);
  }

  const profileId = profile.id;
  const now = new Date();

  const [{ n: reviewCount }] = await db
    .select({ n: count() })
    .from(reviews)
    .where(eq(reviews.oficioProfileId, profileId));

  const targetReviews = 5;
  if (reviewCount < targetReviews) {
    const need = targetReviews - reviewCount;
    console.log(`Reseñas actuales: ${reviewCount}. Insertando hasta ${need} reseñas extra...`);

    let inserted = 0;
    for (const r of EXTRA_REVIEWS) {
      if (inserted >= need) break;

      const [existing] = await db
        .select({ id: reviews.id })
        .from(reviews)
        .where(and(eq(reviews.oficioProfileId, profileId), eq(reviews.comment, r.comment)));

      if (existing) continue;

      await db.insert(reviews).values({
        oficioProfileId: profileId,
        authorId: null,
        guestName: r.name,
        rating: r.rating,
        comment: r.comment,
        jobDescription: r.jobDescription,
        timeTaken: r.timeTaken,
        createdAt: now,
      });
      inserted++;
    }

    if (inserted < need) {
      console.warn(`⚠️  Solo se podían insertar ${inserted} reseñas extra (revisá datos duplicados).`);
    } else {
      console.log(`✓ ${inserted} reseñas extra agregadas`);
    }
  } else {
    console.log(`✓ Ya hay ${reviewCount} reseñas (objetivo ${targetReviews}).`);
  }

  const [{ avgRating, total }] = await db
    .select({
      avgRating: sql<number>`coalesce(avg(${reviews.rating}), 0)`,
      total: count(),
    })
    .from(reviews)
    .where(eq(reviews.oficioProfileId, profileId));

  const rounded = Math.round(Number(avgRating) * 10) / 10;

  await db
    .update(oficioProfiles)
    .set({
      avgRating: rounded,
      reviewCount: total,
      updatedAt: now,
    })
    .where(eq(oficioProfiles.id, profileId));

  console.log(`✓ Perfil actualizado: avgRating=${rounded}, reviewCount=${total}`);

  const [{ n: mentionPosts }] = await db
    .select({ n: count() })
    .from(forumPosts)
    .where(eq(forumPosts.mentionedProfileId, profileId));

  const targetPosts = 3;
  if (mentionPosts < targetPosts) {
    const needPosts = targetPosts - mentionPosts;
    console.log(`Posts con mención al perfil: ${mentionPosts}. Creando hasta ${needPosts}...`);

    let created = 0;
    for (const fp of FORUM_POSTS) {
      if (created >= needPosts) break;

      const [dup] = await db
        .select({ id: forumPosts.id })
        .from(forumPosts)
        .where(and(eq(forumPosts.mentionedProfileId, profileId), eq(forumPosts.title, fp.title)));

      if (dup) continue;

      if (!fp.body.includes(CARLOS_NAME)) {
        throw new Error("Bug: el cuerpo del post debe incluir el nombre para la página Menciones.");
      }

      await db.insert(forumPosts).values({
        authorId: null,
        guestAuthorName: fp.authorName,
        title: fp.title,
        body: fp.body,
        commentCount: 0,
        mentionedProfileId: profileId,
        createdAt: now,
        updatedAt: now,
      });
      created++;
    }

    console.log(`✓ ${created} posts de foro creados (menciones con ${CARLOS_NAME} + mentionedProfileId)`);
  } else {
    console.log(`✓ Ya hay ${mentionPosts} posts con mentionedProfileId para este perfil.`);
  }

  console.log("\n✅ seed-worker-rich listo.");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
