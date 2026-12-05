import { z } from 'zod'
import { AVAILABLE_PROVIDER_LIST } from '../constants/global.constants'
import {
  imageOptionsSchema,
  modalitySchema,
  modelCapabilitiesSchema,
  modelsGetSchema,
  ttsOptionsSchema,
  videoOptionsSchema
} from '../db-schemas/model.schema'

export const modelResponseSchemaV2 = z.object({
  success: z.boolean(),
  data: z.array(modelsGetSchema)
})

export const getModelByProviderAndIdResponse = z.object({
  success: z.boolean(),
  data: modelsGetSchema
})

export const modelAddResponse = z.object({
  success: z.boolean(),
  data: modelsGetSchema,
  message: z.string().optional()
})

export const modelDeleteResponse = z.object({
  success: z.boolean(),
  data: modelsGetSchema.optional(),
  message: z.string().optional()
})

export const modelUpdateResponse = z.object({
  success: z.boolean(),
  data: modelsGetSchema,
  message: z.string().optional()
})

export const updateModelResponseSchema = modelUpdateResponse

export const syncCatalogResponse = z.object({
  success: z.boolean(),
  data: z.object({
    totalSynced: z.number(),
    preservedPreferences: z.number()
  }),
  message: z.string().optional()
})

export const remoteModelSchema = z.object({
  providerId: z.string(),
  id: z.string(),
  canonicalId: z.string(),
  name: z.string(),
  originProvider: z.string(),
  inputs: z.array(modalitySchema).default(['text']),
  outputs: z.array(modalitySchema).default(['text']),
  capabilities: modelCapabilitiesSchema,
  imageOptions: imageOptionsSchema.nullable().default(null),
  ttsOptions: ttsOptionsSchema.nullable().default(null),
  videoOptions: videoOptionsSchema.nullable().default(null),
  contextLength: z.number().int().nullable().default(null),
  maxOutputTokens: z.number().int().nullable().default(null),
  description: z.string().nullable().default(null),
  tags: z.array(z.string()).default([]),
  isDeprecated: z.boolean().default(false)
})

// Schema for the remote catalog container (catalog.json)
export const catalogSchema = z.object({
  version: z.number().default(1),
  updatedAt: z.string(),
  totalModels: z.number(),
  models: z.array(remoteModelSchema)
})

// extract the type
export type ModelProviderType = (typeof AVAILABLE_PROVIDER_LIST)[number]
export type Catalog = z.infer<typeof catalogSchema>
export type ModelDeleteResponseType = z.infer<typeof modelDeleteResponse>
export type ModelUpdateResponseType = z.infer<typeof modelUpdateResponse>
export type ModelResponseSchemaV2 = z.infer<typeof modelResponseSchemaV2>
export type ModelAddResponseType = z.infer<typeof modelAddResponse>
export type RemoteModel = z.infer<typeof remoteModelSchema>
export type SyncCatalogResponseType = z.infer<typeof syncCatalogResponse>
