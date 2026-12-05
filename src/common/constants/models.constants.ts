export const MODALITIES = ['text', 'image', 'audio', 'video', 'file', 'embedding'] as const

export const REASONING_TYPES = [
  'effort', // OpenAI: low, medium, high
  'budget', // Claude / Gemini: token budget number
  'toggle', // Gemini / DeepSeek: boolean on/off
  'fixed' // Model always reasons, no parameters (e.g. o1-preview)
] as const

export const REASONING_EFFORT_LEVELS = [
  'none',
  'minimal',
  'low',
  'medium',
  'high',
  'xhigh',
  'max'
] as const

export const REASONING_EFFORT_TO_BUDGET: Record<
  Exclude<(typeof REASONING_EFFORT_LEVELS)[number], 'none'>,
  number
> = {
  minimal: 1024,
  low: 4096,
  medium: 10240,
  high: 24576,
  xhigh: 32768,
  max: 65536
}

export const REASONING_DEFAULT_STATES = ['enabled', 'disabled'] as const

export const TTS_GENDERS = ['male', 'female', 'neutral'] as const

// https://developers.openai.com/api/docs/guides/text-to-speech taken from open ai
export const TTS_OUTPUT_FORMATS = ['mp3', 'opus', 'aac', 'flac', 'wav', 'pcm'] as const

export const MODEL_SOURCES = ['github', 'in-app'] as const
