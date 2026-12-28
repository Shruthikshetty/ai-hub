ALTER TABLE `tool_integrations` ADD `api_key_mode` text DEFAULT 'required' NOT NULL;
--> statement-breakpoint
UPDATE `tool_integrations`
SET `api_key_mode` = CASE
  WHEN `key` IN ('exa', 'jina-reader') THEN 'optional'
  WHEN `requires_api_key` = 0 THEN 'none'
  ELSE 'required'
END;