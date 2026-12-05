CREATE TABLE `cache` (
	`ns` text NOT NULL,
	`key` text NOT NULL,
	`value` text NOT NULL,
	`fetched_at` integer NOT NULL,
	PRIMARY KEY(`ns`, `key`)
);
--> statement-breakpoint
CREATE INDEX `cache_fetched_at_idx` ON `cache` (`fetched_at`);