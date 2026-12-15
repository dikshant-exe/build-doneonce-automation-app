CREATE INDEX `batch_items_run` ON `batch_items` (`run_id`,`status`);--> statement-breakpoint
CREATE INDEX `mailbox_run` ON `mailbox_messages` (`run_id`);--> statement-breakpoint
CREATE INDEX `outbox_status` ON `outbox` (`status`);--> statement-breakpoint
CREATE INDEX `outbox_hash` ON `outbox` (`content_hash`);--> statement-breakpoint
CREATE INDEX `recordings_pairing` ON `recordings` (`pairing_code`,`status`);--> statement-breakpoint
CREATE INDEX `review_items_run` ON `review_items` (`run_id`,`status`);--> statement-breakpoint
CREATE INDEX `run_steps_run` ON `run_steps` (`run_id`);--> statement-breakpoint
CREATE INDEX `runs_status` ON `runs` (`status`);--> statement-breakpoint
CREATE INDEX `runs_workflow` ON `runs` (`workflow_id`);--> statement-breakpoint
CREATE INDEX `runs_created` ON `runs` (`created_at`);--> statement-breakpoint
CREATE INDEX `workflow_versions_workflow` ON `workflow_versions` (`workflow_id`);