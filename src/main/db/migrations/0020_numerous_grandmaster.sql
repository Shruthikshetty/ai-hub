ALTER TABLE `tool_integrations` ADD `server_url` text;--> statement-breakpoint
ALTER TABLE `tool_integrations` ADD `requires_api_key` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `tool_integrations` ADD `requires_url` integer DEFAULT false NOT NULL;