/**
 * @file contains the conversation schema with zod validation
 */
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { z } from 'zod'
import type {
  ConversationAdditionalOptionType,
  ConversationToolsSchemaType
} from '../schemas/conversation.schema'
import { REASONING_EFFORT_LEVELS } from '../constants/models.constants'

//tables ----------->
export const conversations = sqliteTable(
  'conversations',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    title: text().default('New Chat'),
    isTitleCustom: integer({ mode: 'boolean' }).notNull().default(false),
    modelId: text().notNull(), // current selected model
    provider: text().notNull(), //  current selected provider
    reasoning: text({ enum: REASONING_EFFORT_LEVELS }),
    systemPrompt: text(),
    metadata: integer({ mode: 'boolean' }).notNull().default(true),
    tools: text({ mode: 'json' })
      .$type<ConversationToolsSchemaType>()
      .default({ search: { enabled: false }, imageGeneration: { enabled: false } }),
    additionalOptions: text({ mode: 'json' })
      .$type<ConversationAdditionalOptionType>()
      .default({
        speech: { enabled: false }
      }),
    createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
    updatedAt: integer('updated_at', { mode: 'timestamp' })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
  },
  (table) => [index('conversations_updated_at_idx').on(table.updatedAt)]
)

// zod schema for inserting conversation
export const conversationsInsertSchema = createInsertSchema(conversations, {
  provider: (field) => field.max(255),
  modelId: (field) => field,
  title: (field) => field.default('New Chat'),
  systemPrompt: (field) => field.nullish()
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true
})

// zod schema for updating  the conversation
export const conversationsUpdateSchema = conversationsInsertSchema.partial().extend({
  title: z.string().optional()
})

// schemas ------------>

//zod schema for getting conversations
export const conversationsSchema = createSelectSchema(conversations)

// export types
export type ConversationsGetSchema = z.infer<typeof conversationsSchema>
export type ConversationAddSchema = z.infer<typeof conversationsInsertSchema>
export type ConversationUpdateSchema = z.infer<typeof conversationsUpdateSchema>
