CREATE TABLE `visits` (
	`browser` text PRIMARY KEY NOT NULL,
	`wrote` integer DEFAULT 0 NOT NULL,
	`voice` integer DEFAULT 0 NOT NULL,
	`finished` integer DEFAULT 0 NOT NULL
);
