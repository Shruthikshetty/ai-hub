export const IMAGE_GEN_SEED_LIMITS = { min: 0, max: 4294967295 } as const

// model resync time in days
export const MODEL_RESYNC_DAYS = 7

// Total message counts (user + assistant) at which to re-generate the conversation title in chat route
export const CHAT_TITLE_GENERATION_MESSAGE_COUNTS = [2, 4, 6]

// Max slice size (200 MiB) per HTTP Range request in media:// protocol handler.
// Keeps memory bounded on huge files while returning full WAV/audio and typical video files in one slice
// (smaller 1-2 MiB caps break WAV duration/seek). the client send dynamic range capping them will break hence this max range cap just to protect ram
export const MAX_RANGE_CHUNK_SIZE = 200 * 1024 * 1024
// Refresh on the turn after each title-generation checkpoint so async title writes have finished
export const TITLE_REFRESH_MESSAGE_COUNTS = CHAT_TITLE_GENERATION_MESSAGE_COUNTS.map(
  (count) => count + 2
)
