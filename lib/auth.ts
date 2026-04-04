import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { APIError } from "better-auth";
import { db } from "@/db";
import * as schema from "@/db/schema";

/** Roles en DB: `user` = vecino, `oficio` = profesional, `admin` = solo servidor. */
function sanitizeRoleOnSignUp(raw: unknown): "user" | "oficio" {
  if (raw === "admin") {
    throw APIError.from("BAD_REQUEST", { message: "Rol no permitido en el registro" });
  }
  return raw === "user" ? "user" : "oficio";
}

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "oficio",
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        async before(user) {
          const u = user as Record<string, unknown>;
          const role = sanitizeRoleOnSignUp(u.role);
          return { data: { role } };
        },
      },
      update: {
        async before(user) {
          const u = user as Record<string, unknown>;
          if (!("role" in u) || u.role === undefined) return;
          const { role: _r, ...rest } = u;
          return { data: rest as Record<string, unknown> };
        },
      },
    },
  },
  plugins: [bearer()],
  baseURL:
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    undefined,
  trustedOrigins: [
    "debocaaboca://",
    "debocaenboca://",
    "exp://",
    ...(function originsFromEnv(): string[] {
      const raw =
        process.env.BETTER_AUTH_URL?.trim() ||
        process.env.NEXT_PUBLIC_APP_URL?.trim();
      if (!raw) return [];
      try {
        return [new URL(raw).origin];
      } catch {
        return [];
      }
    })(),
  ],
});
