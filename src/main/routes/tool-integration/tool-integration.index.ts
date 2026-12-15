// this file aggregates the routes of the tool integrations

import { createRouter } from '../../lib/create-app'
import * as handlers from './tool-integration.handlers'
import * as routes from './tool-integration.routes'

// create the router
const router = createRouter()
  .openapi(routes.getToolIntegrations, handlers.getToolIntegrations)
  .openapi(routes.patchToolIntegration, handlers.patchToolIntegration)

// export the router
export default router
