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
  part: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe(
      'part number for long pages (defaults to 1). Check totalParts in the response. only read parts if the received data dose not suffice the required data to anser the user , us this keeping in mind efficiency'
    )
})

// types ----------------

export type ScrapeRequest = {
  url: string
}

export type ScrapeToolInput = z.infer<typeof scrapeToolInputSchema>

export type ScrapeResult = {
  url: string // final URL
  title?: string
  description?: string
  content: string // extracted body (markdown)
  source?: string //'jina-reader' | 'crawl4ai-scraping'
  part?: number // current 1-based part returned
  totalParts?: number // total number of parts available
  hasMore?: boolean // true if more parts remain after this one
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
    execute: async ({ url, part = 1 }) => {
      try {
        const result = await adapter.scrape(
          {
            url
          },
          AbortSignal.timeout(DEFAULT_SCRAPE_TIMEOUT)
        )

        // split into parts
        const totalParts = Math.max(1, Math.ceil(result.content.length / DEFAULT_MAX_SCRAPE_LENGTH))
        const safePart = Math.min(part, totalParts) // clipping to safe last part

        const start = (safePart - 1) * DEFAULT_MAX_SCRAPE_LENGTH
        const end = start + DEFAULT_MAX_SCRAPE_LENGTH
        const content = result.content.slice(start, end)

        return {
          ...result,
          content: content,
          totalParts,
          hasMore: safePart < totalParts
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error' // depends on the provider
        return `Web scrape failed (${adapter.id}) for ${url}. Continue without scraped content or try a different URL. Error message: ${message}`
      }
    }
  })
}
