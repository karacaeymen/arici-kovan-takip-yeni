CREATE TABLE `reference_cache` (
	`table_name` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`items` text NOT NULL,
	`fetched_at` text NOT NULL
);
