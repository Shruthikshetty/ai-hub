/**
 * @file contains all the handlers related to tool integration routes
 */

import db from '../../db'
import { AppRouteHandler } from '../../types'
import { GetToolIntegrationsRoute } from './tool-integration.routes'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'

// handler to get all tool integrations
export const getToolIntegrations: AppRouteHandler<GetToolIntegrationsRoute> = async (c) => {
  // get all the integration data
  const data = await db.query.toolIntegrations.findMany()

  // return the data
  return c.json(
    {
      success: true,
      data
    },
    HTTP_STATUS_CODES.OK
  )
}
