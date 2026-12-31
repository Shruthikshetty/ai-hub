import { telegramBotService } from '../services/telegram/telegram-bot.service'
import { ConnectorService } from '../types'

// Map of all connector services
export const CONNECTOR_SERVICES: Record<string, ConnectorService> = {
  telegram: telegramBotService
}

// remote model insert chunks
export const MODEL_INSERT_CHUNK_SIZE = 500

// model catalog url
export const REMOTE_MODEL_CATALOG_URL = 'https://models.superapps.host/catalog.json'
export const REMOTE_MODEL_CATALOG_TIMEOUT = 10000 // 10 seconds

// custom search tool
export const DEFAULT_SEARCH_TIMEOUT = 10_000 // 10 seconds
export const DEFAULT_MAX_SEARCH_RESULTS = 5
export const DEFAULT_MAX_SNIPPET_LENGTH = 1000

// custom scrape tool
export const DEFAULT_SCRAPE_TIMEOUT = 15_000 // 15 seconds
export const DEFAULT_MAX_SCRAPE_LENGTH = 12_000

// memory cache defaults
export const DEFAULT_MEMORY_CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes
export const DEFAULT_MEMORY_CACHE_MAX_ENTRIES = 10

// Providers whose generated video URLs require `Authorization: Bearer <apiKey>`
export const AUTH_VIDEO_DOWNLOAD_HOSTS: Partial<Record<string, string[]>> = {
  openrouter: ['openrouter.ai']
}
