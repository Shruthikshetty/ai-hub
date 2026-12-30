/**
 * @file contains constants used globally throwout the app
 */

export const FILE_STORAGE_CATEGORY = {
  profileImg: 'profile-img',
  imageGen: 'img-gen',
  videoGen: 'video-gen',
  chatAttachment: 'chat-attachments',
  ttsGen: 'tts-gen'
} as const

// MIME lookup for supported media file extensions
export const EXT_TO_MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  avif: 'image/avif',
  ico: 'image/x-icon',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  mp4: 'video/mp4',
  webm: 'video/webm'
}

// Reverse lookup from audio MIME type to file extension (e.g. Google/Vertex TTS returns audio/wav)
export const AUDIO_MIME_TO_EXT: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac'
}

// For AES, this is always 16 bytes
export const IV_LENGTH = 16

//All Providers configured in app this is loaded in the app on first launch
export const AVAILABLE_PROVIDERS_DEFAULT_DETAILS = [
  {
    provider: 'openai',
    name: 'Open AI',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/openai.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://platform.openai.com',
    description: 'Open AI provider models'
  },
  {
    provider: 'ollama',
    name: 'Ollama',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/ollama.svg',
    enabled: false,
    apiKey: null,
    server: true,
    serverUrl: 'http://localhost:11434',
    siteUrl: 'https://ollama.com',
    description: 'Your local models running using ollama please add the exact server url'
  },
  {
    provider: 'openrouter',
    name: 'Open Router',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/openrouter.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://openrouter.ai',
    description: 'Open Router provider models'
  },
  {
    provider: 'google',
    name: 'Google Ai Studio',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/google.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://aistudio.google.com',
    description: 'Google ai studio models'
  },
  {
    provider: 'vercel',
    name: 'AI Gateway',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/vercel.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://vercel.com/ai-gateway',
    description: 'vercel ai gateway get an aggregated list of models'
  },
  {
    provider: 'groq',
    name: 'Groq',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/groq.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://groq.com',
    description: 'Groq provider models'
  },
  {
    provider: 'huggingface',
    name: 'Hugging Face',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/huggingface.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://huggingface.co/docs/inference-providers',
    description:
      'Hugging Face’s Inference Providers give developers access to hundreds of machine learning models, powered by world-class inference providers'
  },
  {
    provider: 'xai',
    name: 'xAI',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/xai.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://console.x.ai',
    description: 'xAI provider models'
  },
  {
    provider: 'togetherai',
    name: 'Together AI',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/together.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://together.ai',
    description: 'together.ai provider models'
  },
  {
    provider: 'fireworks-ai',
    name: 'Fireworks AI',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/fireworks.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://app.fireworks.ai',
    description: 'Fireworks AI provider models'
  },
  {
    provider: 'lmstudio',
    name: 'LM Studio',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/lmstudio.svg',
    enabled: false,
    apiKey: '',
    server: true,
    serverUrl: 'http://localhost:1234',
    siteUrl: 'https://lmstudio.ai',
    description: 'LM Studio provider models that you run locally'
  },
  {
    provider: 'poe',
    name: 'Poe',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/poe.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://poe.com/api',
    description: 'Poe provider models'
  },
  {
    provider: 'mistral',
    name: 'Mistral',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/mistral.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://console.mistral.ai/home',
    description: 'Mistral provider models'
  },
  {
    provider: 'custom',
    name: 'Custom',
    icon: 'https://models.dev/logos/custom.svg',
    enabled: false,
    apiKey: '',
    server: true,
    serverUrl: 'http://localhost:8080',
    siteUrl: null,
    description: 'A custom provider you host must follow OpenAI specifications to run.'
  },
  {
    provider: 'cerebras',
    name: 'Cerebras',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/cerebras.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://cloud.cerebras.ai',
    description: 'Cerebras provider models'
  },
  {
    provider: 'elevenlabs',
    name: 'ElevenLabs',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/elevenlabs.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://elevenlabs.io/app/developers',
    description: 'ElevenLabs provider voice and tts models'
  },
  {
    provider: 'nvidia',
    name: 'Nvidia NIM',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/nvidia.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://build.nvidia.com/explore/discover',
    description: 'Nvidia hosted models over 40+ different models'
  },
  {
    provider: 'cohere',
    name: 'Cohere',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/cohere.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://dashboard.cohere.com',
    description: 'Cohere provider models'
  },
  {
    provider: 'alibaba',
    name: 'Alibaba',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@1.90.0/icons/alibaba.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://modelstudio.console.alibabacloud.com/',
    description: 'Alibaba model studio provider models'
  },
  {
    provider: 'ninjachat',
    name: 'Ninja chat',
    icon: 'https://models.dev/logos/custom.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://ninjachat.ai',
    description: 'Ninja chat provider One API key for GPT-5, Claude, Gemini, and 30+ more models.'
  },
  {
    provider: 'opencode',
    name: 'Open code',
    icon: 'https://models.dev/logos/opencode.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://opencode.ai/console',
    description:
      'OpenCode provider offering curated models optimized for coding agents and developer workflows.'
  },
  {
    provider: 'anthropic',
    name: 'Anthropic',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/anthropic.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://platform.claude.com/dashboard',
    description: 'Anthropic Claude models including opus, sonnet, fable and haiku'
  },
  {
    provider: 'nokeep',
    name: 'nokeep',
    icon: 'https://nokeep.ai/favicon.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://nokeep.ai/console',
    description: 'Privacy-focused, zero-retention models including DeepSeek and GLM flash models.'
  },
  {
    provider: 'nano-gpt',
    name: 'NanoGPT',
    icon: 'https://models.dev/logos/nano-gpt.svg',
    enabled: false,
    apiKey: '',
    server: false,
    siteUrl: 'https://nano-gpt.com',
    description:
      'Privacy first Pay-per-prompt AI aggregator with access to top open and proprietary models.'
  },
  {
    provider: 'google-vertex',
    name: 'Google Vertex AI',
    icon: 'https://unpkg.com/@lobehub/icons-static-svg@1.102.0/icons/vertexai.svg',
    enabled: false,
    apiKey: '',
    note: 'Enter credentials in the format: <project-id>:<api-key>',
    server: false,
    siteUrl: 'https://cloud.google.com/vertex-ai',
    description: 'Google Vertex AI models using Express Mode with an API key'
  }
]

export const AVAILABLE_PROVIDER_LIST = [
  'openai',
  'anthropic',
  'ollama',
  'openrouter',
  'google',
  'google-vertex',
  'vercel',
  'groq',
  'huggingface',
  'xai',
  'togetherai',
  'fireworks-ai',
  'lmstudio',
  'poe',
  'mistral',
  'cerebras',
  'custom',
  'elevenlabs',
  'nvidia',
  'cohere',
  'alibaba',
  'ninjachat',
  'opencode',
  'nokeep',
  'nano-gpt'
] as const

//order matters
export const MEDIA_TYPE = ['image', 'video', 'tts'] as const

export const MEDIA_REQUEST_TYPES = [...MEDIA_TYPE, 'all'] as const

// Provider-executed search tools that only work with models provided by them
export const SELF_ONLY_SEARCH_PROVIDERS = new Set([
  'openai',
  'xai',
  'google',
  'google-vertex',
  'groq',
  'vercel',
  'openrouter',
  'anthropic',
  'mistral'
] as const)

// works with all the providers (this also container search tool listing eg brave , exa )
export const UNIVERSAL_SEARCH_PROVIDERS = new Set([
  'nano-gpt',
  'brave',
  'exa',
  'firecrawl',
  'ninjachat',
  'searxng',
  'tavily'
] as const)

export const PROVIDERS_WITH_SEARCH_TOOL = new Set<string>([
  ...SELF_ONLY_SEARCH_PROVIDERS,
  ...UNIVERSAL_SEARCH_PROVIDERS
])

export const TOOL_INTEGRATION_KEYS = [
  'brave',
  'exa',
  'firecrawl',
  'searxng',
  'tavily',
  'jina-reader',
  'crawl4ai-scraping'
] as const
export const EXA_SEARCH_TYPES = ['auto', 'neural', 'keyword'] as const

export const TOOL_INTEGRATIONS_DEFAULT_DETAILS = [
  {
    key: 'brave',
    name: 'Brave Search',
    category: 'search',
    description: 'Independent web search API powered by brave',
    siteUrl: 'https://api-dashboard.search.brave.com/app/dashboard',
    docsLabel: 'Get Brave API key',
    serverUrl: null,
    apiKeyMode: 'required',
    serverUrlMode: 'none',
    defaultConfig: { maxResults: 5 }
  },
  {
    key: 'exa',
    name: 'Exa Search',
    category: 'search',
    description: 'Neural and keyword web search API built for AI agents.',
    siteUrl: 'https://dashboard.exa.ai/home',
    docsLabel: 'Get Exa API key',
    serverUrl: null,
    apiKeyMode: 'required',
    serverUrlMode: 'none',
    defaultConfig: { maxResults: 5, exaType: 'auto' }
  },
  {
    key: 'firecrawl',
    name: 'Firecrawl Search',
    category: 'search',
    description: 'Web search API for AI agents with scraping and crawling capabilities.',
    siteUrl: 'https://www.firecrawl.dev/app',
    docsLabel: 'Get Firecrawl API key',
    serverUrl: null,
    apiKeyMode: 'required',
    serverUrlMode: 'none',
    defaultConfig: { maxResults: 5 }
  },
  {
    key: 'searxng',
    name: 'SearXNG',
    category: 'search',
    description: 'Privacy-respecting self-hosted metasearch engine.',
    siteUrl: 'https://docs.searxng.org',
    docsLabel: 'SearXNG Docs',
    serverUrl: null,
    apiKeyMode: 'none',
    serverUrlMode: 'required',
    defaultConfig: { maxResults: 5 }
  },
  {
    key: 'tavily',
    name: 'Tavily',
    category: 'search',
    description: 'AI-optimized web search API built for LLMs and agents.',
    siteUrl: 'https://app.tavily.com/home',
    docsLabel: 'Get Tavily API key',
    serverUrl: null,
    apiKeyMode: 'required',
    serverUrlMode: 'none',
    defaultConfig: { maxResults: 5 }
  },
  {
    key: 'jina-reader',
    name: 'Jina Reader',
    category: 'scrape',
    description: 'Converts any URL into clean, LLM-ready markdown.',
    siteUrl: 'https://jina.ai/reader/',
    docsLabel: 'Jina Reader Docs',
    serverUrl: null,
    apiKeyMode: 'optional',
    serverUrlMode: 'none',
    defaultConfig: {}
  },
  {
    key: 'crawl4ai-scraping',
    name: 'Crawl4AI',
    category: 'scrape',
    description: 'Web scraping API that converts any URL into clean, LLM-ready markdown.',
    siteUrl: 'https://crawl4ai.com/',
    docsLabel: 'Crawl4AI Docs',
    serverUrl: null,
    apiKeyMode: 'required',
    serverUrlMode: 'optional',
    defaultConfig: {}
  }
] as const

// Allowed file extensions for connector attachments (images, text files, PDFs)
export const CONNECTOR_ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  // Images
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'svg',
  // PDF
  'pdf',
  // Text
  'txt',
  'text',
  'md',
  'markdown',
  'csv',
  'json',
  'log'
])

// available connectors
export const AVAILABLE_CONNECTORS = [
  {
    name: 'telegram',
    displayName: 'Telegram',
    description: 'Let allowed Telegram users chat with your assistant through a bot.'
  }
]
