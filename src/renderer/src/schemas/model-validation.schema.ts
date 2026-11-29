import { modalitySchema, modelCapabilitiesSchema } from '@common/db-schemas/model.schema'
import { z } from 'zod'

/**
 * Validation schema for the custom model form.
 * Used for both adding and updating a model.
 */
export const modelFormValidationSchema = z.object({
  providerId: z.string().min(1, 'Provider is required'),
  originProvider: z.string().min(1, 'Origin provider is required'),
  id: z.string().min(1, 'Model ID is required'),
  name: z.string().min(1, 'Model name is required'),
  description: z.string().nullish(),
  inputs: z.array(modalitySchema).min(1, 'Select at least one input modality'),
  outputs: z.array(modalitySchema).min(1, 'Select at least one output modality'),
  capabilities: modelCapabilitiesSchema
})

export type ModelFormValidationSchemaType = z.input<typeof modelFormValidationSchema>
