import { patchToolIntegrationRequestBodySchema } from '@common/schemas/tool-integration.schema'
import { z } from 'zod'

/**
 * Validation schema for tool integration form
 */
export const createToolIntegrationFormValidationSchema = ({
  hasExistingApiKey = false,
  apiKeyMode = 'required',
  serverUrlMode = 'none'
}: {
  hasExistingApiKey?: boolean
  apiKeyMode?: 'required' | 'optional' | 'none'
  serverUrlMode?: 'required' | 'optional' | 'none'
} = {}) =>
  z
    .object({
      apiKey: patchToolIntegrationRequestBodySchema.shape.apiKey,
      serverUrl: patchToolIntegrationRequestBodySchema.shape.serverUrl
    })
    .superRefine((data, ctx) => {
      const trimmedKey = data.apiKey?.trim() ?? ''
      if (apiKeyMode === 'required' && !trimmedKey && !hasExistingApiKey) {
        ctx.addIssue({
          code: 'custom',
          message: 'API key is required',
          path: ['apiKey']
        })
      }

      const trimmedUrl = data.serverUrl?.trim() ?? ''
      if (serverUrlMode === 'required' && !trimmedUrl) {
        ctx.addIssue({
          code: 'custom',
          message: 'Server URL is required',
          path: ['serverUrl']
        })
      } else if (
        serverUrlMode !== 'none' &&
        trimmedUrl &&
        !z.url({ protocol: /^https?$/ }).safeParse(trimmedUrl).success
      ) {
        ctx.addIssue({
          code: 'custom',
          message: 'Server URL must be a valid http:// or https:// URL',
          path: ['serverUrl']
        })
      }
    })

export const toolIntegrationFormValidationSchema = createToolIntegrationFormValidationSchema()

// export types
export type ToolIntegrationFormValidationSchemaType = z.input<
  typeof toolIntegrationFormValidationSchema
>
