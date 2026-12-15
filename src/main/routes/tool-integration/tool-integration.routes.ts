/**
 * @file contains all the routes related to tool integrations with Zod OpenAPI support
 */

import { createRoute } from '@hono/zod-openapi'
import { fetchAllToolIntegrationsResponseSchema } from '../../../common/schemas/tool-integration.schema'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import { internalServerErrorDocObject } from '../../constants/doc-constants'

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

export type GetToolIntegrationsRoute = typeof getToolIntegrations
