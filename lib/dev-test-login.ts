/**
 * Credenciales alineadas con `db/seed-worker.ts`. Ejecutá `npm run db:seed-worker`
 * contra la misma base que usa la app (ver `db/index.ts`) para que el login funcione.
 */
export const DEV_TEST_CREDENTIALS = {
  email: "carlos@bocaaboca.com",
  password: "12345678",
} as const;

/**
 * Admin de prueba: `db/seed-ten-pros.ts` (`npm run db:seed-ten`). Rol `admin` en DB.
 */
export const DEV_ADMIN_CREDENTIALS = {
  email: "admin.test@bocaaboca.test",
  password: "bocaaboca123",
} as const;
