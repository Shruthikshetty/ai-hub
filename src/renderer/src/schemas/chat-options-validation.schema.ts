import { REASONING_EFFORT_LEVELS } from '@common/constants/models.constants'
import { z } from 'zod'

// tools validation schema
export const chatToolsValidationSchema = z.object({
  profileAccess: z.object({
    enabled: z.boolean()
  }),
  search: z
    .object({
      enabled: z.boolean(),
      provider: z.string()
    })
    .superRefine((data, ctx) => {
      if (data.enabled && !data.provider) {
        ctx.addIssue({
          code: 'custom',
          message: 'Provider is required when search is enabled',
          path: ['provider']
        })
      }
    }),
  scrape: z
    .object({
      enabled: z.boolean(),
      provider: z.string()
    })
    .superRefine((data, ctx) => {
      if (data.enabled && !data.provider) {
        ctx.addIssue({
          code: 'custom',
          message: 'Provider is required when scraping is enabled',
          path: ['provider']
        })
      }
    }),
  imageGeneration: z
    .object({
      enabled: z.boolean(),
      provider: z.string(),
      modelId: z.string()
    })
    .superRefine((data, ctx) => {
      if (data.enabled && !data.provider) {
        ctx.addIssue({
          code: 'custom',
          message: 'Provider is required when image generation is enabled',
          path: ['provider']
        })
      }
      if (data.enabled && !data.modelId) {
        ctx.addIssue({
          code: 'custom',
          message: 'Model is required when image generation is enabled',
          path: ['modelId']
        })
      }
    })
})

// additional options validation schema
export const chatAdditionalOptionsValidationSchema = z.object({
  speech: z
    .object({
      enabled: z.boolean(),
      voice: z.string().optional(),
      model: z
        .object({
          id: z.string(),
          name: z.string(),
          provider: z.string()
        })
        .optional()
    })
    .superRefine((data, ctx) => {
      if (data.enabled) {
        if (!data.model) {
          ctx.addIssue({
            code: 'custom',
            message: 'Model is required when speech is enabled',
            path: ['enabled']
          })
        }
        if (!data.voice || data.voice.trim() === '') {
          ctx.addIssue({
            code: 'custom',
            message: 'Voice is required when speech is enabled',
            path: ['voice']
          })
        }
      }
    })
})

// used to validate the chat options update validation form
export const chatOptionsValidationSchema = z.object({
  systemPrompt: z.string().nullish(),
  metadata: z.boolean(),
  tools: chatToolsValidationSchema,
  reasoning: z.enum(REASONING_EFFORT_LEVELS).nullish(),
  additionalOptions: chatAdditionalOptionsValidationSchema
})

// type for the chat options validation schema
export type ChatOptionsValidationSchema = z.infer<typeof chatOptionsValidationSchema>
export type ChatToolsValidationSchemaType = z.infer<typeof chatToolsValidationSchema>
export type ChatAdditionalOptionsValidationSchemaType = z.infer<
  typeof chatAdditionalOptionsValidationSchema
>
