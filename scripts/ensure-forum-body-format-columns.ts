/**
 * Añade `body_format` a forum_posts y forum_comments si falta (DBs creadas antes del cambio).
 * Idempotente: ignora error "duplicate column".
 *
 * Uso: npm run db:ensure-forum-format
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

const statements = [
  "ALTER TABLE forum_posts ADD COLUMN body_format text DEFAULT 'plain' NOT NULL",
  "ALTER TABLE forum_comments ADD COLUMN body_format text DEFAULT 'plain' NOT NULL",
];

async function main() {
  for (const sql of statements) {
    try {
      await client.execute(sql);
      console.log("OK:", sql.slice(0, 60) + "…");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/duplicate column|already exists/i.test(msg)) {
        console.log("Ya existe, omitido:", sql.slice(0, 50) + "…");
        continue;
      }
      throw e;
    }
  }
  console.log("\nColumnas body_format listas.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
