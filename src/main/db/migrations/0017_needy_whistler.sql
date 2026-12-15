PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_conversations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text DEFAULT 'New Chat',
	`modelId` text NOT NULL,
	`provider` text NOT NULL,
	`reasoning` text,
	`systemPrompt` text,
	`metadata` integer DEFAULT true NOT NULL,
	`tools` text DEFAULT '{"search":{"enabled":false},"imageGeneration":{"enabled":false}}',
	`additionalOptions` text DEFAULT '{"speech":{"enabled":false}}',
	`created_at` integer,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_conversations`("id", "title", "modelId", "provider", "reasoning", "systemPrompt", "metadata", "tools", "additionalOptions", "created_at", "updated_at") SELECT "id", "title", "modelId", "provider", "reasoning", "systemPrompt", "metadata", "tools", "additionalOptions", "created_at", "updated_at" FROM `conversations`;--> statement-breakpoint
DROP TABLE `conversations`;--> statement-breakpoint
ALTER TABLE `__new_conversations` RENAME TO `conversations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `conversations_updated_at_idx` ON `conversations` (`updated_at`);