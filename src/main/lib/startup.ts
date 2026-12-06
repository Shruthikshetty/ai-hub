import db from '../db'
import { connectors, models } from '../db/schema'
import { eq } from 'drizzle-orm'
import { CONNECTOR_SERVICES } from '../constants/config.constants'
import { mcpService } from '../services/mcp/mcp.service'
import { fetchAndSyncModelCatalog } from './model-catalog-sync'
import { MODEL_RESYNC_DAYS } from '../../common/constants/config.constants'

/**
 * Auto-starts any connector that has `autoStart: true` in the database.
 * Uses Promise.allSettled so an issue in one connector does not prevent others from starting.
 * if any process failed its ignored
 */
export async function autoStartConnectors(): Promise<void> {
  try {
    // get enabled connectors
    const enabledConnectors = await db.query.connectors.findMany({
      where: eq(connectors.autoStart, true)
    })

    // early return
    if (!enabledConnectors.length) {
      return
    }

    // Start all enabled connectors concurrently
    await Promise.allSettled(
      enabledConnectors.map(async (connector) => {
        const service = CONNECTOR_SERVICES[connector.name]

        // should not happen better for catching any errors during active dev
        if (!service) {
          console.warn(`[Startup] No service configured for connector '${connector.name}'`)
          return
        }

        // if running ignore (this might never happen )
        if (service.isRunning()) {
          return
        }

        try {
          // start the service
          await service.start()
        } catch (err) {
          console.error(`[Startup] Failed to auto-start connector '${connector.name}':`, err)
        }
      })
    )
  } catch (error) {
    console.error('[Startup] Failed to query auto-start connectors:', error)
  }
}

// store a local ref to the sync ref promise
let initialCatalogSyncPromise: Promise<void> | null = null

/**
 * Syncs the remote model catalog on startup if no GitHub catalog models exist locally yet.
 * return the inflight promise in case required to wait in model fetch routes
 */
export function syncInitialModelCatalog(): Promise<void> {
  if (!initialCatalogSyncPromise) {
    initialCatalogSyncPromise = runInitialModelCatalogSync()
  }
  return initialCatalogSyncPromise
}

/**
 * used to sync models from github on startup
 * and only update if the model is older than MODEL_RESYNC_DAYS
 */
async function runInitialModelCatalogSync(): Promise<void> {
  try {
    // get one github model entry
    const existing = await db
      .select({ id: models.id, syncedAt: models.syncedAt })
      .from(models)
      .where(eq(models.source, 'github'))
      .limit(1)

    // if no models loaded yet
    if (existing.length > 0) {
      const lastSyncedAt = existing[0]?.syncedAt
      // if not older than configure time period
      if (lastSyncedAt) {
        const resyncCutoff = new Date()
        resyncCutoff.setDate(resyncCutoff.getDate() - MODEL_RESYNC_DAYS)

        // skip if synced more recently than MODEL_RESYNC_DAYS ago
        if (lastSyncedAt > resyncCutoff) {
          return
        }
      }
    }

    // fetch all the remote models
    const result = await fetchAndSyncModelCatalog()
    if (!result) {
      console.warn('[Startup] Remote model catalog failed validation; skipping initial sync')
    }
  } catch (error) {
    console.error('[Startup] Failed to sync initial model catalog:', error)
  }
}

/**
 * Main application startup orchestrator.
 * Designed to be executed in the background ("fire-and-forget") so it does not block
 * app window launch or Hono server readiness.
 *
 * Any future background initialization tasks can be added here.
 */
export async function startupBoot(): Promise<void> {
  // fire all star tup task in parallel
  await Promise.allSettled([
    // start all the connectors that have auto start enabled
    autoStartConnectors(),
    // start all enabled MCP servers
    mcpService.startAll(),
    // populate model catalog if empty on first launch
    syncInitialModelCatalog()
  ])

  // Future startup tasks can easily be appended below:
}
