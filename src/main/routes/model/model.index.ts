/**
 * @file Aggregates all model routes into a single router.
 */

import { createRouter } from '../../lib/create-app'
import * as handlers from './model.handlers'
import * as routes from './model.route'

// create router for model routes
export const modelRouter = createRouter()
  .openapi(routes.getModels, handlers.getModels)
  .openapi(routes.getModelsV2, handlers.getModelsV2)
  .openapi(routes.addModel, handlers.addModel)
  .openapi(routes.deleteModel, handlers.deleteModel)
  .openapi(routes.updateModel, handlers.updateModel)
  .openapi(routes.syncCatalog, handlers.syncCatalog)
  .openapi(routes.getModelById, handlers.getModelById)

export default modelRouter
