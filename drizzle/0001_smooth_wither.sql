CREATE TABLE `workspace_chunks` (
	`workspace_id` text NOT NULL,
	`token` text NOT NULL,
	`part` integer NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`workspace_id`, `token`, `part`)
);
