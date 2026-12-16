import axios, { AxiosResponse } from 'axios'
import { decryptText } from '../../common/utils/encryption.util'
import db from '../db'
import { SearchAdapter, SearchResult } from './create-search-tools'

// types ---------------------
type NanoGptWebSearchRequest = {
  query: string
  provider?:
    'linkup' | 'tavily' | 'exa' | 'kagi' | 'perplexity' | 'valyu' | 'brave' | 'sofya' | 'firecrawl'
  operation?: 'search' | 'fetch' | 'extract' | 'research'
  depth?: 'standard' | 'deep'
  outputType?: 'searchResults' | 'sourcedAnswer' | 'structured'
  maxResults?: number
  includeImages?: boolean
  fromDate?: string
  toDate?: string
  includeDomains?: string[]
  excludeDomains?: string[]
}

type NanoGptWebSearchItem = {
  title?: string
  url?: string
  content?: string
  snippet?: string
  description?: string
}

type NanoGptWebSearchResponse = {
  data: NanoGptWebSearchItem[]
  metadata?: {
    query: string
    provider: string
    operation?: string
    depth: string
    outputType: string
    timestamp: string
    cost?: number
  }
}

type BraveWebSearchRequest = {
  q: string
  country?: string
  search_lang?: string
  count?: number
  offset?: number
  safesearch?: 'off' | 'moderate' | 'strict'
  freshness?: 'pd' | 'pw' | 'pm' | 'py' | string
}

type BraveWebSearchItem = {
  title?: string
  url?: string
  description?: string
  age?: string
  language?: string
  is_source_local?: boolean
  is_source_explicit?: boolean
  subtype?: string
  icon?: string
  extra_snippets?: string[]
}

type BraveWebSearchResponse = {
  type?: string
  query?: {
    original?: string
    altered?: string
  }
  web?: {
    type?: string
    results?: BraveWebSearchItem[]
    family_friendly?: boolean
  }
}

// utils --------------------------

/**
 * function to perform search on nano-gpt
 *
 * @param {
 *    query: string
 *    maxResults: number
 *    signal: AbortSignal
 * }
 *
 * ref :- https://docs.nano-gpt.com/api-reference/endpoint/web-search
 */
export async function nanoGptSearch({
  query,
  maxResults = 5,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  const providerDetails = await db.query.providers.findFirst({
    // get the provider details from db
    where: (providers, { eq }) => eq(providers.provider, 'nano-gpt')
  })

  // if disabled or missing api key throw error
  if (!providerDetails?.enabled || !providerDetails.apiKey) {
    throw new Error('NanoGPT provider is not enabled or missing an API key.')
  }

  // decrypt api key
  const apiKey = decryptText(providerDetails.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read NanoGPT API key.')
  }

  try {
    // fetch the result using the web search url
    const res = await axios.post<
      NanoGptWebSearchResponse,
      AxiosResponse<NanoGptWebSearchResponse>,
      NanoGptWebSearchRequest
    >(
      'https://nano-gpt.com/api/web',
      {
        query,
        maxResults,
        depth: 'standard',
        outputType: 'searchResults'
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        signal: signal
      }
    )

    const items = Array.isArray(res.data?.data) ? res.data.data : []

    // return the results
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.content ?? item.snippet,
          source: 'nano-gpt'
        }
      })
      .filter((item): item is SearchResult => item !== null) // filter out any invalid items
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`NanoGPT web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using nano-gpt.')
  }
}
/**
 * Perform web search using brave search api
 * ref:- https://api-dashboard.search.brave.com/documentation/services/web-search
 */
export async function braveSearch({
  query,
  maxResults = 5,
  signal
}: {
  query: string
  maxResults?: number
  signal?: AbortSignal
}) {
  // check if the tool exist
  const tool = await db.query.toolIntegrations.findFirst({
    where: (t, { eq }) => eq(t.key, 'brave')
  })

  // validate tool exist
  if (!tool) throw new Error('Brave search tool not found.')
  if (tool.hidden || !tool.enabled || !tool.apiKey)
    throw new Error('Brave search tool is disabled or hidden.')

  // decrypt api key
  const apiKey = decryptText(tool.apiKey)
  // in case api key is not decrypted throw error
  if (!apiKey) {
    throw new Error('Failed to read NanoGPT API key.')
  }

  try {
    // make api call
    const res = await axios.get<BraveWebSearchResponse>(
      'https://api.search.brave.com/res/v1/web/search',
      {
        params: {
          q: query,
          count: maxResults
        } satisfies BraveWebSearchRequest,
        headers: {
          Accept: 'application/json',
          'X-Subscription-Token': apiKey
        },
        signal: signal
      }
    )
    // extract the result
    const items = Array.isArray(res.data?.web?.results) ? res.data.web.results : []
    return items
      .map((item): SearchResult | null => {
        const title = item.title?.trim()
        if (!item.url || !title) return null

        return {
          title,
          url: item.url,
          snippet: item.description ?? item.extra_snippets?.[0],
          source: 'brave'
        }
      })
      .filter((item): item is SearchResult => item !== null)
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`Brave web search failed (HTTP ${error.message ?? 'network error'}).`)
    }
    throw new Error('Something went wrong while searching using brave.')
  }
}

// export adapters ----------------
export const nanoGptSearchAdapter: SearchAdapter = {
  id: 'nano-gpt',
  search: (request, signal) => nanoGptSearch({ ...request, signal })
}

export const braveSearchAdapter: SearchAdapter = {
  id: 'brave',
  search: (request, signal) => braveSearch({ ...request, signal })
}
