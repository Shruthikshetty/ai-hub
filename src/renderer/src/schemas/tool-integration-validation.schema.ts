import { patchToolIntegrationRequestBodySchema } from '@common/schemas/tool-integration.schema'
import { z } from 'zod'

/**
 * Validation schema for tool integration form
 * currently only api key config allowed @TODO later allow config for custom tools
 */
export const createToolIntegrationFormValidationSchema = (hasExistingApiKey: boolean) =>
  z
    .object({
      apiKey: patchToolIntegrationRequestBodySchema.shape.apiKey
    })
    .superRefine((data, ctx) => {
      const trimmed = data.apiKey?.trim() ?? ''
      if (!trimmed && !hasExistingApiKey) {
        ctx.addIssue({
          code: 'custom',
          message: 'API key is required',
          path: ['apiKey']
        })
      }
    })

export const toolIntegrationFormValidationSchema = createToolIntegrationFormValidationSchema(false)

// export types
export type ToolIntegrationFormValidationSchemaType = z.input<
  typeof toolIntegrationFormValidationSchema
>
