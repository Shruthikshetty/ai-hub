/**
 * @file contains all the handlers related to models
 */
import { AppRouteHandler } from '../../types'
import * as HTTP_STATUS_CODES from '../../constants/http-status-codes.constants'
import {
  AddModelRoute,
  DeleteModelRoute,
  GetModelByIdRoute,
  GetModelsRoute,
  SyncCatalogRoute,
  UpdateModelRoute
} from './model.route'
import db from '../../db'
import { and, eq } from 'drizzle-orm'
import { models } from '../../db/schema'
import { fetchAndSyncModelCatalog } from '../../lib/model-catalog-sync'
import { syncInitialModelCatalog } from '../../lib/startup'
import { matchesSearchTokens } from '../../../common/utils/search.util'

// handler to get all the list of models available from local database (V2)
export const getModels: AppRouteHandler<GetModelsRoute> = async (c) => {
  await syncInitialModelCatalog() // in case it's not synced yet, wait for it to finish
  const { output, providerId, hidden, isFavorite, search, sortFav, realtime } = c.req.valid('query')

  // get all the providers that are enabled and not hidden
  const enabledProviders = await db.query.providers.findMany({
    where: (providers, { eq, and }) => and(eq(providers.enabled, true), eq(providers.hide, false))
  })

  // get only enabled providers
  const enabledProviderIds = enabledProviders.map((p) => p.provider)

  // in case no providers enabled
  if (enabledProviderIds.length === 0) {
    return c.json({ success: true, data: [] }, HTTP_STATUS_CODES.OK)
  }

  const targetProviders = providerId
    ? enabledProviderIds.filter((p) => p === providerId)
    : enabledProviderIds

  // in case the required provider is not enabled or hidden
  if (targetProviders.length === 0) {
    return c.json({ success: true, data: [] }, HTTP_STATUS_CODES.OK)
  }

  // fetch models from enabled providers, omitting deprecated models
  const modelsList = await db.query.models.findMany({
    where: (model, { inArray, eq, and }) =>
      and(
        inArray(model.providerId, targetProviders),
        eq(model.isDeprecated, false),
        hidden !== undefined ? eq(model.isHidden, hidden) : undefined,
        isFavorite !== undefined ? eq(model.isFavorite, isFavorite) : undefined
      ),
    orderBy: (model, { desc, asc }) =>
      sortFav
        ? [desc(model.isFavorite), asc(model.sortOrder), asc(model.name)]
        : [asc(model.sortOrder), asc(model.name)]
  })

  const trimmedSearch = search?.trim()
  const filteredModels: typeof modelsList = []

  // filter models by realtime capability, output modality, and search query in a single pass
  for (const model of modelsList) {
    if (realtime !== undefined && (model.capabilities?.realtime ?? false) !== realtime) continue
    if (output && !(model.outputs ?? []).includes(output)) continue
    if (
      trimmedSearch &&
      !matchesSearchTokens(trimmedSearch, [model.name, model.id, model.providerId])
    ) {
      continue
    }
    // push if all the conditions are met
    filteredModels.push(model)
  }

  // send response
  return c.json(
    {
      success: true,
      data: filteredModels
    },
    HTTP_STATUS_CODES.OK
  )
}

// handler to get a single model by provider and model id
export const getModelById: AppRouteHandler<GetModelByIdRoute> = async (c) => {
  // get the id's fom params
  const { providerId, modelId } = c.req.valid('param')

  // get model by id from the db
  const model = await db.query.models.findFirst({
    where: and(eq(models.providerId, providerId), eq(models.id, modelId))
  })

  // if no model found
  if (!model) {
    return c.json(
      {
        success: false,
        message: 'Model not found'
      },
      HTTP_STATUS_CODES.NOT_FOUND
    )
  }

  // send response
  return c.json(
    {
      success: true,
      data: model
    },
    HTTP_STATUS_CODES.OK
  )
}

// handler to add a new model
export const addModel: AppRouteHandler<AddModelRoute> = async (c) => {
  // get the request
  const body = c.req.valid('json')

  // insert to the db (default custom models to 'in-app' since git hub models are not meant to be added manually )
  const [newModel] = await db
    .insert(models)
    .values({
      ...body,
      source: body.source ?? 'in-app',
      isDeprecated: body.isDeprecated ?? false
    })
    .returning()

  // return the success response
  return c.json(
    {
      success: true,
      data: newModel,
      message: 'model added successfully'
    },
    HTTP_STATUS_CODES.CREATED
  )
}

// handler to delete a model
export const deleteModel: AppRouteHandler<DeleteModelRoute> = async (c) => {
  const { providerId, id } = c.req.valid('param')

  // delete the model using its composite primary key (providerId, id)
  const [deleted] = await db
    .delete(models)
    .where(and(eq(models.providerId, providerId), eq(models.id, id)))
    .returning()

  // if model not found
  if (!deleted) {
    return c.json(
      {
        success: false,
        message: 'Model not found'
      },
      HTTP_STATUS_CODES.NOT_FOUND
    )
  }

  // return success response
  return c.json(
    {
      success: true,
      data: deleted,
      message: 'Model deleted successfully'
    },
    HTTP_STATUS_CODES.OK
  )
}

// handler to update a model
export const updateModel: AppRouteHandler<UpdateModelRoute> = async (c) => {
  const { providerId, id } = c.req.valid('param')
  const body = c.req.valid('json')

  // update the model in the db
  const [updatedModel] = await db
    .update(models)
    .set(body)
    .where(and(eq(models.providerId, providerId), eq(models.id, id)))
    .returning()

  // if model not found
  if (!updatedModel) {
    return c.json(
      {
        success: false,
        message: 'Model not found'
      },
      HTTP_STATUS_CODES.NOT_FOUND
    )
  }

  // return success response
  return c.json(
    {
      success: true,
      data: updatedModel,
      message: 'Model updated successfully'
    },
    HTTP_STATUS_CODES.OK
  )
}

// handler to sync with the catalog
export const syncCatalog: AppRouteHandler<SyncCatalogRoute> = async (c) => {
  const data = await fetchAndSyncModelCatalog()

  // if remote catalog is invalid
  if (!data) {
    return c.json(
      {
        success: false,
        message: 'Failed to fetch remote catalog'
      },
      HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR
    )
  }

  // return success response
  return c.json(
    {
      success: true,
      data: data,
      message: 'Model catalog synced successfully'
    },
    HTTP_STATUS_CODES.OK
  )
}
