/*
 * @file: a custom wrapper for wrapping custom web scraping tool for ai sdk
 * https://ai-sdk.dev/docs/reference/ai-sdk-core/tool
 */

import { tool, Tool } from 'ai'
import z from 'zod'
import { DEFAULT_MAX_SCRAPE_LENGTH, DEFAULT_SCRAPE_TIMEOUT } from '../constants/config.constants'

// schemas ----------------

export const scrapeToolInputSchema = z.object({
  url: z.url('u must provide a valid url').describe('the url to be scraped'),
  format: z
    .enum(['markdown', 'text'])
    .optional()
    .describe(
      'use markdown by default for structure use text if plain text is required when markdown is not clear'
    )
})

// types ----------------

export type ScrapeRequest = {
  url: string
  format?: 'markdown' | 'text' // default to 'markdown'
}

export type ScrapeToolInput = z.infer<typeof scrapeToolInputSchema>

export type ScrapeResult = {
  url: string // final URL
  title?: string
  description?: string
  content: string // extracted body (markdown or text)
  source?: string //'jina-reader' | 'crawl4ai'
  truncated?: boolean // tells the model content was cut off
}

export type ScrapeAdapter = {
  id: string
  scrape(request: ScrapeRequest, signal?: AbortSignal): Promise<ScrapeResult>
}

// utils -----------------------------

/**
 * custom scrape tool for providers not having their own scrape tool
 */
export function createExternalWebScrapingTool(
  adapter: ScrapeAdapter
): Tool<ScrapeToolInput, ScrapeResult | string> {
  return tool<ScrapeToolInput, ScrapeResult | string, Record<string, unknown>>({
    description:
      'scrape a certain web page given a url , send the url u want to scrap to find more details on the content Note if the page is truncated its due to a max limit do not retry check if the fetched info is enough',
    inputSchema: scrapeToolInputSchema,
    execute: async ({ url, format }) => {
      try {
        const result = await adapter.scrape(
          {
            url,
            format: format ?? 'markdown'
          },
          AbortSignal.timeout(DEFAULT_SCRAPE_TIMEOUT)
        )
        // truncate payload and send truncated flag @TODO currently not configure if making configurable will move to adapter level
        const truncated = result.content.length > DEFAULT_MAX_SCRAPE_LENGTH
        return {
          ...result,
          content: truncated ? result.content.slice(0, DEFAULT_MAX_SCRAPE_LENGTH) : result.content,
          truncated
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error' // depends on the provider
        return `Web scrape failed (${adapter.id}) for ${url}. Continue without scraped content or try a different URL. Error message: ${message}`
      }
    }
  })
}
