import path from "node:path";
import { pathToFileURL } from "node:url";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

/** URL lista para `@libsql/client`: remota o `file:` (local SQLite, mismo stack que Turso). */
function normalizeDatabaseUrl(raw: string): string {
  const u = raw.trim();
  if (
    u.startsWith("file:") ||
    u.startsWith("libsql:") ||
    u.startsWith("https:") ||
    u.startsWith("http:")
  ) {
    return u;
  }
  return pathToFileURL(path.resolve(process.cwd(), u)).href;
}

const url = normalizeDatabaseUrl(
  process.env.TURSO_DATABASE_URL ?? "file:jojolan.db",
);

const { createClient } = await import("@libsql/client");
const { drizzle } = await import("drizzle-orm/libsql");

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db: LibSQLDatabase<typeof schema> = drizzle(client, { schema });
