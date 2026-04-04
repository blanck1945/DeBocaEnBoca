/**
 * Migra posts y comentarios del foro: marca `body_format = html` y convierte texto plano a HTML mínimo.
 * Idempotente: filas con `body_format = html` se omiten.
 *
 * Uso: `npm run db:migrate-forum-format` (requiere `TURSO_DATABASE_URL` o SQLite local como el resto de scripts).
 */
import "../db/load-env";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { forumComments, forumPosts } from "../db/schema";
import { isProbablyForumHtml, plainTextToForumHtml } from "../lib/forum-html";

async function main() {
  const posts = await db.select().from(forumPosts);
  let postsUpdated = 0;
  for (const p of posts) {
    if (p.bodyFormat === "html") continue;
    if (isProbablyForumHtml(p.body)) {
      await db.update(forumPosts).set({ bodyFormat: "html" }).where(eq(forumPosts.id, p.id));
    } else {
      await db
        .update(forumPosts)
        .set({ body: plainTextToForumHtml(p.body), bodyFormat: "html" })
        .where(eq(forumPosts.id, p.id));
    }
    postsUpdated++;
  }

  const comments = await db.select().from(forumComments);
  let commentsUpdated = 0;
  for (const c of comments) {
    if (c.bodyFormat === "html") continue;
    if (isProbablyForumHtml(c.body)) {
      await db.update(forumComments).set({ bodyFormat: "html" }).where(eq(forumComments.id, c.id));
    } else {
      await db
        .update(forumComments)
        .set({ body: plainTextToForumHtml(c.body), bodyFormat: "html" })
        .where(eq(forumComments.id, c.id));
    }
    commentsUpdated++;
  }

  console.log(
    `Listo: ${postsUpdated} post(s) y ${commentsUpdated} comentario(s) procesados (omitidos si ya eran html).`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
