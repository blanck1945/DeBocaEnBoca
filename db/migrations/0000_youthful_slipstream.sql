CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`accountId` text NOT NULL,
	`providerId` text NOT NULL,
	`userId` text NOT NULL,
	`accessToken` text,
	`refreshToken` text,
	`idToken` text,
	`accessTokenExpiresAt` integer,
	`refreshTokenExpiresAt` integer,
	`scope` text,
	`password` text,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `appointments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`client_name` text,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`notes` text,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `community_professional_suggestions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`suggested_by_user_id` text NOT NULL,
	`professional_name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`category_id` integer,
	`neighborhood_id` integer,
	`note` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`emailed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`suggested_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `oficio_categories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`neighborhood_id`) REFERENCES `neighborhoods`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `community_suggestions_status_idx` ON `community_professional_suggestions` (`status`);--> statement-breakpoint
CREATE INDEX `community_suggestions_suggester_idx` ON `community_professional_suggestions` (`suggested_by_user_id`);--> statement-breakpoint
CREATE TABLE `favorite_lists` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `favorite_lists_user_idx` ON `favorite_lists` (`user_id`);--> statement-breakpoint
CREATE TABLE `forum_comments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`post_id` integer NOT NULL,
	`author_id` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `forum_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `forum_posts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`author_id` text,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`comment_count` integer DEFAULT 0,
	`mentioned_profile_id` integer,
	`guest_author_name` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`mentioned_profile_id`) REFERENCES `oficio_profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `neighborhoods` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`jurisdiction` text DEFAULT 'caba' NOT NULL,
	`latitude` real,
	`longitude` real
);
--> statement-breakpoint
CREATE UNIQUE INDEX `neighborhoods_slug_unique` ON `neighborhoods` (`slug`);--> statement-breakpoint
CREATE TABLE `oficio_categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`icon` text NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `oficio_categories_slug_unique` ON `oficio_categories` (`slug`);--> statement-breakpoint
CREATE TABLE `oficio_profiles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`category_id` integer NOT NULL,
	`neighborhood_id` integer,
	`address` text,
	`provincia` text,
	`localidad` text,
	`bio` text,
	`phone` text,
	`whatsapp` text,
	`instagram` text,
	`years_experience` integer,
	`dni` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`avg_rating` real DEFAULT 0,
	`review_count` integer DEFAULT 0,
	`moderation_decided_by_user_id` text,
	`moderation_decided_at` integer,
	`price_band` text,
	`languages` text,
	`accepts_urgent` integer,
	`work_latitude` real,
	`work_longitude` real,
	`geocoded_at` integer,
	`geocode_source` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `oficio_categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`neighborhood_id`) REFERENCES `neighborhoods`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`moderation_decided_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `review_mediation_cases` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`review_id` integer NOT NULL,
	`opened_by_user_id` text NOT NULL,
	`opened_by_role` text DEFAULT 'professional' NOT NULL,
	`reason_code` text,
	`opening_statement` text NOT NULL,
	`reviewer_statement` text,
	`status` text DEFAULT 'open' NOT NULL,
	`resolution` text,
	`admin_notes` text,
	`resolved_at` integer,
	`resolved_by_user_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`review_id`) REFERENCES `reviews`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`opened_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`resolved_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `review_mediation_review_idx` ON `review_mediation_cases` (`review_id`);--> statement-breakpoint
CREATE INDEX `review_mediation_status_idx` ON `review_mediation_cases` (`status`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`oficio_profile_id` integer NOT NULL,
	`author_id` text,
	`guest_name` text,
	`rating` integer NOT NULL,
	`comment` text,
	`job_description` text,
	`time_taken` text,
	`photos` text,
	`score_puntualidad` integer,
	`score_calidad` integer,
	`score_limpieza` integer,
	`status` text DEFAULT 'published' NOT NULL,
	`moderation_admin_note` text,
	`verification_token` text,
	`verification_email` text,
	`professional_response` text,
	`responded_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`oficio_profile_id`) REFERENCES `oficio_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expiresAt` integer NOT NULL,
	`token` text NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL,
	`ipAddress` text,
	`userAgent` text,
	`userId` text NOT NULL,
	FOREIGN KEY (`userId`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_token_unique` ON `session` (`token`);--> statement-breakpoint
CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`emailVerified` integer DEFAULT false NOT NULL,
	`image` text,
	`role` text DEFAULT 'user' NOT NULL,
	`createdAt` integer NOT NULL,
	`updatedAt` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_email_unique` ON `user` (`email`);--> statement-breakpoint
CREATE TABLE `user_favorite_profiles` (
	`user_id` text NOT NULL,
	`oficio_profile_id` integer NOT NULL,
	`list_id` integer,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `oficio_profile_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`oficio_profile_id`) REFERENCES `oficio_profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`list_id`) REFERENCES `favorite_lists`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `user_favorite_profiles_user_idx` ON `user_favorite_profiles` (`user_id`);--> statement-breakpoint
CREATE INDEX `user_favorite_profiles_user_list_idx` ON `user_favorite_profiles` (`user_id`,`list_id`);--> statement-breakpoint
CREATE TABLE `user_notification_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`email_on_professional_reply` integer DEFAULT true NOT NULL,
	`email_on_digest` integer DEFAULT false NOT NULL,
	`email_marketing` integer DEFAULT false NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expiresAt` integer NOT NULL,
	`createdAt` integer,
	`updatedAt` integer
);
