ALTER TABLE `tool_integrations` ADD `api_key_mode` text DEFAULT 'required' NOT NULL;
--> statement-breakpoint
ALTER TABLE `tool_integrations` ADD `server_url_mode` text DEFAULT 'none' NOT NULL;
--> statement-breakpoint
UPDATE `tool_integrations`
SET
  `api_key_mode` = CASE
    WHEN `key` = 'jina-reader' THEN 'optional'
    WHEN `requires_api_key` = 0 THEN 'none'
    ELSE 'required'
  END,
  `server_url_mode` = CASE
    WHEN `requires_url` = 1 THEN 'required'
    ELSE 'none'
  END;
--> statement-breakpoint
ALTER TABLE `tool_integrations` DROP COLUMN `requires_api_key`;
--> statement-breakpoint
ALTER TABLE `tool_integrations` DROP COLUMN `requires_url`;