export const FETCH_USER_STALE_TIME = 5 * 60 * 1000 // 5 minutes
export const FETCH_MODELS_STALE_TIME = 30 * 60 * 1000 // 30 minutes
export const FETCH_PROVIDERS_STALE_TIME = 30 * 60 * 1000 // 30 minutes
export const FETCH_CONVERSATIONS_STALE_TIME = 5 * 60 * 1000 // 5 minutes
export const FETCH_CONNECTORS_STALE_TIME = 0.1 * 60 * 1000 // 10 seconds
export const FETCH_MCP_SERVERS_STALE_TIME = 1 * 60 * 1000 // 1 min
export const FETCH_TOOL_INTEGRATIONS_STALE_TIME = 1 * 60 * 1000 // 1 min
export const FETCH_MEDIA_BY_MESSAGE_ID_STALE_TIME = Infinity // url doesn't change

export const MEDIA_FETCH_PAGE_LIMIT_BY_TYPE = {
  tts: 50,
  image: 20,
  video: 20
}
