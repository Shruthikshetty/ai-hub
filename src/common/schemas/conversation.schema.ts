import { messagesSchema } from '../db-schemas/message.schema'
import { conversationsSchema } from '../db-schemas/conversation.schema'
import { z } from 'zod'
import { REASONING_EFFORT_LEVELS } from '../constants/models.constants'

// response schema for fetching all conversations
export const fetchAllConversationsResponseSchema = z.object({
  success: z.boolean(),
  data: conversationsSchema.array()
})

//response for delete a conversation
export const deleteConversationByIdSchema = z.object({
  success: z.boolean(),
  data: conversationsSchema,
  message: z.string()
})

// response for delete all conversations
export const deleteAllConversationsResponseSchema = z.object({
  success: z.boolean(),
  message: z.string()
})

// response for emptying chat attachments folder
export const emptyChatAttachmentsFolderResponseSchema = z.object({
  success: z.boolean(),
  message: z.string()
})

// response to get all messages by conversation
export const getMessagesByConversation = z.object({
  success: z.boolean(),
  data: conversationsSchema.extend({
    messages: z.array(messagesSchema)
  })
})

// response schema for creating a conversation
export const createConversationResponseSchema = z.object({
  success: z.boolean(),
  data: conversationsSchema
})

// response schema for updating a conversation
export const updateConversationResponseSchema = z.object({
  success: z.boolean(),
  data: conversationsSchema
})

//conversation tools options
export const conversationToolsSchema = z.object({
  search: z
    .object({
      enabled: z.boolean().default(false),
      provider: z.string().optional()
    })
    .optional(),
  scrape: z
    .object({
      enabled: z.boolean().default(false),
      provider: z.string().optional()
    })
    .optional(),
  profileAccess: z
    .object({
      enabled: z.boolean().default(false)
    })
    .optional(),
  imageGeneration: z
    .object({
      enabled: z.boolean().default(false),
      modelId: z.string().optional(),
      provider: z.string().optional()
    })
    .optional()
})

//conversation additional options
export const conversationAdditionalOptions = z.object({
  speech: z.object({
    enabled: z.boolean().default(false),
    voice: z.string().optional(),
    model: z
      .object({
        id: z.string(),
        name: z.string(),
        provider: z.string()
      })
      .optional()
  })
})

// reasoning options
export const reasoningOptionsSchema = z.enum(REASONING_EFFORT_LEVELS)

// extract types
export type FetchAllConversationsResponseSchemaType = z.infer<
  typeof fetchAllConversationsResponseSchema
>
export type CreateConversationResponseSchemaType = z.infer<typeof createConversationResponseSchema>
export type DeleteConversationResponseType = z.infer<typeof deleteConversationByIdSchema>
export type DeleteAllConversationsResponseType = z.infer<
  typeof deleteAllConversationsResponseSchema
>
export type FetchConversationWithMessagesResponseType = z.infer<typeof getMessagesByConversation>
export type ConversationToolsSchemaType = z.infer<typeof conversationToolsSchema>
export type ConversationAdditionalOptionType = z.infer<typeof conversationAdditionalOptions>
export type ReasoningOptionsSchemaType = z.infer<typeof reasoningOptionsSchema>
export type UpdateConversationResponseSchemaType = z.infer<typeof updateConversationResponseSchema>
