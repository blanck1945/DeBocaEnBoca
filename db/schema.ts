import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ─── better-auth required tables ─────────────────────────────────────────────

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  role: text("role", { enum: ["user", "oficio"] }).notNull().default("user"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: integer("accessTokenExpiresAt", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refreshTokenExpiresAt", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }),
  updatedAt: integer("updatedAt", { mode: "timestamp" }),
});

// ─── Categorías de oficios ────────────────────────────────────────────────────

export const oficioCategories = sqliteTable("oficio_categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  icon: text("icon").notNull(),
  description: text("description"),
});

// ─── Barrios de CABA ─────────────────────────────────────────────────────────

export const neighborhoods = sqliteTable("neighborhoods", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
});

// ─── Perfiles de oficio ───────────────────────────────────────────────────────

export const oficioProfiles = sqliteTable("oficio_profiles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  categoryId: integer("category_id")
    .notNull()
    .references(() => oficioCategories.id),
  neighborhoodId: integer("neighborhood_id").references(() => neighborhoods.id),
  address: text("address"),
  provincia: text("provincia", { enum: ["caba", "pba"] }),
  localidad: text("localidad"),
  bio: text("bio"),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  instagram: text("instagram"),
  yearsExperience: integer("years_experience"),
  dni: text("dni"),
  status: text("status", { enum: ["pending", "approved", "rejected"] })
    .notNull()
    .default("pending"),
  avgRating: real("avg_rating").default(0),
  reviewCount: integer("review_count").default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// ─── Reviews ──────────────────────────────────────────────────────────────────

export const reviews = sqliteTable("reviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  oficioProfileId: integer("oficio_profile_id")
    .notNull()
    .references(() => oficioProfiles.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .references(() => user.id, { onDelete: "cascade" }),
  guestName: text("guest_name"),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  jobDescription: text("job_description"),
  timeTaken: text("time_taken"),
  photos: text("photos"),
  scorePuntualidad: integer("score_puntualidad"),
  scoreCalidad: integer("score_calidad"),
  scoreLimpieza: integer("score_limpieza"),
  status: text("status", { enum: ["pending_verification", "pending_moderation", "published"] })
    .notNull()
    .default("published"),
  verificationToken: text("verification_token"),
  verificationEmail: text("verification_email"),
  professionalResponse: text("professional_response"),
  respondedAt: integer("responded_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ─── Foro ─────────────────────────────────────────────────────────────────────

export const forumPosts = sqliteTable("forum_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  authorId: text("author_id")
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  commentCount: integer("comment_count").default(0),
  mentionedProfileId: integer("mentioned_profile_id")
    .references(() => oficioProfiles.id, { onDelete: "set null" }),
  guestAuthorName: text("guest_author_name"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const forumComments = sqliteTable("forum_comments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  postId: integer("post_id")
    .notNull()
    .references(() => forumPosts.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ─── Citas / Calendario ───────────────────────────────────────────────────────

export const appointments = sqliteTable("appointments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  clientName: text("client_name"),
  date: text("date").notNull(),   // "YYYY-MM-DD"
  time: text("time").notNull(),   // "HH:MM"
  notes: text("notes"),
  status: text("status", { enum: ["scheduled", "completed", "cancelled"] }).notNull().default("scheduled"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ─── Relations (required for better-auth drizzle adapter joins) ──────────────

export const userRelations = relations(user, ({ many }) => ({
  account: many(account),
  session: many(session),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

// ─── Types ────────────────────────────────────────────────────────────────────

export type User = typeof user.$inferSelect;
export type Session = typeof session.$inferSelect;
export type OfficioCategory = typeof oficioCategories.$inferSelect;
export type Neighborhood = typeof neighborhoods.$inferSelect;
export type OficioProfile = typeof oficioProfiles.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type ForumPost = typeof forumPosts.$inferSelect;
export type ForumComment = typeof forumComments.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
