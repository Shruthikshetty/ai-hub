import { AppUIMessage } from './messages.schema'
import { reasoningConfigSchema } from '../db-schemas/model.schema'
import { z } from 'zod'

// schemas-----------------

export const streamChatRequestSchema = z.object({
  messages: z.array(
    z
      .object({
        role: z.string(),
        parts: z.array(z.any())
      })
      .loose()
  ) as unknown as z.ZodType<AppUIMessage[]>, // allowing loose part/extra fields while validating the message envelope
  model: z.object({
    id: z.string(),
    providerId: z.string(),
    reasoning: reasoningConfigSchema.nullish()
  }),
  conversationId: z.number()
})

// types --------------
export type StreamChatRequest = z.infer<typeof streamChatRequestSchema>
