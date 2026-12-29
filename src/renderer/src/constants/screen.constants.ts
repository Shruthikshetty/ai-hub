/**
 * contains all the constants used throughout screens
 */
import { Theme } from '@renderer/components/theme-context'
import {
  MessageSquare,
  Image,
  Lock,
  Zap,
  Shield,
  User,
  Package,
  Palette,
  Settings,
  Sun,
  Moon,
  Monitor,
  LucideIcon,
  Video,
  Volume2,
  Unplug,
  Wrench,
  Boxes
} from 'lucide-react'

// side tray items (do not change order add new items at the end)
export const SIDE_TRAY_ITEMS = [
  {
    name: 'Chat',
    path: '/chat',
    icon: MessageSquare
  },
  {
    name: 'Image',
    path: '/image',
    icon: Image
  },
  {
    name: 'Video',
    path: '/video',
    icon: Video
  },
  {
    name: 'TTS',
    path: '/tts',
    icon: Volume2
  }
] as const

export const SETTINGS_TRAY_ITEM = {
  name: 'Settings',
  path: '/settings',
  icon: Settings
} as const

export const QUICK_ACCESS_CARDS = [
  {
    name: 'AI Chat',
    path: SIDE_TRAY_ITEMS[0].path,
    message:
      'Chat with multiple AI models. Switch providers instantly and maintain conversation context across different models.',
    icon: MessageSquare
  },
  {
    name: 'Image',
    path: SIDE_TRAY_ITEMS[1].path,
    message:
      'Generate stunning images using local models. View your generation history and refine results instantly.',
    icon: Image
  }
] as const

export const HOME_INFO_CARD_ITEMS = [
  {
    title: '100% Local',
    message: 'Run AI models completely locally. Your data never leaves your machine.',
    icon: Lock
  },
  {
    title: 'Multi-Provider',
    message: 'Switch between different AI providers and models on the fly without hassle.',
    icon: Zap
  },
  {
    title: 'For Enthusiasts',
    message: 'Built by AI enthusiasts for AI enthusiasts. Full control and flexibility.',
    icon: MessageSquare
  }
] as const

export const QUICK_PROMPTS = [
  'Explain in simple terms',
  'Write code snippet',
  'Analyze this',
  'Brainstorm ideas'
]

export const SETTINGS_TABS = [
  {
    name: 'Profile',
    icon: User
  },
  {
    name: 'Providers',
    icon: Package
  },
  {
    name: 'Appearance',
    icon: Palette
  },
  {
    name: 'Security',
    icon: Shield
  },
  {
    name: 'Connectors',
    icon: Unplug
  },
  {
    name: 'Tools',
    icon: Wrench
  },
  {
    name: 'Catalog',
    icon: Boxes
  }
] as const

export const SPINNER_COLORS = [
  '#fb7185', // rose-400
  '#f43f5e', // rose-500
  '#e11d48', // rose-600
  '#db2777', // pink-600
  '#c026d3', // fuchsia-600
  '#9333ea', // purple-600
  '#7c3aed', // violet-600
  '#6d28d9', // violet-700
  '#4f46e5', // indigo-600
  '#4338ca', // indigo-700
  '#3730a3', // indigo-800
  '#312e81' // indigo-900
]

export const THEME_OPTIONS: { value: Theme; label: string; icon?: LucideIcon }[] = [
  {
    value: 'light',
    label: 'Light',
    icon: Sun
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: Moon
  },
  {
    value: 'system',
    label: 'System',
    icon: Monitor
  }
]

// starter screen quick prompts for image gen
export const QUICK_IMAGE_PROMPTS = [
  'A wise old wizard conjuring glowing runes in an ancient forest, cinematic lighting, digital painting, highly detailed',
  'Sleek autonomous robot tending to a vertical garden on a Mars colony balcony, photorealistic, soft golden hour light, Unreal Engine 5 style',
  'Mist-covered pine forest with a winding river at dawn, atmospheric perspective, nature photography, ultra-detailed',
  'Close-up portrait of an elderly fisherman with weathered skin and kind eyes, wearing a traditional straw hat, studio lighting, oil painting style',
  'Abandoned Art Deco theater overgrown with lush tropical vines, dramatic shafts of sunlight, concept art, moody atmosphere',
  'Giant glass jellyfish floating above a neon-lit Tokyo street at night, reflection pools, dreamlike ambiance, hyperrealistic'
]

// loading placeholder image media item
export const LOADING_IMAGE_MEDIA_ITEM = {
  id: -1,
  mediaUrl: '',
  type: 'image' as const,
  prompt: '',
  relativePath: '',
  modelId: '',
  provider: '',
  chatId: null,
  messageId: null,
  createdAt: null
}

// loading placeholder tts media item
export const LOADING_TTS_MEDIA_ITEM = {
  id: -1,
  mediaUrl: '',
  type: 'tts' as const,
  prompt: '',
  relativePath: '',
  modelId: '',
  provider: '',
  chatId: null,
  messageId: null,
  createdAt: null
}

// loading placeholder video media item
export const LOADING_VIDEO_MEDIA_ITEM = {
  id: -1,
  mediaUrl: '',
  type: 'video' as const,
  prompt: '',
  relativePath: '',
  modelId: '',
  provider: '',
  chatId: null,
  messageId: null,
  createdAt: null
}

// known origin providers for custom model creation
export const ORIGIN_PROVIDERS = [
  { value: 'custom', label: 'Custom' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic' },
  { value: 'google', label: 'Google' },
  { value: 'xai', label: 'xAI' },
  { value: 'meta', label: 'Meta' },
  { value: 'mistral', label: 'Mistral' },
  { value: 'deepseek', label: 'DeepSeek' },
  { value: 'qwen', label: 'Qwen' },
  { value: 'cohere', label: 'Cohere' }
] as const

// boolean capability toggles for custom model creation
export const MODEL_CAPABILITY_OPTIONS = [
  { key: 'vision', label: 'Vision' },
  { key: 'functionCalling', label: 'Function Calling' },
  { key: 'webSearch', label: 'Web Search' },
  { key: 'codeExecution', label: 'Code Execution' },
  { key: 'fileInput', label: 'File Input' },
  { key: 'realtime', label: 'Realtime' },
  { key: 'videoReasoning', label: 'Video Reasoning' },
  { key: 'supportsStreaming', label: 'Streaming' },
  { key: 'supportsSystemPrompt', label: 'System Prompt' }
] as const

// steps shown in the first-run walkthrough dialog when no provider is configured
export const WALKTHROUGH_DIALOG_STEPS = [
  {
    title: 'Add a cloud provider',
    description:
      'Paste an API key for Open Router, Google Ai Studio, Open AI, or another cloud provider.'
  },
  {
    title: 'Or connect a local provider',
    description: 'Enter the server URL for Ollama, for example http://localhost:11434.'
  },
  {
    title: 'Choose your models',
    description:
      'Open Settings → Catalog to pick which models appear in Chat with the eye icon, or add your own custom models (for example, local models).'
  }
] as const
