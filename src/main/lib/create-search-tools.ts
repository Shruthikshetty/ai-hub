/*
 * @file: a custom wrapper for wrapping custom search tool for ai sdk
 * https://ai-sdk.dev/docs/reference/ai-sdk-core/tool
 */

import { tool, Tool } from 'ai'
import z from 'zod'
import {
  DEFAULT_SEARCH_TIMEOUT,
  DEFAULT_MAX_SEARCH_RESULTS,
  DEFAULT_MAX_SNIPPET_LENGTH
} from '../constants/config.constants'

// types ----------------
export type SearchRequest = {
  query: string
  maxResults?: number
}
export type SearchResult = {
  title: string
  url: string
  snippet?: string
  source?: string
}
export type SearchAdapter = {
  id: string
  search(request: SearchRequest, signal?: AbortSignal): Promise<SearchResult[]>
}

// utils ----------------

/**
 * custom search tool for providers not having their on search tool
 */
export function createExternalSearchTool(
  adaptor: SearchAdapter,
  defaultMaxResults = DEFAULT_MAX_SEARCH_RESULTS
): Tool<{ query: string }, SearchResult[] | string> {
  const today = new Date().toISOString().split('T')[0]

  return tool({
    description: `Search the web for up-to-date information (today is ${today}). Use targeted queries and avoid duplicate searches once facts are verified. Do not cross more than 5 searches; if info is not found, ask the user for more clarity.`,
    inputSchema: z.object({
      query: z.string().min(1).describe('The search query')
    }),
    execute: async ({ query }) => {
      try {
        const results = await adaptor.search(
          {
            query,
            maxResults: defaultMaxResults
          },
          AbortSignal.timeout(DEFAULT_SEARCH_TIMEOUT)
        )

        // in case of no results
        if (results.length === 0) {
          return `no results for the query "${query}"`
        }

        // return formatted
        return results.map((item): SearchResult => ({
          ...item,
          snippet: item.snippet ? item.snippet.slice(0, DEFAULT_MAX_SNIPPET_LENGTH) : undefined
        }))
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error' // depends on teh provider
        return `Web search failed (${adaptor.id}). Continue without search results or try a different query. error message : ${message}`
      }
    }
  })
}
