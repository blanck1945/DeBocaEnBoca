/**
 * Alinea tablas SQLite/LibSQL con `db/schema.ts` cuando `drizzle-kit push` falla al
 * introspectar (p. ej. "no such column: guest_author_name").
 *
 * Uso: npm run db:align-schema
 */
import "../db/load-env";
import { createClient } from "@libsql/client";
import path from "node:path";
import { pathToFileURL } from "node:url";

function normalizeDatabaseUrl(raw: string): string {
  const u = raw.trim();
  if (u.startsWith("file:") || u.startsWith("libsql:") || u.startsWith("https:") || u.startsWith("http:")) {
    return u;
  }
  return pathToFileURL(path.resolve(process.cwd(), u)).href;
}

const url = normalizeDatabaseUrl(process.env.TURSO_DATABASE_URL ?? "file:jojolan.db");

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

type TableInfoRow = { cid: number; name: string; type: string; notnull: number; dflt_value: unknown; pk: number };

async function tableInfo(table: string): Promise<TableInfoRow[]> {
  const r = await client.execute({ sql: `PRAGMA table_info(${table})` });
  return r.rows as unknown as TableInfoRow[];
}

async function addColumnIfMissing(table: string, column: string, ddlSuffix: string) {
  const cols = await tableInfo(table);
  if (cols.length === 0) return;
  if (cols.some((c) => c.name === column)) {
    console.log(`  [ok] ${table}.${column}`);
    return;
  }
  const sql = `ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${ddlSuffix}`;
  await client.execute(sql);
  console.log(`  [+] ${sql}`);
}

/** Equivalente a 0001_forum_comments_guest: author_id opcional + guest_author_name. */
async function rebuildForumCommentsIfAuthorIdNotNull() {
  const cols = await tableInfo("forum_comments");
  if (cols.length === 0) return;

  const authorId = cols.find((c) => c.name === "author_id");
  if (!authorId || authorId.notnull !== 1) {
    console.log("  [ok] forum_comments.author_id ya es opcional");
    return;
  }

  console.log("  Recreando forum_comments (author_id pasó a opcional + guest)…");

  await client.execute("PRAGMA foreign_keys=OFF");

  await client.execute(`
    CREATE TABLE \`__new_forum_comments\` (
      \`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      \`post_id\` integer NOT NULL,
      \`author_id\` text,
      \`guest_author_name\` text,
      \`body\` text NOT NULL,
      \`created_at\` integer NOT NULL,
      FOREIGN KEY (\`post_id\`) REFERENCES \`forum_posts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
      FOREIGN KEY (\`author_id\`) REFERENCES \`user\`(\`id\`) ON UPDATE no action ON DELETE cascade
    )
  `);

  const hasGuest = cols.some((c) => c.name === "guest_author_name");
  const guestExpr = hasGuest ? `"guest_author_name"` : "NULL";

  await client.execute(`
    INSERT INTO \`__new_forum_comments\`("id", "post_id", "author_id", "guest_author_name", "body", "created_at")
    SELECT "id", "post_id", "author_id", ${guestExpr}, "body", "created_at" FROM \`forum_comments\`
  `);

  await client.execute("DROP TABLE `forum_comments`");
  await client.execute("ALTER TABLE `__new_forum_comments` RENAME TO `forum_comments`");

  await client.execute("PRAGMA foreign_keys=ON");

  console.log("  [+] forum_comments recreada");
}

async function ensureForumPostLikesTable() {
  const r = await client.execute({
    sql: "SELECT name FROM sqlite_master WHERE type='table' AND name='forum_post_likes'",
  });
  if (r.rows.length > 0) {
    console.log("  [ok] forum_post_likes");
    return;
  }
  console.log("  Creando forum_post_likes…");
  await client.execute(`
    CREATE TABLE \`forum_post_likes\` (
      \`post_id\` integer NOT NULL,
      \`user_id\` text NOT NULL,
      \`created_at\` integer NOT NULL,
      FOREIGN KEY (\`post_id\`) REFERENCES \`forum_posts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
      FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON UPDATE no action ON DELETE cascade
    )
  `);
  await client.execute(
    "CREATE UNIQUE INDEX `forum_post_likes_post_user_unique` ON `forum_post_likes` (`post_id`,`user_id`)",
  );
  await client.execute("CREATE INDEX `forum_post_likes_user_idx` ON `forum_post_likes` (`user_id`)");
  console.log("  [+] forum_post_likes");
}

async function ensureForumPostFavoritesTable() {
  const r = await client.execute({
    sql: "SELECT name FROM sqlite_master WHERE type='table' AND name='forum_post_favorites'",
  });
  if (r.rows.length > 0) {
    console.log("  [ok] forum_post_favorites");
    return;
  }
  console.log("  Creando forum_post_favorites…");
  await client.execute(`
    CREATE TABLE \`forum_post_favorites\` (
      \`post_id\` integer NOT NULL,
      \`user_id\` text NOT NULL,
      \`created_at\` integer NOT NULL,
      FOREIGN KEY (\`post_id\`) REFERENCES \`forum_posts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
      FOREIGN KEY (\`user_id\`) REFERENCES \`user\`(\`id\`) ON UPDATE no action ON DELETE cascade
    )
  `);
  await client.execute(
    "CREATE UNIQUE INDEX `forum_post_favorites_post_user_unique` ON `forum_post_favorites` (`post_id`,`user_id`)",
  );
  await client.execute("CREATE INDEX `forum_post_favorites_user_idx` ON `forum_post_favorites` (`user_id`)");
  console.log("  [+] forum_post_favorites");
}

async function main() {
  console.log("Alineando esquema (columnas faltantes)…\n");

  await addColumnIfMissing("forum_posts", "guest_author_name", "text");
  await addColumnIfMissing("forum_posts", "body_format", "text DEFAULT 'plain' NOT NULL");
  await addColumnIfMissing("forum_posts", "like_count", "integer DEFAULT 0 NOT NULL");
  await ensureForumPostLikesTable();
  await ensureForumPostFavoritesTable();

  await rebuildForumCommentsIfAuthorIdNotNull();
  await addColumnIfMissing("forum_comments", "guest_author_name", "text");
  await addColumnIfMissing("forum_comments", "body_format", "text DEFAULT 'plain' NOT NULL");

  await addColumnIfMissing("appointments", "client_phone", "text");
  await addColumnIfMissing("appointments", "source", "text DEFAULT 'dashboard' NOT NULL");

  await addColumnIfMissing("oficio_profiles", "contact_link_clicks", "integer DEFAULT 0 NOT NULL");

  console.log("\nListo. Probá: npx drizzle-kit push");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
