import { sqliteTable, text, integer, real, index, primaryKey, uniqueIndex } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

// ─── better-auth required tables ─────────────────────────────────────────────

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  role: text("role", { enum: ["user", "oficio", "admin"] }).notNull().default("oficio"),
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

// ─── Barrios (CABA) y zonas / partidos (PBA) para cobertura del profesional ───

export const neighborhoods = sqliteTable("neighborhoods", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  jurisdiction: text("jurisdiction", { enum: ["caba", "pba"] }).notNull().default("caba"),
  /** Centro aproximado del barrio/partido para mapa (WGS84) */
  latitude: real("latitude"),
  longitude: real("longitude"),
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
  /** Clics en enlaces de contacto (WhatsApp, teléfono, Instagram) en la ficha pública. */
  contactLinkClicks: integer("contact_link_clicks").default(0).notNull(),
  /** Admin que aprobó o rechazó (última decisión) y cuándo */
  moderationDecidedByUserId: text("moderation_decided_by_user_id").references(() => user.id, {
    onDelete: "set null",
  }),
  moderationDecidedAt: integer("moderation_decided_at", { mode: "timestamp" }),
  /** Rango orientativo de precio para filtros de búsqueda */
  priceBand: text("price_band", {
    enum: ["low", "mid", "high", "unspecified"],
  }),
  /** Idiomas atendidos, separados por coma (ej: "es,en") */
  languages: text("languages"),
  acceptsUrgent: integer("accepts_urgent", { mode: "boolean" }),
  /** Geocodificación de la zona de trabajo (dirección + localidad); prioridad en mapa */
  workLatitude: real("work_latitude"),
  workLongitude: real("work_longitude"),
  geocodedAt: integer("geocoded_at", { mode: "timestamp" }),
  geocodeSource: text("geocode_source"),
  /** Hasta cuándo el perfil tiene visibilidad destacada en búsqueda (v2 monetización). */
  featuredUntil: integer("featured_until", { mode: "timestamp" }),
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
  status: text("status", {
    enum: ["pending_verification", "pending_moderation", "published", "rejected"],
  })
    .notNull()
    .default("published"),
  /** Nota interna de moderación (p. ej. pedir más información al autor). */
  moderationAdminNote: text("moderation_admin_note"),
  verificationToken: text("verification_token"),
  verificationEmail: text("verification_email"),
  professionalResponse: text("professional_response"),
  respondedAt: integer("responded_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

/** Mediación / impugnación de reseñas (feature opcional, ver REVIEW_MEDIATION_ENABLED). */
export const reviewMediationCases = sqliteTable(
  "review_mediation_cases",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    reviewId: integer("review_id")
      .notNull()
      .references(() => reviews.id, { onDelete: "restrict" }),
    openedByUserId: text("opened_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    openedByRole: text("opened_by_role", { enum: ["professional", "reviewer"] })
      .notNull()
      .default("professional"),
    reasonCode: text("reason_code"),
    openingStatement: text("opening_statement").notNull(),
    reviewerStatement: text("reviewer_statement"),
    status: text("status", { enum: ["open", "awaiting_admin", "resolved", "dismissed"] })
      .notNull()
      .default("open"),
    resolution: text("resolution", {
      enum: ["none", "keep_review", "request_review_edit", "hide_review", "remove_review"],
    }),
    adminNotes: text("admin_notes"),
    resolvedAt: integer("resolved_at", { mode: "timestamp" }),
    resolvedByUserId: text("resolved_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [
    index("review_mediation_review_idx").on(t.reviewId),
    index("review_mediation_status_idx").on(t.status),
  ],
);

// ─── Foro ─────────────────────────────────────────────────────────────────────

export const forumPosts = sqliteTable("forum_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  authorId: text("author_id")
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  /** Contenido almacenado como texto plano legado o HTML sanitizado (TipTap). */
  bodyFormat: text("body_format", { enum: ["plain", "html"] }).notNull().default("plain"),
  commentCount: integer("comment_count").default(0),
  likeCount: integer("like_count").notNull().default(0),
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
  authorId: text("author_id").references(() => user.id, { onDelete: "cascade" }),
  /** Si no hay sesión (vecino anónimo), nombre mostrado */
  guestAuthorName: text("guest_author_name"),
  body: text("body").notNull(),
  bodyFormat: text("body_format", { enum: ["plain", "html"] }).notNull().default("plain"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

/** Me gusta en posts del foro (un usuario, un voto por post). */
export const forumPostLikes = sqliteTable(
  "forum_post_likes",
  {
    postId: integer("post_id")
      .notNull()
      .references(() => forumPosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [
    index("forum_post_likes_user_idx").on(t.userId),
    uniqueIndex("forum_post_likes_post_user_unique").on(t.postId, t.userId),
  ],
);

/** Posts del foro guardados por el usuario (favoritos). */
export const forumPostFavorites = sqliteTable(
  "forum_post_favorites",
  {
    postId: integer("post_id")
      .notNull()
      .references(() => forumPosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [
    index("forum_post_favorites_user_idx").on(t.userId),
    uniqueIndex("forum_post_favorites_post_user_unique").on(t.postId, t.userId),
  ],
);

// ─── Citas / Calendario ───────────────────────────────────────────────────────

export const appointments = sqliteTable("appointments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  clientName: text("client_name"),
  /** Teléfono del cliente (p. ej. origen WhatsApp), solo relleno si aplica. */
  clientPhone: text("client_phone"),
  date: text("date").notNull(),   // "YYYY-MM-DD"
  time: text("time").notNull(),   // "HH:MM"
  notes: text("notes"),
  status: text("status", { enum: ["scheduled", "completed", "cancelled"] }).notNull().default("scheduled"),
  source: text("source", { enum: ["dashboard", "whatsapp"] }).notNull().default("dashboard"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

/** Presupuesto (antes del trabajo) o informe de fin de obra — v2, opcional por trabajo. */
export const jobWorkDocuments = sqliteTable(
  "job_work_documents",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    professionalUserId: text("professional_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    appointmentId: integer("appointment_id").references(() => appointments.id, { onDelete: "set null" }),
    clientName: text("client_name"),
    clientPhone: text("client_phone"),
    kind: text("kind", { enum: ["budget", "completion"] }).notNull(),
    status: text("status", { enum: ["draft", "sent"] }).notNull().default("draft"),
    payload: text("payload").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [
    index("job_docs_user_kind_idx").on(t.professionalUserId, t.kind),
    index("job_docs_appointment_idx").on(t.appointmentId),
  ],
);

// ─── Cuenta vecino: preferencias y recomendaciones ───────────────────────────

export const userNotificationPreferences = sqliteTable("user_notification_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  emailOnProfessionalReply: integer("email_on_professional_reply", { mode: "boolean" }).notNull().default(true),
  emailOnDigest: integer("email_on_digest", { mode: "boolean" }).notNull().default(false),
  emailMarketing: integer("email_marketing", { mode: "boolean" }).notNull().default(false),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const communityProfessionalSuggestions = sqliteTable(
  "community_professional_suggestions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    suggestedByUserId: text("suggested_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    professionalName: text("professional_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    categoryId: integer("category_id").references(() => oficioCategories.id, { onDelete: "set null" }),
    neighborhoodId: integer("neighborhood_id").references(() => neighborhoods.id, { onDelete: "set null" }),
    note: text("note"),
    status: text("status", { enum: ["pending", "emailed", "declined", "linked"] })
      .notNull()
      .default("pending"),
    emailedAt: integer("emailed_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [
    index("community_suggestions_status_idx").on(t.status),
    index("community_suggestions_suggester_idx").on(t.suggestedByUserId),
  ],
);

export const favoriteLists = sqliteTable(
  "favorite_lists",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [index("favorite_lists_user_idx").on(t.userId)],
);

export const userFavoriteProfiles = sqliteTable(
  "user_favorite_profiles",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    oficioProfileId: integer("oficio_profile_id")
      .notNull()
      .references(() => oficioProfiles.id, { onDelete: "cascade" }),
    listId: integer("list_id").references(() => favoriteLists.id, { onDelete: "set null" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.oficioProfileId] }),
    index("user_favorite_profiles_user_idx").on(t.userId),
    index("user_favorite_profiles_user_list_idx").on(t.userId, t.listId),
  ],
);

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
export type ReviewMediationCase = typeof reviewMediationCases.$inferSelect;
export type ForumPost = typeof forumPosts.$inferSelect;
export type ForumComment = typeof forumComments.$inferSelect;
export type ForumPostLike = typeof forumPostLikes.$inferSelect;
export type ForumPostFavorite = typeof forumPostFavorites.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type JobWorkDocument = typeof jobWorkDocuments.$inferSelect;
export type UserNotificationPreferences = typeof userNotificationPreferences.$inferSelect;
export type CommunityProfessionalSuggestion = typeof communityProfessionalSuggestions.$inferSelect;
export type UserFavoriteProfile = typeof userFavoriteProfiles.$inferSelect;
export type FavoriteList = typeof favoriteLists.$inferSelect;
