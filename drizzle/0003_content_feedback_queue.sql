CREATE TABLE `content_feedback_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`enqueued_at` text NOT NULL,
	`attempt_count` integer DEFAULT 0 NOT NULL,
	`last_error` text
);
