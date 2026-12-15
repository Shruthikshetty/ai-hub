import { z } from 'zod'
import { toolIntegrationSchema } from '../db-schemas/tool-integration.schema'

// response schema for fetching all tool integrations
export const fetchAllToolIntegrationsResponseSchema = z.object({
  success: z.boolean(),
  data: toolIntegrationSchema.array()
})

export type FetchAllToolIntegrationsResponse = z.infer<
  typeof fetchAllToolIntegrationsResponseSchema
>
