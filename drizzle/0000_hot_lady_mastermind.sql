CREATE TABLE `song_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`song` text NOT NULL,
	`artist` text NOT NULL,
	`request_key` text NOT NULL,
	`submitted_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `song_requests_key` ON `song_requests` (`request_key`);