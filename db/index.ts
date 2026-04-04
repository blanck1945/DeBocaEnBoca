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

const rawDatabaseUrl = process.env.TURSO_DATABASE_URL ?? "file:jojolan.db";
let url = normalizeDatabaseUrl(rawDatabaseUrl);

const { createClient } = await import("@libsql/client");
const { drizzle } = await import("drizzle-orm/libsql");

const authToken = process.env.TURSO_AUTH_TOKEN;

/** En Workers el bundle usa el cliente Web de `@libsql/client`, que no admite `file:`. La validación de deploy de Cloudflare ejecuta el script sin secretos, así que a veces cae el default SQLite local. */
function isLibsqlFileSchemeUnsupportedError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  return (
    msg.includes("URL_SCHEME_NOT_SUPPORTED") ||
    (msg.includes("file:") && msg.includes("supports only"))
  );
}

let client: ReturnType<typeof createClient>;
try {
  client = createClient({ url, authToken });
} catch (e) {
  if (isLibsqlFileSchemeUnsupportedError(e)) {
    url = "https://turso-placeholder.invalid";
    client = createClient({ url, authToken });
  } else {
    throw e;
  }
}

export const db: LibSQLDatabase<typeof schema> = drizzle(client, { schema });
