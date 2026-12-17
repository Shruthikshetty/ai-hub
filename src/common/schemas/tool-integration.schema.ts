import { z } from 'zod'
import { EXA_SEARCH_TYPES } from '../constants/global.constants'
import {
  toolIntegrationSchema,
  updateToolIntegrationSchema
} from '../db-schemas/tool-integration.schema'

// response schema for fetching all tool integrations
export const fetchAllToolIntegrationsResponseSchema = z.object({
  success: z.boolean(),
  data: toolIntegrationSchema.array()
})

// request body for patch tool integration
export const patchToolIntegrationRequestBodySchema = updateToolIntegrationSchema
  .pick({
    apiKey: true,
    enabled: true,
    hidden: true,
    config: true
  })
  .extend({
    apiKey: z.string().max(1000).nullish(),
    config: z
      .object({
        maxResults: z.number().int().min(1).max(20).optional(),
        exaType: z.enum(EXA_SEARCH_TYPES).optional()
      })
      .optional()
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided for update'
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided for update'
  })

// response schema for patching a single tool integration
export const patchToolIntegrationResponseSchema = z.object({
  success: z.boolean(),
  data: toolIntegrationSchema
})

export type FetchAllToolIntegrationsResponse = z.infer<
  typeof fetchAllToolIntegrationsResponseSchema
>
export type PatchToolIntegrationRequestBody = z.infer<typeof patchToolIntegrationRequestBodySchema>
export type PatchToolIntegrationResponse = z.infer<typeof patchToolIntegrationResponseSchema>
