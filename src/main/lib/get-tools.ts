/* eslint-disable @typescript-eslint/no-explicit-any */
import { tool, Tool, ToolSet } from 'ai'
import { ConversationsGetSchema, media, models } from '../db/schema'
import { and, eq } from 'drizzle-orm'
import { getProviderInstanceModel } from './get-provider-instance'
import { ModelProviderType } from '../../common/schemas/model.schema'
import { XaiProvider } from '@ai-sdk/xai'
import { OpenAIProvider } from '@ai-sdk/openai'
import z from 'zod'
import db from '../db'
import { generateImage } from 'ai'
import { deleteMediaFile, saveFile } from './file-storage'
import { generateImageProviderBasedOption } from './image-gen-options-per-provider'
import { GoogleProvider } from '@ai-sdk/google'
import { GroqProvider } from '@ai-sdk/groq'
import { mcpService } from '../services/mcp/mcp.service'
import { OpenRouterProvider } from '@openrouter/ai-sdk-provider'
import { AnthropicProvider } from '@ai-sdk/anthropic'
import { MistralProvider } from '@ai-sdk/mistral'
import { isSearchProviderCompatible } from '../../common/utils/search-provider.util'
import { createExternalSearchTool, SearchAdapter } from './create-search-tools'
import { createExternalWebScrapingTool, ScrapeAdapter } from './create-scrape-tool'
import { crawl4AiScrapeAdapter, jinaReaderScrapeAdapter } from './scrape-adaptor'
import {
  braveSearchAdapter,
  nanoGptSearchAdapter,
  exaSearchAdapter,
  firecrawlSearchAdapter,
  ninjaChatSearchAdapter,
  searxngSearchAdapter,
  tavilySearchAdapter
} from './search.adapter'

// constants ----------------------
const EXTERNAL_SEARCH_ADAPTERS: Record<string, SearchAdapter> = {
  'nano-gpt': nanoGptSearchAdapter,
  brave: braveSearchAdapter,
  exa: exaSearchAdapter,
  firecrawl: firecrawlSearchAdapter,
  ninjachat: ninjaChatSearchAdapter,
  searxng: searxngSearchAdapter,
  tavily: tavilySearchAdapter
}

const EXTERNAL_SCRAPE_ADAPTERS: Record<string, ScrapeAdapter> = {
  'jina-reader': jinaReaderScrapeAdapter,
  'crawl4ai-scraping': crawl4AiScrapeAdapter
}

// types ------------------------------
type ConversationToolsContext = Partial<ConversationsGetSchema> & {
  tools: ConversationsGetSchema['tools']
}

/**
 * Generate tools as per the provider
 */
export const getTools = async (
  conversation: ConversationToolsContext,
  activeModelProvider?: string, // to handle when user changes model and if convo is not in sync
  activeModelId?: string
): Promise<ToolSet | undefined> => {
  const modelProviderId = activeModelProvider ?? conversation.provider
  const modelId = activeModelId ?? conversation.modelId

  // find the model details
  if (modelProviderId && modelId) {
    // get model details
    const modelDetails = await db.query.models.findFirst({
      where: and(eq(models.providerId, modelProviderId), eq(models.id, modelId)),
      columns: { capabilities: true } // fetch only the capabilities
    })

    // early return in case tools are not supported
    if (modelDetails && !modelDetails.capabilities?.functionCalling) {
      return undefined
    }
  }

  const tools: Record<string, Tool<any, any>> = {}
  // check for search tool
  if (conversation.tools?.search?.enabled) {
    const provider = conversation.tools.search.provider

    // guard against invalid provider or incompatible provider
    if (provider && isSearchProviderCompatible(provider, modelProviderId)) {
      const externalAdapter = EXTERNAL_SEARCH_ADAPTERS[provider]

      if (externalAdapter) {
        tools['search'] = createExternalSearchTool(externalAdapter)
      } else {
        // get the provider instance for native provider-executed search tools
        const modelProvider = await getProviderInstanceModel({
          provider
        })

        /** @TODO to implement others */
        switch (provider as ModelProviderType) {
          case 'openai':
            tools['search'] = (modelProvider as OpenAIProvider).tools.webSearch() as any
            break
          case 'xai':
            tools['search'] = (modelProvider as XaiProvider).tools.webSearch() as any
            break
          case 'google':
          case 'google-vertex':
            tools['search'] = (modelProvider as GoogleProvider).tools.googleSearch({}) as any
            break
          case 'groq':
            tools['search'] = (modelProvider as GroqProvider).tools.browserSearch({}) as any
            break
          case 'vercel':
            tools['search'] = (modelProvider as any).tools.perplexitySearch({
              maxResults: 3
            }) as any
            break
          case 'openrouter':
            tools['search'] = (modelProvider as OpenRouterProvider).tools.webSearch({
              maxResults: 5,
              engine: 'auto'
            }) as any
            break
          case 'anthropic':
            tools['search'] = (modelProvider as AnthropicProvider).tools.webSearch_20250305(
              {}
            ) as any
            break
          case 'mistral':
            tools['search'] = (modelProvider as MistralProvider).tools.webSearch({}) as any
            break
          default:
            break
        }
      }
    }
  }

  // check for scrape tool
  if (conversation.tools?.scrape?.enabled) {
    const provider = conversation.tools.scrape.provider
    const scrapeAdapter = provider ? EXTERNAL_SCRAPE_ADAPTERS[provider] : undefined
    if (scrapeAdapter) {
      tools['scrape'] = createExternalWebScrapingTool(scrapeAdapter)
    }
  }

  // check for profile access tool
  if (conversation.tools?.profileAccess?.enabled) {
    tools['profile'] = tool({
      description: 'Get your profile information or data about user',
      inputSchema: z.object({}).optional().describe('no input required for this tool'),
      execute: async () => {
        //get data from db
        try {
          const profileData = await db.query.users.findFirst()
          if (profileData) {
            return {
              name: profileData.name,
              email: profileData.email,
              age: profileData.age,
              city: profileData.city,
              image: profileData.image
            }
          }
        } catch (error) {
          console.error('Failed to get profile data', error)
        }
        // return the result
        return 'Profile not found ask the user to update their profile'
      }
    })
  }

  // image generation tool
  if (conversation.tools?.imageGeneration?.enabled) {
    const provider = conversation.tools.imageGeneration?.provider
    const model = conversation.tools.imageGeneration?.modelId

    // only add this tool if provider and model are present prevents returning undefined
    if (provider && model) {
      // get the provider instance
      const modelProvider: any = await getProviderInstanceModel({
        provider
      })

      // define the tool for image generation
      tools['img_gen'] = tool({
        description: 'Generate an image from a prompt',
        inputSchema: z.object({ prompt: z.string() }),
        execute: async ({ prompt }) => {
          try {
            const { image } = await generateImage({
              model: modelProvider.image(model),
              prompt,
              providerOptions: generateImageProviderBasedOption({ provider, quality: undefined })
            })

            // store the image in file and get the url
            const { mediaUrl, relativePath } = await saveFile({
              category: 'img-gen',
              base64: image.base64,
              extension: 'png'
            })

            //Store to db — if this fails, clean up the saved file to avoid orphans
            try {
              await db.insert(media).values({
                mediaUrl: mediaUrl,
                relativePath: relativePath,
                type: 'image',
                prompt: prompt,
                modelId: model,
                provider: provider
              })
            } catch (err) {
              deleteMediaFile(relativePath)
              throw err
            }

            return {
              mediaUrl: mediaUrl,
              relativePath: relativePath,
              message: 'Image generated successfully'
            }
          } catch {
            return 'Failed to generate image inform user to try again later or switch models'
          }
        }
      })
    }
  }

  // Load active tools from MCP persistent pool
  try {
    const mcpTools = mcpService.getTools()
    Object.assign(tools, mcpTools)
  } catch (error) {
    console.error('[getTools] Failed to load MCP tools:', error)
  }

  return Object.keys(tools).length === 0 ? undefined : tools
}
