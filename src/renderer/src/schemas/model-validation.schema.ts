import {
  imageOptionsSchema,
  modalitySchema,
  modelCapabilitiesSchema
} from '@common/db-schemas/model.schema'
import { z } from 'zod'

const SIZE_REGEX = /^\d+x\d+$/
const ASPECT_RATIO_REGEX = /^\d+:\d+$/

export const imageOptionsFormSchema = imageOptionsSchema.extend({
  sizes: z.array(z.string()).default([]),
  aspectRatios: z.array(z.string()).nullable().default(null),
  providerParamKey: z.string().default('size')
})

/**
 * Validation schema for the custom model form.
 * Used for both adding and updating a model.
 */
export const modelFormValidationSchema = z
  .object({
    providerId: z.string().min(1, 'Provider is required'),
    originProvider: z.string().min(1, 'Origin provider is required'),
    id: z.string().min(1, 'Model ID is required'),
    name: z.string().min(1, 'Model name is required'),
    description: z.string().nullish(),
    inputs: z.array(modalitySchema).min(1, 'Select at least one input modality'),
    outputs: z.array(modalitySchema).min(1, 'Select at least one output modality'),
    capabilities: modelCapabilitiesSchema,
    imageOptions: imageOptionsFormSchema.nullish()
  })
  .superRefine((data, ctx) => {
    if (!data.outputs.includes('image')) return

    const sizes = data.imageOptions?.sizes ?? []
    const aspectRatios = data.imageOptions?.aspectRatios ?? []

    if (sizes.some((s) => !SIZE_REGEX.test(s))) {
      ctx.addIssue({
        code: 'custom',
        path: ['imageOptions'],
        message: 'Invalid size format (expected WxH, e.g. 1024x1024)'
      })
    }

    if (aspectRatios.some((ar) => !ASPECT_RATIO_REGEX.test(ar))) {
      ctx.addIssue({
        code: 'custom',
        path: ['imageOptions'],
        message: 'Invalid aspect ratio format (expected W:H, e.g. 16:9)'
      })
    }
  })

export type ModelFormValidationSchemaType = z.input<typeof modelFormValidationSchema>
