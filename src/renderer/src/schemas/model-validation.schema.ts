import {
  imageOptionsSchema,
  modalitySchema,
  modelCapabilitiesSchema,
  ttsOptionsSchema,
  ttsVoiceSchema,
  videoOptionsSchema
} from '@common/db-schemas/model.schema'
import { z } from 'zod'

const SIZE_REGEX = /^\d+x\d+$/
const ASPECT_RATIO_REGEX = /^\d+:\d+$/

export const imageOptionsFormSchema = imageOptionsSchema.extend({
  sizes: z.array(z.string()).default([]),
  aspectRatios: z.array(z.string()).nullable().default(null),
  providerParamKey: z.string().default('size')
})

// tts options
export const ttsOptionsFormSchema = ttsOptionsSchema.extend({
  voices: z.array(ttsVoiceSchema).default([]),
  formats: z.array(z.string()).default([]),
  speeds: z
    .object({
      min: z.number().default(0.25),
      max: z.number().default(4.0)
    })
    .nullable()
    .default(null)
})

// video options
export const videoOptionsFormSchema = videoOptionsSchema.extend({
  durations: z.array(z.number()).default([]),
  aspectRatios: z.array(z.string()).default([]),
  resolutions: z.array(z.string()).default([])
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
    imageOptions: imageOptionsFormSchema.nullish(),
    ttsOptions: ttsOptionsFormSchema.nullish(),
    videoOptions: videoOptionsFormSchema.nullish()
  })
  .superRefine((data, ctx) => {
    if (data.outputs.includes('image')) {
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
    }

    if (data.outputs.includes('audio')) {
      const voices = data.ttsOptions?.voices ?? []
      const formats = data.ttsOptions?.formats ?? []

      if (voices.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['ttsOptions'],
          message: 'Enter at least one voice'
        })
      }

      if (formats.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['ttsOptions'],
          message: 'Select at least one output format'
        })
      }
    }

    if (data.outputs.includes('video')) {
      const aspectRatios = data.videoOptions?.aspectRatios ?? []

      if (aspectRatios.some((ar) => !ASPECT_RATIO_REGEX.test(ar))) {
        ctx.addIssue({
          code: 'custom',
          path: ['videoOptions'],
          message: 'Invalid aspect ratio format (expected W:H, e.g. 16:9)'
        })
      }
    }
  })

export type ModelFormValidationSchemaType = z.input<typeof modelFormValidationSchema>
