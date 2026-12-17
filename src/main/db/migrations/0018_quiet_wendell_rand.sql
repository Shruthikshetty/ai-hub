CREATE TABLE `tool_integrations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`key` text NOT NULL,
	`category` text DEFAULT 'search' NOT NULL,
	`api_key` text,
	`enabled` integer DEFAULT false NOT NULL,
	`hidden` integer DEFAULT false NOT NULL,
	`config` text DEFAULT '{}',
	`created_at` integer,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tool_integrations_key_unique` ON `tool_integrations` (`key`);