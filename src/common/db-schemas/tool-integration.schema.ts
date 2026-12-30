import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core'
import { createInsertSchema, createSelectSchema, createUpdateSchema } from 'drizzle-zod'
import { z } from 'zod'
import { EXA_SEARCH_TYPES, TOOL_INTEGRATION_KEYS } from '../constants/global.constants'

// types --------
export interface ToolIntegrationConfig {
  maxResults?: number
  exaType?: (typeof EXA_SEARCH_TYPES)[number]
}

// table --------
export const toolIntegrations = sqliteTable('tool_integrations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  key: text('key').notNull().unique(), // 'brave' | 'exa' | 'firecrawl' | 'searxng'
  name: text('name'),
  category: text('category').notNull().default('search'),
  description: text('description'),
  siteUrl: text('site_url'),
  serverUrl: text('server_url'),
  apiKeyMode: text('api_key_mode', { enum: ['required', 'optional', 'none'] })
    .notNull()
    .default('required'),
  serverUrlMode: text('server_url_mode', { enum: ['required', 'optional', 'none'] })
    .notNull()
    .default('none'),
  apiKey: text('api_key'), // encrypted via encryptText()
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
  hidden: integer('hidden', { mode: 'boolean' }).notNull().default(false),
  config: text('config', { mode: 'json' }).$type<ToolIntegrationConfig>().default({}),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date())
})

// zod schema for selecting available tool
export const toolIntegrationSchema = createSelectSchema(toolIntegrations)
// zod schema for inserting a new tool
export const insertToolIntegrationSchema = createInsertSchema(toolIntegrations).extend({
  key: z.enum(TOOL_INTEGRATION_KEYS),
  config: z
    .object({
      maxResults: z.number().optional(),
      exaType: z.enum(EXA_SEARCH_TYPES).optional()
    })
    .optional()
})
// zod schema for updating tool
export const updateToolIntegrationSchema = createUpdateSchema(toolIntegrations)

// export types
export type ToolIntegration = z.infer<typeof toolIntegrationSchema>
export type InsertToolIntegration = z.infer<typeof insertToolIntegrationSchema>
