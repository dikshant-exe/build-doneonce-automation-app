CREATE TABLE `outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`review_id` text,
	`to` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`attachment` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`content_hash` text NOT NULL,
	`approved_hash` text,
	`error` text,
	`created_at` integer NOT NULL,
	`sent_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_review_id_unique` ON `outbox` (`review_id`);