import { AppUIMessage } from './messages.schema'
import { reasoningConfigSchema } from '../db-schemas/model.schema'
import { z } from 'zod'

// schemas-----------------

export const streamChatRequestSchema = z.object({
  messages: z.array(z.any()) as unknown as z.ZodType<AppUIMessage[]>, // allowing with loose types to  allow dynamic tool parts like external mcp , tools
  model: z.object({
    id: z.string(),
    providerId: z.string(),
    reasoning: reasoningConfigSchema.nullish()
  }),
  conversationId: z.number()
})

// types --------------
export type StreamChatRequest = z.infer<typeof streamChatRequestSchema>
