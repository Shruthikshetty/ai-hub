import { type XaiImageModelOptions } from '@ai-sdk/xai'

/**
 * types
 */
type OpenAiImageModelGenerationOptions = {
  quality: string
}

/**
 * Generate model specific options
 * for image generation based on the provider type
 */
export const generateImageProviderBasedOption = ({
  provider,
  quality
}: {
  provider: string | undefined
  quality: string | undefined
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
}): Record<string, any> | undefined => {
  if (!provider) return undefined
  switch (provider) {
    case 'openai':
      if (!quality) return undefined
      return {
        openai: {
          quality: quality
        } as OpenAiImageModelGenerationOptions
      }
    case 'xai':
      if (!quality) return undefined
      return {
        xai: {
          quality: quality
        } as XaiImageModelOptions
      }
    case 'custom':
      return {
        [provider]: {
          response_format: 'b64_json',
          ...(quality ? { quality } : {})
        }
      }
    default:
      return undefined
  }
}
