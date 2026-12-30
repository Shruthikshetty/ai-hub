ALTER TABLE `tool_integrations` ADD `server_url_mode` text DEFAULT 'none' NOT NULL;
--> statement-breakpoint
UPDATE `tool_integrations`
SET `server_url_mode` = CASE
  WHEN `requires_url` = 1 THEN 'required'
  ELSE 'none'
END;