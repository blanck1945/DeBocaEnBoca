PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_forum_comments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`post_id` integer NOT NULL,
	`author_id` text,
	`guest_author_name` text,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `forum_posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_forum_comments`("id", "post_id", "author_id", "guest_author_name", "body", "created_at") SELECT "id", "post_id", "author_id", NULL, "body", "created_at" FROM `forum_comments`;
--> statement-breakpoint
DROP TABLE `forum_comments`;
--> statement-breakpoint
ALTER TABLE `__new_forum_comments` RENAME TO `forum_comments`;
--> statement-breakpoint
PRAGMA foreign_keys=ON;
