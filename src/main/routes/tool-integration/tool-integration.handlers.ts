/**
 * @file contains all the handlers related to tool integration routes
 */

import db from '../../db'
import { AppRouteHandler } from '../../types'
import { GetToolIntegrationsRoute, PatchToolIntegrationRoute } from './tool-integration.routes'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import { toolIntegrations } from '../../db/schema'
import { eq } from 'drizzle-orm'
import { encryptText } from '../../../common/utils/encryption.util'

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

// handler to update tool integration
export const patchToolIntegration: AppRouteHandler<PatchToolIntegrationRoute> = async (c) => {
  // get the id from params
  const { id } = c.req.valid('param')

  // get the data from body
  const body = c.req.valid('json')

  // store the new data
  const updateData = { ...body }

  // in case api key is sent
  if (body.apiKey) {
    updateData.apiKey = encryptText(body.apiKey)
  } else if (body.apiKey === null || body.apiKey === '') {
    // if api key is null it means user want to delete the api key
    // so disable the integration
    updateData.apiKey = null
    updateData.enabled = false
  }

  // update the data in database
  const [data] = await db
    .update(toolIntegrations)
    .set(updateData)
    .where(eq(toolIntegrations.id, Number(id)))
    .returning()

  // in case no tool found for the id
  if (!data) {
    return c.json(
      {
        success: false,
        message: 'no tool found for the provided id'
      },
      HTTP_STATUS_CODES.NOT_FOUND
    )
  }

  // return the data
  return c.json(
    {
      success: true,
      data
    },
    HTTP_STATUS_CODES.OK
  )
}
