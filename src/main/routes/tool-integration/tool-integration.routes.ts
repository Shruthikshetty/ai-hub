/**
 * @file contains all the routes related to tool integrations with Zod OpenAPI support
 */

import { createRoute } from '@hono/zod-openapi'
import {
  fetchAllToolIntegrationsResponseSchema,
  patchToolIntegrationRequestBodySchema,
  patchToolIntegrationResponseSchema
} from '../../../common/schemas/tool-integration.schema'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import {
  badRequestDocObject,
  internalServerErrorDocObject,
  zodNotFoundDocObject
} from '../../constants/doc-constants'
import { z } from 'zod'

// route to get all tool integrations
export const getToolIntegrations = createRoute({
  method: 'get',
  path: '/tool-integrations',
  description: 'Get all configured tool integrations',
  tags: ['Tool Integration'],
  responses: {
    [HTTP_STATUS_CODES.OK]: {
      description: 'Tool integrations fetched successfully',
      content: {
        'application/json': {
          schema: fetchAllToolIntegrationsResponseSchema
        }
      }
    },
    [HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR]: internalServerErrorDocObject
  }
})

// route to patch a tool integration
export const patchToolIntegration = createRoute({
  method: 'patch',
  path: '/tool-integrations/{id}',
  description: 'Patch a tool integration',
  tags: ['Tool Integration'],
  request: {
    params: z.object({
      id: z.coerce.number().openapi({
        param: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'tool integration id'
        },
        example: 1
      })
    }),
    body: {
      content: {
        'application/json': {
          schema: patchToolIntegrationRequestBodySchema
        }
      },
      required: true
    }
  },
  responses: {
    [HTTP_STATUS_CODES.OK]: {
      description: 'Tool integration updated successfully',
      content: {
        'application/json': {
          schema: patchToolIntegrationResponseSchema
        }
      }
    },
    [HTTP_STATUS_CODES.NOT_FOUND]: zodNotFoundDocObject,
    [HTTP_STATUS_CODES.BAD_REQUEST]: badRequestDocObject,
    [HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR]: internalServerErrorDocObject
  }
})

// export types
export type GetToolIntegrationsRoute = typeof getToolIntegrations
export type PatchToolIntegrationRoute = typeof patchToolIntegration
