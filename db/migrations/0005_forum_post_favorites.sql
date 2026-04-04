CREATE TABLE `forum_post_favorites` (
	`post_id` integer NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `forum_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `forum_post_favorites_post_user_unique` ON `forum_post_favorites` (`post_id`,`user_id`);
--> statement-breakpoint
CREATE INDEX `forum_post_favorites_user_idx` ON `forum_post_favorites` (`user_id`);
