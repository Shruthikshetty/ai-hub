export const IMAGE_GEN_SEED_LIMITS = { min: 0, max: 4294967295 } as const

// model resync time in days
export const MODEL_RESYNC_DAYS = 7

// Total message counts (user + assistant) at which to re-generate the conversation title in chat route
export const CHAT_TITLE_GENERATION_MESSAGE_COUNTS = [2, 4, 6]
